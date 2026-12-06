import { searchCatalog, getCatalogCategories } from "../../services/catalog/catalog.service.js";
import { CATALOG_CONFIG } from "../../services/catalog/config.js";
import { renderSearchResults } from "../../components/search-results.js";
import { getSearchHistory, rememberSearch, clearSearchHistory } from "./discovery.state.js";
import { escapeHTML } from "../../utils/dom.js";

function renderCategories(selected) {
  return getCatalogCategories().map((category) =>
    '<button type="button" class="discovery-chip' + (category.id === selected ? ' is-selected' : '') + '" data-catalog-category="' + category.id + '" aria-pressed="' + (category.id === selected ? "true" : "false") + '">' + escapeHTML(category.label) + '</button>'
  ).join("");
}

function renderHistory(items) {
  if (!items.length) return "";
  return '<div class="search-history"><div class="search-history-heading"><span class="eyebrow">RECENT SEARCHES</span><button type="button" id="clear-catalog-history" class="text-link">Clear history ×</button></div><div class="search-history-list">' +
    items.map((query) => '<button type="button" class="history-chip" data-history-query="' + escapeHTML(query) + '">' + escapeHTML(query) + '</button>').join("") +
    '</div></div>';
}

function renderLoading() {
  return '<div class="catalog-skeleton-grid" aria-label="Loading catalogue results">' +
    Array.from({ length: 4 }, () => '<div class="catalog-skeleton"><span></span><i></i><b></b><small></small></div>').join("") +
    '</div>';
}

export function mountDiscovery(root) {
  const input = root.querySelector("#catalog-search-input");
  const clear = root.querySelector("#catalog-search-clear");
  const categories = root.querySelector("#catalog-category-list");
  const status = root.querySelector("#catalog-search-state");
  const results = root.querySelector("#catalog-search-results");
  const history = root.querySelector("#catalog-search-history");
  const loadMore = root.querySelector("#catalog-load-more");
  if (!input || !categories || !status || !results) return () => {};

  const categoryHost = categories;
  let category = ["movie", "tv", "anime", "book", "manga", "game"].includes(categoryHost.dataset.initialCategory)
    ? categoryHost.dataset.initialCategory : "all";
  let timer = null;
  let controller = null;
  let requestSequence = 0;
  let page = 1;
  let currentQuery = "";
  let loadingMore = false;
  let active = true;
  let accumulated = [];

  const updateHistory = async () => {
    const items = await getSearchHistory();
    if (!active) return;
    history.innerHTML = renderHistory(items);
    history.querySelector("#clear-catalog-history")?.addEventListener("click", async () => {
      await clearSearchHistory();
      if (active) history.innerHTML = "";
    });
    history.querySelectorAll("[data-history-query]").forEach((button) => button.addEventListener("click", () => {
      input.value = button.dataset.historyQuery || "";
      clear.hidden = !input.value;
      runSearch(true);
      input.focus();
    }));
  };

  const changeCategory = (next) => {
    category = next;
    categoryHost.innerHTML = renderCategories(category);
    categoryHost.querySelectorAll("[data-catalog-category]").forEach((button) => button.addEventListener("click", () => changeCategory(button.dataset.catalogCategory)));
    runSearch(true);
  };
  categoryHost.innerHTML = renderCategories(category);
  categoryHost.querySelectorAll("[data-catalog-category]").forEach((button) => button.addEventListener("click", () => changeCategory(button.dataset.catalogCategory)));

  const showIdle = () => {
    status.textContent = "Search for something you want to remember.";
    results.innerHTML = '<div class="catalog-idle"><span class="catalog-idle-mark" aria-hidden="true">✣</span><p class="eyebrow">SIX CATALOGUES · ONE SEARCH</p><h2>There is a world<br><em>for every query.</em></h2><p>Try a title, author, studio or game. Your personal library stays separate and available offline.</p></div>';
    loadMore.hidden = true;
  };

  async function runSearch(reset = true) {
    window.clearTimeout(timer);
    const query = input.value.trim();
    currentQuery = query;
    clear.hidden = !query;
    if (controller) controller.abort();
    const sequence = ++requestSequence;
    if (query.length < 2) {
      accumulated = [];
      showIdle();
      return;
    }
    if (reset) {
      loadingMore = false;
      page = 1;
      accumulated = [];
    } else {
      if (loadingMore) return;
      loadingMore = true;
    }
    controller = new AbortController();
    const signal = controller.signal;
    status.textContent = reset ? "Searching real catalogues…" : "Loading more results…";
    loadMore.hidden = true;
    if (reset) results.innerHTML = renderLoading();

    try {
      if (reset) await rememberSearch(query).catch(() => {});
      const response = await searchCatalog(query, category, page, signal);
      if (!active || sequence !== requestSequence || currentQuery !== query) return;
      const seen = new Set(accumulated.map((item) => item.provider + ":" + item.kind + ":" + item.externalId));
      const fresh = response.items.filter((item) => {
        const key = item.provider + ":" + item.kind + ":" + item.externalId;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
      accumulated = accumulated.concat(fresh);
      status.textContent = accumulated.length + (accumulated.length === 1 ? " RESULT" : " RESULTS") +
        (response.total ? " · " + response.total + " MATCHES IN THIS PAGE SET" : "") +
        (response.fromCache ? " · CACHED" : " · LIVE");
      if (response.stale) status.textContent += " · OFFLINE / STALE COPY";
      const warningMarkup = response.errors.length
        ? '<div class="catalog-provider-warning" role="status"><strong>Some catalogues could not respond.</strong> ' + escapeHTML(response.errors.map((error) => error.kind.toUpperCase() + ": " + error.message).join(" · ")) + '</div>'
        : "";
      results.innerHTML = warningMarkup + (accumulated.length
        ? renderSearchResults(accumulated)
        : '<div class="catalog-empty-results"><p class="eyebrow">NO MATCHES FOUND</p><h2>Nothing by that name.</h2><p>Try another spelling, a shorter title or a different category.</p></div>');
      loadMore.hidden = !response.hasMore;
      if (response.hasMore) loadMore.textContent = "Load more results";
      await updateHistory();
    } catch (error) {
      if (!active || sequence !== requestSequence || error?.name === "AbortError") return;
      accumulated = [];
      status.textContent = "SEARCH UNAVAILABLE";
      results.innerHTML = '<div class="catalog-provider-warning" role="alert"><strong>Could not search the catalogue.</strong><p>' + escapeHTML(error.message || "Check your connection and provider configuration.") + '</p></div>';
      loadMore.hidden = true;
    } finally {
      if (sequence === requestSequence) loadingMore = false;
    }
  }

  const scheduleSearch = () => {
    if (controller) controller.abort();
    window.clearTimeout(timer);
    const query = input.value.trim();
    currentQuery = query;
    requestSequence += 1;
    loadingMore = false;
    clear.hidden = !query;
    if (query.length < 2) {
      ++requestSequence;
      accumulated = [];
      showIdle();
      return;
    }
    timer = window.setTimeout(() => runSearch(true), CATALOG_CONFIG.searchDebounceMs);
  };

  const handleImageError = (event) => {
    const image = event.target;
    if (!(image instanceof HTMLImageElement) || !image.classList.contains("catalog-result-cover")) return;
    const fallback = document.createElement("span");
    fallback.className = "catalog-cover-fallback";
    fallback.setAttribute("aria-hidden", "true");
    fallback.textContent = "✣";
    image.replaceWith(fallback);
  };
  root.addEventListener("error", handleImageError, true);
  input.addEventListener("input", scheduleSearch);
  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      window.clearTimeout(timer);
      runSearch(true);
    }
  });
  clear.addEventListener("click", () => {
    input.value = "";
    scheduleSearch();
    input.focus();
  });
  loadMore.addEventListener("click", () => {
    if (loadingMore || !currentQuery) return;
    page += 1;
    runSearch(false);
  });

  updateHistory();
  showIdle();
  return () => {
    active = false;
    window.clearTimeout(timer);
    if (controller) controller.abort();
    root.removeEventListener("error", handleImageError, true);
  };
}

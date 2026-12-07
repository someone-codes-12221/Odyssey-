import { getLibrary, setLibraryFavorite } from "../modules/library/library.service.js";
import { onLibraryChanged } from "../modules/library/library.events.js";
import { getCollections, getCollectionsForEntry, setEntryCollections } from "../modules/collections/collections.service.js";
import { renderMediaCard } from "../components/media-card.js";
import { openCollectionPicker } from "../components/collection-picker.js";
import { MEDIA_TYPES, MEDIA_STATUSES } from "../utils/media.js";
import { escapeHTML } from "../utils/dom.js";

export function renderLibrary() {
  const categories = [{id:"all",label:"All"}, ...MEDIA_TYPES.map(({id,label})=>({id,label:id==="game"?"Games":label}))];
  const chips = categories.map((item, index) =>
    '<button class="filter-chip' + (index === 0 ? ' is-selected' : '') + '" type="button" data-library-category="' + item.id + '" aria-pressed="' + (index === 0 ? "true" : "false") + '">' + item.label + '</button>'
  ).join("");
  const statusOptions = [{id:"all",label:"All statuses"}, ...MEDIA_STATUSES].map((item) =>
    '<option value="' + item.id + '">' + item.label + '</option>'
  ).join("");

  return '<div class="page page-library">' +
    '<section class="page-intro"><p class="eyebrow">THE COMPLETE RECORD</p><div class="page-title-row"><h1 id="page-title" class="page-title">The library<span class="accent-period">.</span></h1><span class="page-index">02 — ARCHIVE</span></div><p class="page-lede">A home for every world you have stepped into. Search, filter and revisit your collection.</p></section>' +
    '<section class="library-tools" aria-label="Library controls">' +
      '<div class="library-search-wrap"><label class="visually-hidden" for="library-search">Search your library</label><span class="search-symbol" aria-hidden="true">⌕</span><input id="library-search" class="library-search" type="search" placeholder="Search by title" autocomplete="off"><button id="clear-search" class="clear-search" type="button" aria-label="Clear search" hidden>×</button></div>' +
      '<label class="sort-control"><span>STATUS</span><select id="library-status" aria-label="Filter by status">' + statusOptions + '</select></label>' +
      '<label class="sort-control"><span>SORT BY</span><select id="library-sort" aria-label="Sort library"><option value="recent">Recently added</option><option value="title">Alphabetical</option><option value="rating">Highest rated</option><option value="updated">Recently updated</option><option value="favorites">Favourites first</option></select></label>' +
    '</section>' +
    '<div class="library-filter-row"><div class="filter-chips" role="group" aria-label="Filter by media type">' + chips + '</div><div class="library-filter-extras"><button id="favorites-filter" class="filter-chip favorites-filter" type="button" aria-pressed="false">☆ Favourites</button><p class="filter-summary" id="library-filter-state" aria-live="polite">Loading archive…</p></div></div>' +
    '<div class="library-results" id="library-results" aria-live="polite"><div class="boot-state"><span class="compass-glyph">✣</span><p>Opening your archive…</p></div></div>' +
    '<div class="library-add-link"><a class="button button-dark" href="#/add">Add an entry <span aria-hidden="true">↗</span></a></div>' +
  '</div>';
}

export function mountLibrary(root) {
  const search = root.querySelector("#library-search");
  const clear = root.querySelector("#clear-search");
  const sort = root.querySelector("#library-sort");
  const status = root.querySelector("#library-status");
  const filterState = root.querySelector("#library-filter-state");
  const favoritesFilter = root.querySelector("#favorites-filter");
  const results = root.querySelector("#library-results");
  const chips = Array.from(root.querySelectorAll("[data-library-category]"));
  const state = { kind: "all", status: "all", query: "", sort: "recent", favoritesOnly: false };
  let timer = null;
  let active = true;

  const load = async () => {
    try {
      const records = await getLibrary(state);
      if (!active) return;
      filterState.textContent = records.length + (records.length === 1 ? " ENTRY" : " ENTRIES");
      if (!records.length) {
        const hasFilters = state.query || state.kind !== "all" || state.status !== "all" || state.favoritesOnly;
        results.innerHTML = '<div class="library-empty"><div class="library-empty-art" aria-hidden="true"><span class="library-empty-ring"></span><span>✣</span></div><p class="eyebrow">' + (hasFilters ? "NO MATCHES FOUND" : "A BLANK PAGE, IN THE BEST WAY") + '</p><h2>' + (hasFilters ? "Nothing on this path." : "Your archive<br><em>starts here.</em>") + '</h2><p class="body-copy">' + (hasFilters ? "Try another search or clear one of the filters." : "Nothing has been added yet. When you find something worth remembering, give it a place in your library.") + '</p>' + (hasFilters ? '<button id="reset-library-filters" class="text-link" type="button">Clear filters ×</button>' : '<a class="button button-dark" href="#/add">Add your first entry <span aria-hidden="true">↗</span></a>') + '</div>';
        results.querySelector("#reset-library-filters")?.addEventListener("click", () => {
          state.kind = "all"; state.status = "all"; state.query = ""; state.sort = "recent"; state.favoritesOnly = false;
          search.value = ""; status.value = "all"; sort.value = "recent";
          chips.forEach((chip) => { const selected = chip.dataset.libraryCategory === "all"; chip.classList.toggle("is-selected", selected); chip.setAttribute("aria-pressed", String(selected)); });
          favoritesFilter.setAttribute("aria-pressed", "false"); favoritesFilter.classList.remove("is-selected");
          clear.hidden = true; load();
        });
        return;
      }
      results.innerHTML = '<div class="library-card-grid">' + records.map((record) => renderMediaCard(record, { showCollectionAction: true })).join("") + '</div>';
    } catch (error) {
      if (active) results.innerHTML = '<p class="inline-error" role="alert">The library could not be loaded: ' + escapeHTML(error.message || "Unknown error") + '</p>';
    }
  };

  search.addEventListener("input", () => {
    clear.hidden = search.value.length === 0;
    state.query = search.value.trim();
    window.clearTimeout(timer);
    timer = window.setTimeout(load, 140);
  });
  clear.addEventListener("click", () => {
    search.value = ""; state.query = ""; clear.hidden = true; load(); search.focus();
  });
  status.addEventListener("change", () => { state.status = status.value; load(); });
  favoritesFilter?.addEventListener("click", () => {
    state.favoritesOnly = !state.favoritesOnly;
    favoritesFilter.setAttribute("aria-pressed", String(state.favoritesOnly));
    favoritesFilter.classList.toggle("is-selected", state.favoritesOnly);
    load();
  });
  sort.addEventListener("change", () => { state.sort = sort.value; load(); });
  chips.forEach((chip) => chip.addEventListener("click", () => {
    state.kind = chip.dataset.libraryCategory;
    chips.forEach((candidate) => {
      const selected = candidate === chip;
      candidate.classList.toggle("is-selected", selected);
      candidate.setAttribute("aria-pressed", String(selected));
    });
    load();
  }));

  results.addEventListener("click", async (event) => {
    const favoriteButton = event.target.closest("[data-favorite-toggle]");
    if (favoriteButton) {
      event.preventDefault(); event.stopPropagation(); favoriteButton.disabled = true;
      try { await setLibraryFavorite(favoriteButton.dataset.favoriteToggle, favoriteButton.getAttribute("aria-pressed") !== "true"); }
      catch (error) { window.alert(error.message); }
      finally { favoriteButton.disabled = false; }
      return;
    }
    const collectionButton = event.target.closest("[data-open-collection-picker]");
    if (!collectionButton) return;
    event.preventDefault(); event.stopPropagation(); collectionButton.disabled = true;
    try {
      const entryId = collectionButton.dataset.openCollectionPicker;
      const [collections, current] = await Promise.all([getCollections(), getCollectionsForEntry(entryId)]);
      const selected = await openCollectionPicker(collections, current.map((collection) => collection.id));
      if (selected) await setEntryCollections(entryId, selected);
    } catch (error) {
      window.alert(error.message || "Could not update collections.");
    } finally {
      if (collectionButton.isConnected) collectionButton.disabled = false;
    }
  });

  const unsubscribe = onLibraryChanged(load);
  load();
  return () => { active = false; window.clearTimeout(timer); unsubscribe(); };
}

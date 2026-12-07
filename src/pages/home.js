import { getDashboardState } from "../modules/dashboard/dashboard.service.js";
import { onLibraryChanged } from "../modules/library/library.events.js";
import { onCollectionsChanged } from "../modules/collections/collections.events.js";
import { renderDashboardSections } from "../components/dashboard-sections.js";
import { createEditorialRevealController } from "../components/editorial-reveals.js";
import { escapeHTML } from "../utils/dom.js";

export function renderHome() {
  return '<div class="page page-home odyssey-home">' +
    '<section class="odyssey-opening" data-journey-scene="opening" aria-labelledby="home-editorial-title">' +
      '<div class="odyssey-opening-art" id="home-editorial-art" aria-hidden="true">' +
        '<span class="odyssey-art-orbit odyssey-art-orbit--outer"></span><span class="odyssey-art-orbit odyssey-art-orbit--inner"></span>' +
        '<span class="odyssey-art-seal">O<span>✣</span></span>' +
      '</div>' +
      '<div class="odyssey-opening-copy" data-editorial-reveal="opening-copy">' +
        '<p class="eyebrow odyssey-kicker"><span class="eyebrow-line"></span> YOUR PERSONAL CULTURE ARCHIVE</p>' +
        '<h1 id="home-editorial-title" class="odyssey-title">A life in<br><em>other worlds.</em></h1>' +
        '<p class="odyssey-opening-intro">The stories you followed. The worlds you explored. The things that stayed.</p>' +
        '<a class="odyssey-enter-link" href="#/library">ENTER YOUR ARCHIVE <span aria-hidden="true">↘</span></a>' +
      '</div>' +
      '<div class="odyssey-opening-bottom" data-editorial-reveal="opening-details">' +
        '<div class="odyssey-stats" aria-label="Archive statistics">' +
          '<div><strong id="home-total">—</strong><span>ARCHIVED</span></div>' +
          '<div><strong id="home-in-progress">—</strong><span>IN PROGRESS</span></div>' +
          '<div><strong id="home-completed">—</strong><span>COMPLETED</span></div>' +
        '</div>' +
        '<nav class="odyssey-shortcuts" aria-label="Archive shortcuts">' +
          '<a href="#/library">Library <span>↗</span></a><a href="#/collections">Collections <span>↗</span></a>' +
          '<a href="#/add">Add something <span>＋</span></a><a href="#/settings">Shape this space <span>↗</span></a>' +
        '</nav>' +
      '</div>' +
      '<span class="odyssey-coordinate">ODYSSEY / PERSONAL ARCHIVE <i>01 — ∞</i></span>' +
    '</section>' +
    '<div id="home-dashboard-sections" class="odyssey-journey" aria-live="polite">' +
      '<div class="dashboard-loading"><span class="compass-glyph" aria-hidden="true">✣</span><p>Arranging your archive…</p></div>' +
    '</div>' +
    '<section class="odyssey-ending" data-journey-scene="ending" data-editorial-reveal="ending">' +
      '<span class="odyssey-ending-mark" aria-hidden="true">✣</span>' +
      '<p class="eyebrow">THE ARCHIVE CONTINUES</p>' +
      '<h2>Some worlds<br><em>stay with us.</em></h2>' +
      '<p class="odyssey-ending-copy">Keep the ones that matter. Come back whenever you like.</p>' +
      '<a class="odyssey-enter-link" href="#/library">RETURN TO YOUR ARCHIVE <span aria-hidden="true">↗</span></a>' +
      '<span class="odyssey-ending-foot">ODYSSEY · EVERY EXPERIENCE LEAVES A TRACE</span>' +
    '</section>' +
  '</div>';
}

function chooseRandomRecord(records, previousId = "") {
  if (!records.length) return [];
  const candidates = records.length > 1 ? records.filter((record) => record.entry.id !== previousId) : records;
  const index = Math.floor(Math.random() * candidates.length);
  return [candidates[index]];
}

function safeArtworkURL(value) {
  if (!value) return "";
  try {
    const url = new URL(String(value), window.location.href);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : "";
  } catch {
    return "";
  }
}

function updateHeroArtwork(root, records) {
  const host = root.querySelector("#home-editorial-art");
  if (!host) return;
  const valid = (records || []).filter((record) => safeArtworkURL(record.mediaItem?.coverUrl)).slice(0, 3);
  const fragments = valid.map((record, index) =>
    '<span class="odyssey-opening-fragment odyssey-opening-fragment--' + (index + 1) + '">' +
      '<img src="' + escapeHTML(safeArtworkURL(record.mediaItem.coverUrl)) + '" alt="" loading="' +
      (index === 0 ? "eager" : "lazy") + '" decoding="async" referrerpolicy="no-referrer">' +
    '</span>'
  ).join("");
  host.querySelectorAll(".odyssey-opening-fragment").forEach((node) => node.remove());
  host.insertAdjacentHTML("beforeend", fragments);
}

export function mountHome(root) {
  let active = true;
  let state = null;
  let requestId = 0;
  const reveals = createEditorialRevealController(root);

  const renderSections = () => {
    const target = root.querySelector("#home-dashboard-sections");
    if (target && state) {
      target.innerHTML = renderDashboardSections(state, state.preferences);
      reveals.refresh();
    }
  };

  const load = async () => {
    const currentRequest = ++requestId;
    try {
      const next = await getDashboardState();
      if (!active || currentRequest !== requestId) return;
      const previousId = state?.sections?.randomDiscovery?.[0]?.entry?.id || "";
      next.sections.randomDiscovery = chooseRandomRecord(next.records, previousId);
      state = next;
      root.querySelector("#home-total").textContent = String(next.total);
      root.querySelector("#home-in-progress").textContent = String(next.inProgressCount);
      root.querySelector("#home-completed").textContent = String(next.completedCount);
      updateHeroArtwork(root, next.sections.recentlyAdded);
      renderSections();
    } catch (error) {
      if (!active) return;
      const target = root.querySelector("#home-dashboard-sections");
      if (target) target.innerHTML = '<p class="inline-error" role="alert">' +
        escapeHTML(error.message || "Your dashboard could not be loaded.") + '</p>';
    }
  };

  const refreshRandom = (event) => {
    const button = event.target.closest("[data-dashboard-random-refresh]");
    if (!button || !root.contains(button) || !state) return;
    state.sections.randomDiscovery = chooseRandomRecord(
      state.records,
      state.sections.randomDiscovery?.[0]?.entry?.id || ""
    );
    const current = root.querySelector('[data-dashboard-section="randomDiscovery"]');
    const preference = state.preferences.sections.find((section) =>
      section.id === "randomDiscovery" && section.visible
    );
    if (!current || !preference) return;
    const markup = renderDashboardSections(state, { ...state.preferences, sections: [preference] });
    const holder = document.createElement("div");
    holder.innerHTML = markup;
    const replacement = holder.firstElementChild;
    if (replacement) {
      current.replaceWith(replacement);
      reveals.refresh();
    }
  };

  root.addEventListener("click", refreshRandom);
  const unsubscribeLibrary = onLibraryChanged(load);
  const unsubscribeCollections = onCollectionsChanged(load);
  load();

  return () => {
    active = false;
    requestId += 1;
    root.removeEventListener("click", refreshRandom);
    unsubscribeLibrary();
    unsubscribeCollections();
    reveals.destroy();
  };
}

import { getDashboardState } from "../modules/dashboard/dashboard.service.js";
import { onLibraryChanged } from "../modules/library/library.events.js";
import { onCollectionsChanged } from "../modules/collections/collections.events.js";
import { renderDashboardSections } from "../components/dashboard-sections.js";
import { createEditorialRevealController } from "../components/editorial-reveals.js";
import { escapeHTML } from "../utils/dom.js";

export function renderHome() {
  return '<div class="page page-home editorial-home">' +
    '<section class="editorial-hero" data-editorial-scene="hero" aria-labelledby="home-editorial-title">' +
      '<div class="editorial-hero-main" data-editorial-reveal="hero-copy"><p class="eyebrow editorial-kicker"><span class="eyebrow-line"></span> YOUR PERSONAL CULTURE ARCHIVE</p>' +
        '<h1 id="home-editorial-title" class="editorial-title">Your worlds,<br><em>in one place.</em></h1>' +
        '<p class="editorial-hero-intro">A personal record of the stories, places and experiences that stay with you.</p>' +
        '<a class="editorial-hero-link" href="#/library">Explore your archive <span aria-hidden="true">↓</span></a></div>' +
      '<div id="home-editorial-art" class="editorial-hero-art" aria-hidden="true" hidden></div>' +
      '<div class="editorial-compass" data-editorial-reveal="hero-mark" aria-hidden="true"><span>O</span><i>✣</i><small>EST. YOURS</small></div>' +
      '<div class="editorial-hero-base" data-editorial-reveal="hero-stats">' +
        '<div class="editorial-stats" aria-label="Archive statistics">' +
          '<div><strong id="home-total">—</strong><span>ENTRIES IN YOUR ARCHIVE</span></div>' +
          '<div><strong id="home-in-progress">—</strong><span>IN PROGRESS</span></div>' +
          '<div><strong id="home-completed">—</strong><span>COMPLETED</span></div>' +
        '</div>' +
        '<nav class="editorial-shortcuts" aria-label="Archive shortcuts">' +
          '<a href="#/library"><span aria-hidden="true">⌕</span> Search & library</a>' +
          '<a href="#/collections"><span aria-hidden="true">▤</span> Collections</a>' +
          '<a href="#/add"><span aria-hidden="true">＋</span> Add media</a>' +
          '<a href="#/settings"><span aria-hidden="true">⚙</span> Settings</a>' +
        '</nav>' +
      '</div>' +
    '</section>' +
    '<div id="home-dashboard-sections" class="dashboard-sections" aria-live="polite">' +
      '<div class="dashboard-loading"><span class="compass-glyph" aria-hidden="true">✣</span><p>Arranging your archive…</p></div>' +
    '</div>' +
    '<section class="dashboard-closing-note editorial-closing-scene" data-editorial-scene="closing" data-editorial-reveal="closing"><span aria-hidden="true">✣</span>' +
      '<p>Not everything needs a review.<br><em>Some things just deserve a place.</em></p>' +
      '<a class="editorial-hero-link" href="#/library">Return to your archive <span aria-hidden="true">↗</span></a>' +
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
  const record = records.find((item) => safeArtworkURL(item.mediaItem?.coverUrl));
  const source = safeArtworkURL(record?.mediaItem?.coverUrl);
  host.replaceChildren();
  if (!source) {
    host.hidden = true;
    return;
  }

  const image = document.createElement("img");
  image.src = source;
  image.alt = "";
  image.loading = "lazy";
  image.decoding = "async";
  image.draggable = false;
  host.append(image);
  host.hidden = false;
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

    // Replace only the discovery scene; all other scene progress and reveal state stays intact.
    const current = root.querySelector('[data-dashboard-section="randomDiscovery"]');
    const preference = state.preferences.sections.find((section) =>
      section.id === "randomDiscovery" && section.visible
    );
    if (!current || !preference) return;
    const markup = renderDashboardSections(state, {
      ...state.preferences,
      sections: [preference]
    });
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

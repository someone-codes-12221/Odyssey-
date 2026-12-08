import { getThemePreference, setThemePreference } from "../core/theme.js";
import {
  getDashboardState,
  saveDashboardPreferences,
  resetDashboardPreferences
} from "../modules/dashboard/dashboard.service.js";
import { DASHBOARD_SECTIONS, DASHBOARD_LIMITS } from "../modules/dashboard/dashboard.model.js";
import { renderDashboardSections } from "../components/dashboard-sections.js";
import { confirmAction } from "../components/confirmation-dialog.js";
import { onLibraryChanged } from "../modules/library/library.events.js";
import { onCollectionsChanged } from "../modules/collections/collections.events.js";
import { escapeHTML } from "../utils/dom.js";

function renderDashboardControls(preferences) {
  const definitions = new Map(DASHBOARD_SECTIONS.map((section) => [section.id, section]));
  return preferences.sections.map((section, index) => {
    const definition = definitions.get(section.id);
    if (!definition) return "";
    const layoutOptions = ["shelf", "grid", "list"].map((layout) =>
      '<option value="' + layout + '"' + (section.layout === layout ? " selected" : "") + '>' +
      ({ shelf: "Horizontal shelf", grid: "Grid", list: "Compact list" })[layout] + '</option>'
    ).join("");
    const limitOptions = DASHBOARD_LIMITS.map((limit) =>
      '<option value="' + limit + '"' + (section.limit === limit ? " selected" : "") + '>' + limit + ' items</option>'
    ).join("");
    const limitControl = section.id === "randomDiscovery"
      ? '<span class="dashboard-single-pick">One entry per refresh</span>'
      : '<label class="dashboard-setting-field"><span>Show</span><select data-dashboard-limit="' + section.id + '">' + limitOptions + '</select></label>';
    return '<article class="dashboard-pref-row" data-dashboard-pref="' + section.id + '">' +
      '<div class="dashboard-pref-main"><label class="dashboard-pref-toggle"><input type="checkbox" data-dashboard-visible="' +
      section.id + '"' + (section.visible ? " checked" : "") + '><span class="dashboard-pref-switch" aria-hidden="true"></span>' +
      '<span><strong>' + escapeHTML(definition.title) + '</strong><small>' + escapeHTML(definition.description) + '</small></span></label>' +
      '<div class="dashboard-order-controls"><button type="button" data-dashboard-move="up" data-dashboard-id="' + section.id +
      '" aria-label="Move ' + escapeHTML(definition.title) + ' up"' + (index === 0 ? " disabled" : "") + '>↑</button>' +
      '<button type="button" data-dashboard-move="down" data-dashboard-id="' + section.id +
      '" aria-label="Move ' + escapeHTML(definition.title) + ' down"' + (index === preferences.sections.length - 1 ? " disabled" : "") + '>↓</button></div></div>' +
      '<div class="dashboard-pref-options"><label class="dashboard-setting-field"><span>Layout</span><select data-dashboard-layout="' +
      section.id + '">' + layoutOptions + '</select></label>' + limitControl + '</div></article>';
  }).join("");
}

function chooseRandomRecord(records, previousId = "") {
  if (!records.length) return [];
  const candidates = records.length > 1 ? records.filter((record) => record.entry.id !== previousId) : records;
  return [candidates[Math.floor(Math.random() * candidates.length)]];
}

export function renderSettings() {
  return '<div class="page page-settings">' +
    '<section class="page-intro"><p class="eyebrow">MAKE IT YOURS</p><div class="page-title-row"><h1 class="page-title">Settings<span class="accent-period">.</span></h1><span class="page-index">PREFERENCES</span></div><p class="page-lede">A few small choices for how your personal archive feels and behaves.</p><a class="button button-dark" href="#/customization">Open Customization Studio <span aria-hidden="true">↗</span></a></section>' +
    '<section class="settings-section"><div><p class="eyebrow">APPEARANCE</p><h2 class="settings-heading">Choose your atmosphere.</h2><p class="settings-copy">Your choice is saved on this device. System Default follows your Android or browser appearance setting.</p></div>' +
      '<div><fieldset class="theme-options" id="theme-options"><legend class="visually-hidden">Theme preference</legend>' +
        '<label class="theme-option"><input type="radio" name="theme" value="light"><span class="theme-swatch theme-swatch-light" aria-hidden="true"></span><span><strong>Light Mode</strong><small>Warm paper and deep ink</small></span></label>' +
        '<label class="theme-option"><input type="radio" name="theme" value="dark"><span class="theme-swatch theme-swatch-dark" aria-hidden="true"></span><span><strong>Dark Mode</strong><small>Charcoal and warm ivory</small></span></label>' +
        '<label class="theme-option"><input type="radio" name="theme" value="system"><span class="theme-swatch theme-swatch-system" aria-hidden="true"></span><span><strong>System Default</strong><small>Follow device appearance</small></span></label>' +
      '</fieldset><p id="theme-save-status" class="settings-save-status" role="status" aria-live="polite"></p></div>' +
    '</section>' +
    '<section class="settings-section dashboard-settings-section" aria-labelledby="home-screen-settings-title">' +
      '<div><p class="eyebrow">DASHBOARD COMPOSITION</p><h2 class="settings-heading" id="home-screen-settings-title">Shape your home screen.</h2>' +
        '<p class="settings-copy">Choose what appears, put sections in your preferred order, and decide how much of your archive each section shows. Changes save on this device.</p>' +
        '<button class="button button-outline dashboard-reset-button" id="dashboard-reset" type="button">Restore default sections</button>' +
        '<p id="dashboard-save-status" class="settings-save-status" role="status" aria-live="polite"></p>' +
      '</div><div class="dashboard-settings-controls" id="dashboard-settings-controls"><div class="dashboard-settings-loading">Loading your dashboard preferences…</div></div>' +
      '<div class="dashboard-preview-wrap"><div class="dashboard-preview-heading"><div><p class="eyebrow">LIVE PREVIEW</p><h3>How your home screen will look.</h3></div><span>PREVIEW</span></div>' +
        '<div id="dashboard-preview" class="dashboard-preview"><div class="dashboard-settings-loading">Preparing your preview…</div></div></div>' +
    '</section>' +
    '<section class="settings-section settings-about"><div><p class="eyebrow">LOCAL BY DESIGN</p><h2 class="settings-heading">Your archive stays yours.</h2><p class="settings-copy">Your library, notes, ratings, progress, collections and dashboard preferences remain in this browser. Catalogue search uses public read APIs and caches catalogue metadata separately on this device.</p></div></section>' +
    '<section class="settings-section settings-about" id="catalogue-credits"><div><p class="eyebrow">CATALOGUE CREDITS</p><h2 class="settings-heading">The sources behind the search.</h2><div class="catalogue-credit-list">' +
      '<div><strong>TMDB</strong><p>This product uses the TMDB API but is not endorsed or certified by TMDB.</p><a href="https://www.themoviedb.org/about/logos-attribution" target="_blank" rel="noopener noreferrer">Approved TMDB logos and attribution ↗</a></div>' +
      '<div><strong>AniList</strong><p>Anime and manga catalogue metadata from AniList.</p><a href="https://anilist.co/" target="_blank" rel="noopener noreferrer">Visit AniList ↗</a></div>' +
      '<div><strong>Google Books</strong><p>Book metadata from the Google Books API.</p><a href="https://books.google.com/" target="_blank" rel="noopener noreferrer">Visit Google Books ↗</a></div>' +
      '<div><strong>RAWG</strong><p>Video game metadata and artwork from RAWG. Free personal use requires a source link on every page where RAWG data appears.</p><a href="https://rawg.io/" target="_blank" rel="noopener noreferrer">Visit RAWG ↗</a></div>' +
    '</div><p class="settings-copy">TMDB requires its approved logo in this credits section. Add the official asset from the linked TMDB attribution page before publishing catalogue features broadly.</p></div></section>' +
    '<div class="settings-back"><a class="text-link" href="#/home">Back to the archive <span aria-hidden="true">↗</span></a></div>' +
  '</div>';
}

export function mountSettings(root) {
  const fieldset = root.querySelector("#theme-options");
  const themeStatus = root.querySelector("#theme-save-status");
  const dashboardStatus = root.querySelector("#dashboard-save-status");
  const controls = root.querySelector("#dashboard-settings-controls");
  const preview = root.querySelector("#dashboard-preview");
  const selected = fieldset?.querySelector('input[value="' + getThemePreference() + '"]');
  if (selected) selected.checked = true;

  const onThemeChange = async (event) => {
    if (event.target.name !== "theme") return;
    try {
      await setThemePreference(event.target.value);
      if (themeStatus) themeStatus.textContent = "Appearance saved.";
    } catch (error) {
      if (themeStatus) themeStatus.textContent = error.message;
    }
  };
  fieldset?.addEventListener("change", onThemeChange);

  let active = true;
  let preferences = null;
  let state = null;
  let saveQueue = Promise.resolve();
  let revision = 0;

  const renderEditor = () => {
    if (controls && preferences) controls.innerHTML = renderDashboardControls(preferences);
  };

  const renderPreview = () => {
    if (!preview || !state || !preferences) return;
    preview.innerHTML = renderDashboardSections(state, preferences, { preview: true });
  };

  const persist = (next) => {
    const currentRevision = ++revision;
    dashboardStatus.textContent = "Saving dashboard preferences…";
    saveQueue = saveQueue.catch(() => {}).then(() => saveDashboardPreferences(next)).then(() => {
      if (active && currentRevision === revision) dashboardStatus.textContent = "Home screen preferences saved.";
    }).catch((error) => {
      if (active && currentRevision === revision) dashboardStatus.textContent = "Could not save: " + error.message;
    });
  };

  const refreshData = async () => {
    try {
      const next = await getDashboardState();
      if (!active) return;
      if (state?.sections?.randomDiscovery?.[0]) {
        next.sections.randomDiscovery = state.sections.randomDiscovery;
      } else {
        next.sections.randomDiscovery = chooseRandomRecord(next.records);
      }
      state = next;
      state.preferences = preferences || next.preferences;
      renderPreview();
    } catch (error) {
      if (active && preview) preview.innerHTML = '<p class="inline-error" role="alert">' + escapeHTML(error.message) + '</p>';
    }
  };

  const onDashboardChange = (event) => {
    const target = event.target;
    if (!preferences) return;
    const visibleId = target.dataset.dashboardVisible;
    const layoutId = target.dataset.dashboardLayout;
    const limitId = target.dataset.dashboardLimit;
    if (!visibleId && !layoutId && !limitId) return;
    const next = {
      version: 1,
      sections: preferences.sections.map((section) => {
        if (section.id === visibleId) return { ...section, visible: target.checked };
        if (section.id === layoutId) return { ...section, layout: target.value };
        if (section.id === limitId) return { ...section, limit: Number(target.value) };
        return { ...section };
      })
    };
    preferences = next;
    if (state) state.preferences = next;
    renderPreview();
    persist(next);
  };

  const moveSection = (event) => {
    const button = event.target.closest("[data-dashboard-move]");
    if (!button || !controls?.contains(button) || !preferences) return false;
    const index = preferences.sections.findIndex((section) => section.id === button.dataset.dashboardId);
    const targetIndex = index + (button.dataset.dashboardMove === "up" ? -1 : 1);
    if (index < 0 || targetIndex < 0 || targetIndex >= preferences.sections.length) return true;
    const sections = [...preferences.sections];
    [sections[index], sections[targetIndex]] = [sections[targetIndex], sections[index]];
    preferences = { version: 1, sections };
    if (state) state.preferences = preferences;
    renderEditor();
    renderPreview();
    persist(preferences);
    controls.querySelector('[data-dashboard-id="' + button.dataset.dashboardId + '"][data-dashboard-move="' + button.dataset.dashboardMove + '"]')?.focus();
    return true;
  };

  const onDashboardClick = async (event) => {
    if (moveSection(event)) return;
    const resetButton = event.target.closest("#dashboard-reset");
    if (resetButton) {
      const accepted = await confirmAction({
        title: "Restore the default home screen?",
        message: "This resets only dashboard visibility, order, layouts and item limits. Your media, collections, favourites, progress and journal entries will not be changed.",
        confirmLabel: "Restore defaults"
      });
      if (!accepted || !active) return;
      try {
        preferences = await resetDashboardPreferences();
        if (state) state.preferences = preferences;
        renderEditor();
        renderPreview();
        dashboardStatus.textContent = "Default home screen restored.";
      } catch (error) {
        dashboardStatus.textContent = "Could not reset: " + error.message;
      }
      return;
    }
    if (event.target.closest("[data-dashboard-random-refresh]") && state) {
      state.sections.randomDiscovery = chooseRandomRecord(
        state.records,
        state.sections.randomDiscovery?.[0]?.entry?.id || ""
      );
      renderPreview();
    }
  };

  controls?.addEventListener("change", onDashboardChange);
  root.addEventListener("click", onDashboardClick);

  let unsubscribeLibrary = () => {};
  let unsubscribeCollections = () => {};
  const initialize = async () => {
    try {
      const next = await getDashboardState();
      if (!active) return;
      state = next;
      preferences = next.preferences;
      state.sections.randomDiscovery = chooseRandomRecord(state.records);
      renderEditor();
      renderPreview();
      dashboardStatus.textContent = "Your dashboard preferences are ready.";
    } catch (error) {
      if (controls) controls.innerHTML = '<p class="inline-error" role="alert">' + escapeHTML(error.message) + '</p>';
      if (preview) preview.innerHTML = '<p class="inline-error">Preview unavailable.</p>';
    }
  };
  unsubscribeLibrary = onLibraryChanged(refreshData);
  unsubscribeCollections = onCollectionsChanged(refreshData);
  initialize();

  return () => {
    active = false;
    fieldset?.removeEventListener("change", onThemeChange);
    controls?.removeEventListener("change", onDashboardChange);
    root.removeEventListener("click", onDashboardClick);
    unsubscribeLibrary();
    unsubscribeCollections();
  };
}

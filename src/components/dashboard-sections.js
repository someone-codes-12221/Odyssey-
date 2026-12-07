import { renderMediaCard } from "./media-card.js";
import { renderCollectionCard } from "./collection-card.js";
import { DASHBOARD_SECTIONS } from "../modules/dashboard/dashboard.model.js";
import { escapeHTML } from "../utils/dom.js";

const definitions = new Map(DASHBOARD_SECTIONS.map((section) => [section.id, section]));

function revealAttributes(enabled, role, order = 0) {
  if (!enabled) return "";
  const delay = Math.min(Math.max(Number(order) || 0, 0), 7) * 45;
  return ' data-editorial-reveal="' + role + '" style="--editorial-delay:' + delay + 'ms"';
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

function renderSceneArtwork(sectionId, items) {
  const sources = (items || []).slice(0, 3).map((item) => {
    const value = sectionId === "collections" ? item.coverUrl : item.mediaItem?.coverUrl;
    return safeArtworkURL(value);
  }).filter(Boolean);
  const fragments = sources.map((source, index) =>
    '<span class="odyssey-scene-fragment odyssey-scene-fragment--' + (index + 1) + '">' +
      '<img src="' + escapeHTML(source) + '" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">' +
    '</span>'
  ).join("");
  return '<div class="odyssey-scene-art" aria-hidden="true">' +
    '<span class="odyssey-scene-orbit odyssey-scene-orbit--one"></span>' +
    '<span class="odyssey-scene-orbit odyssey-scene-orbit--two"></span>' +
    '<span class="odyssey-scene-glyph">✣</span>' + fragments + '</div>';
}

function relativeDate(value) {
  if (!value) return "RECENTLY";
  const timestamp = new Date(value).getTime();
  if (!Number.isFinite(timestamp)) return "RECENTLY";
  const days = Math.max(0, Math.floor((Date.now() - timestamp) / 86400000));
  if (days === 0) return "ADDED TODAY";
  if (days === 1) return "ADDED YESTERDAY";
  if (days < 7) return "ADDED " + days + " DAYS AGO";
  if (days < 30) {
    const weeks = Math.floor(days / 7);
    return "ADDED " + weeks + (weeks === 1 ? " WEEK AGO" : " WEEKS AGO");
  }
  return "ADDED " + new Date(timestamp).toLocaleDateString(undefined, { day: "numeric", month: "short" }).toUpperCase();
}

function editorialDetails(record, sectionId) {
  const entry = record.entry;
  if (sectionId === "recentlyAdded") return relativeDate(entry.addedAt);
  if (sectionId === "recentlyCompleted") {
    const history = Array.isArray(entry.completionHistory) ? entry.completionHistory : [];
    const completedAt = history.length ? history[history.length - 1] : entry.completedAt;
    const date = completedAt ? new Date(completedAt).toLocaleDateString(undefined, { day: "numeric", month: "short" }) : "";
    return date ? "COMPLETED " + date.toUpperCase() : "COMPLETED";
  }
  if (sectionId === "recentlyUpdated") {
    const value = record.dashboardUpdatedAt || entry.updatedAt;
    return "UPDATED " + relativeDate(value).replace(/^ADDED /, "");
  }
  if (sectionId === "currentlyExperiencing") return "IN YOUR CURRENT ROTATION";
  if (sectionId === "wantToExperience") return "ON YOUR LIST";
  return "";
}

function renderEmpty(sectionId, editorial) {
  const messages = {
    recentlyAdded: "Your new library entries will appear here.",
    collections: "Create a collection to start building your own shelves.",
    favourites: "Mark an entry as a favourite and it will find a place here.",
    recentlyCompleted: "Experiences you finish will gather here.",
    currentlyExperiencing: "Nothing is currently in progress.",
    wantToExperience: "Your planned experiences will appear here.",
    recentlyUpdated: "Progress, journal and library changes will appear here.",
    randomDiscovery: "Add something to your library to begin discovering it again."
  };
  return '<div class="dashboard-empty"' + revealAttributes(editorial, "empty") + '><span aria-hidden="true">✣</span><p>' +
    escapeHTML(messages[sectionId] || "Nothing to show just yet.") + '</p></div>';
}

function renderMediaItems(records, layout, sectionId, editorial) {
  const compact = layout === "list";
  return records.map((record, index) => {
    const classNames = ["dashboard-card", "dashboard-card--" + sectionId];
    if (index === 0 && sectionId === "recentlyAdded") classNames.push("dashboard-card-recent--lead");
    if (index === 0 && sectionId === "favourites") classNames.push("dashboard-card-favourite--lead");
    const label = sectionId === "favourites" ? "A PERSONAL FAVOURITE" : "";
    return renderMediaCard(record, {
      compact,
      showFavouriteToggle: false,
      showCollectionAction: false,
      wrapperClass: classNames.join(" "),
      editorialReveal: editorial,
      revealOrder: index,
      editorialMeta: editorialDetails(record, sectionId),
      editorialLabel: label
    });
  }).join("");
}

function renderSectionContent(sectionId, items, layout, editorial) {
  if (!items.length) return renderEmpty(sectionId, editorial);
  if (sectionId === "randomDiscovery") {
    return '<div class="dashboard-random-pick"' + revealAttributes(editorial, "feature") + '>' +
      renderMediaCard(items[0], {
        showFavouriteToggle: false,
        showCollectionAction: false,
        wrapperClass: "dashboard-card dashboard-card--random",
        editorialMeta: "A RANDOM PAGE FROM YOUR ARCHIVE"
      }) +
      '<button class="dashboard-refresh" type="button" data-dashboard-random-refresh>Find another entry <span aria-hidden="true">↻</span></button></div>';
  }
  if (sectionId === "collections") {
    return items.map((collection, index) => renderCollectionCard(collection, {
      editorialReveal: editorial,
      revealOrder: index
    })).join("");
  }
  return renderMediaItems(items, layout, sectionId, editorial);
}

function renderSectionContentMarkup(sectionId, items, layout, editorial) {
  return '<div class="dashboard-items dashboard-items--' + layout +
    (sectionId === "collections" ? " dashboard-items--collections" : "") + '">' +
    renderSectionContent(sectionId, items, layout, editorial) + '</div>';
}

export function renderDashboardSections(data, preferences, options = {}) {
  const sections = Array.isArray(preferences?.sections) ? preferences.sections : [];
  const visibleSections = sections.filter((section) => section.visible);
  if (!visibleSections.length) {
    return '<div class="dashboard-no-sections"><p class="eyebrow">A SPACE OF YOUR OWN</p><h2>Your dashboard is taking a quiet day.</h2><p>Turn sections back on in Settings → Home Screen.</p><a class="text-link" href="#/settings">Customize home screen ↗</a></div>';
  }

  const editorial = options.preview !== true;
  return visibleSections.map((preference, sceneIndex) => {
    const definition = definitions.get(preference.id);
    if (!definition) return "";
    const allItems = data?.sections?.[preference.id] || [];
    const limit = preference.id === "randomDiscovery" ? 1 : Number(preference.limit) || definition.limit;
    const items = allItems.slice(0, limit);
    const destination = preference.id === "collections" ? "#/collections" : "#/library";
    const layout = ["shelf", "grid", "list"].includes(preference.layout) ? preference.layout : definition.layout;
    const previewClass = options.preview ? " dashboard-section-preview" : "";
    const sceneAttribute = editorial ? ' data-journey-scene="' + definition.id + '"' : "";
    const art = editorial ? renderSceneArtwork(preference.id, items) : "";
    return '<section class="dashboard-section odyssey-chapter odyssey-chapter--' + definition.id + previewClass + '"' +
      sceneAttribute + ' data-dashboard-section="' + definition.id + '">' + art +
      '<div class="odyssey-chapter-content">' +
        '<div class="dashboard-section-heading"' + revealAttributes(editorial, "heading", sceneIndex) + '>' +
          '<div><p class="eyebrow">' + escapeHTML(definition.eyebrow) + '</p><h2>' + escapeHTML(definition.title) +
          '<span class="accent-period">.</span></h2><p class="dashboard-section-description">' + escapeHTML(definition.description) +
          '</p></div><div class="dashboard-section-meta"><span>' +
          (preference.id === "randomDiscovery" ? "ONE FROM YOUR LIBRARY" :
            preference.id === "collections" ? items.length + (items.length === 1 ? " SHELF" : " SHELVES") :
            items.length + (items.length === 1 ? " ENTRY" : " ENTRIES")) + '</span>' +
          (preference.id === "randomDiscovery" ? "" :
            '<a class="text-link" href="' + destination + '">' +
            (preference.id === "collections" ? "All collections" : "Open library") + ' ↗</a>') +
          '</div>' +
        '</div>' +
        renderSectionContentMarkup(preference.id, items, layout, editorial) +
      '</div>' +
      '<span class="odyssey-chapter-index" aria-hidden="true">' + String(sceneIndex + 2).padStart(2, "0") + ' / ' +
        String(visibleSections.length + 2).padStart(2, "0") + '</span>' +
    '</section>';
  }).join("");
}

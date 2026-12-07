import { renderMediaCard } from "./media-card.js";
import { renderCollectionCard } from "./collection-card.js";
import { DASHBOARD_SECTIONS } from "../modules/dashboard/dashboard.model.js";
import { escapeHTML } from "../utils/dom.js";

const definitions = new Map(DASHBOARD_SECTIONS.map((section) => [section.id, section]));

function safeArtworkURL(value) {
  if (!value) return "";
  try {
    const url = new URL(String(value), window.location.href);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : "";
  } catch {
    return "";
  }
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

function renderEmpty(sectionId) {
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
  return '<div class="dashboard-empty"><span aria-hidden="true">✣</span><p>' +
    escapeHTML(messages[sectionId] || "Nothing to show just yet.") + '</p></div>';
}

function renderMediaItems(records, layout, sectionId) {
  const compact = layout === "list";
  return records.map((record) => {
    const classNames = ["dashboard-card", "dashboard-card--" + sectionId];
    const label = sectionId === "favourites" ? "A PERSONAL FAVOURITE" : "";
    return renderMediaCard(record, {
      compact,
      showFavouriteToggle: false,
      showCollectionAction: false,
      wrapperClass: classNames.join(" "),
      editorialMeta: editorialDetails(record, sectionId),
      editorialLabel: label
    });
  }).join("");
}

function renderSectionContent(sectionId, items, layout) {
  if (!items.length) return renderEmpty(sectionId);
  if (sectionId === "randomDiscovery") {
    return '<div class="dashboard-random-pick">' +
      renderMediaCard(items[0], {
        showFavouriteToggle: false,
        showCollectionAction: false,
        wrapperClass: "dashboard-card dashboard-card--random",
        editorialMeta: "A RANDOM PAGE FROM YOUR ARCHIVE"
      }) +
      '<button class="dashboard-refresh" type="button" data-dashboard-random-refresh>Find another entry <span aria-hidden="true">↻</span></button></div>';
  }
  if (sectionId === "collections") {
    return items.map((collection) => renderCollectionCard(collection)).join("");
  }
  return renderMediaItems(items, layout, sectionId);
}

function renderSectionContentMarkup(sectionId, items, layout) {
  return '<div class="dashboard-items dashboard-items--' + layout +
    (sectionId === "collections" ? " dashboard-items--collections" : "") + '">' +
    renderSectionContent(sectionId, items, layout) + '</div>';
}

export function renderDashboardSections(data, preferences, options = {}) {
  const sections = Array.isArray(preferences?.sections) ? preferences.sections : [];
  const visibleSections = sections.filter((section) => section.visible);
  if (!visibleSections.length) {
    return '<div class="dashboard-no-sections"><p class="eyebrow">A SPACE OF YOUR OWN</p><h2>Your dashboard is taking a quiet day.</h2><p>Turn sections back on in Settings → Home Screen.</p><a class="text-link" href="#/settings">Customize home screen ↗</a></div>';
  }

  const editorial = options.preview !== true;
  return visibleSections.map((preference) => {
    const definition = definitions.get(preference.id);
    if (!definition) return "";
    const allItems = data?.sections?.[preference.id] || [];
    const limit = preference.id === "randomDiscovery" ? 1 : Number(preference.limit) || definition.limit;
    const items = allItems.slice(0, limit);
    const destination = preference.id === "collections" ? "#/collections" : "#/library";
    const layout = ["shelf", "grid", "list"].includes(preference.layout) ? preference.layout : definition.layout;
    const previewClass = options.preview ? " dashboard-section-preview" : "";
    const pinned = layout === "shelf" || items.length === 0;
    const scrollAttributes = editorial
      ? ' data-scroll-scene="true" data-scroll-pinned="' + String(pinned) + '"'
      : "";
    return '<section class="dashboard-section odyssey-chapter odyssey-chapter--' + definition.id + previewClass + '"' +
      scrollAttributes + ' data-dashboard-section="' + definition.id + '">' +
      '<div class="odyssey-chapter-content">' +
        '<div class="dashboard-section-heading">' +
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
        renderSectionContentMarkup(preference.id, items, layout) +
      '</div>' +
    '</section>';
  }).join("");
}

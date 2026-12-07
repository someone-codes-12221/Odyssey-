import { renderMediaCard } from "./media-card.js";
import { renderCollectionCard } from "./collection-card.js";
import { DASHBOARD_SECTIONS } from "../modules/dashboard/dashboard.model.js";
import { escapeHTML } from "../utils/dom.js";

const definitions = new Map(DASHBOARD_SECTIONS.map((section) => [section.id, section]));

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

function renderMediaItems(records, layout) {
  const compact = layout === "list";
  return records.map((record) => renderMediaCard(record, {
    compact,
    showFavouriteToggle: false,
    showCollectionAction: false
  })).join("");
}

function renderSectionContent(sectionId, items, layout) {
  if (!items.length) return renderEmpty(sectionId);
  if (sectionId === "randomDiscovery") {
    return '<div class="dashboard-random-pick">' +
      renderMediaCard(items[0], { showFavouriteToggle: false, showCollectionAction: false }) +
      '<button class="dashboard-refresh" type="button" data-dashboard-random-refresh>Find another entry <span aria-hidden="true">↻</span></button></div>';
  }
  if (sectionId === "collections") {
    return items.map(renderCollectionCard).join("");
  }
  return renderMediaItems(items, layout);
}

export function renderDashboardSections(data, preferences, options = {}) {
  const sections = Array.isArray(preferences?.sections) ? preferences.sections : [];
  const visibleSections = sections.filter((section) => section.visible);
  if (!visibleSections.length) {
    return '<div class="dashboard-no-sections"><p class="eyebrow">A SPACE OF YOUR OWN</p><h2>Your dashboard is taking a quiet day.</h2><p>Turn sections back on in Settings → Home Screen.</p><a class="text-link" href="#/settings">Customize home screen ↗</a></div>';
  }

  return visibleSections.map((preference) => {
    const definition = definitions.get(preference.id);
    if (!definition) return "";
    const allItems = data?.sections?.[preference.id] || [];
    const limit = preference.id === "randomDiscovery" ? 1 : Number(preference.limit) || definition.limit;
    const items = allItems.slice(0, limit);
    const destination = preference.id === "collections" ? "#/collections" : "#/library";
    const layout = ["shelf", "grid", "list"].includes(preference.layout) ? preference.layout : definition.layout;
    const content = renderSectionContent(preference.id, items, layout);
    const countLabel = preference.id === "randomDiscovery" ? "ONE FROM YOUR LIBRARY" :
      preference.id === "collections" ? items.length + (items.length === 1 ? " SHELF" : " SHELVES") :
      items.length + (items.length === 1 ? " ENTRY" : " ENTRIES");
    const previewClass = options.preview ? " dashboard-section-preview" : "";
    return '<section class="dashboard-section' + previewClass + '" data-dashboard-section="' + definition.id + '">' +
      '<div class="dashboard-section-heading"><div><p class="eyebrow">' + escapeHTML(definition.eyebrow) + '</p><h2>' +
      escapeHTML(definition.title) + '<span class="accent-period">.</span></h2><p class="dashboard-section-description">' +
      escapeHTML(definition.description) + '</p></div><div class="dashboard-section-meta"><span>' +
      escapeHTML(countLabel) + '</span>' + (preference.id === "randomDiscovery" ? "" :
        '<a class="text-link" href="' + destination + '">' +
        (preference.id === "collections" ? "All collections" : "Open library") + ' ↗</a>') +
      '</div></div><div class="dashboard-items dashboard-items--' + layout +
      (preference.id === "collections" ? " dashboard-items--collections" : "") + '">' + content + '</div></section>';
  }).join("");
}

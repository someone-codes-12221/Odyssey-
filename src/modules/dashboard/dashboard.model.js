export const DASHBOARD_SETTINGS_KEY = "dashboard.preferences";
export const DASHBOARD_LIMITS = Object.freeze([4, 6, 8, 12]);
export const DASHBOARD_LAYOUTS = Object.freeze(["shelf", "grid", "list"]);

export const DASHBOARD_SECTIONS = Object.freeze([
  { id: "recentlyAdded", title: "Recently Added", eyebrow: "FRESHLY ARCHIVED", description: "The latest additions to your library.", layout: "shelf", limit: 6 },
  { id: "collections", title: "My Collections", eyebrow: "YOUR CURATED SHELVES", description: "The collections you have put together.", layout: "grid", limit: 6 },
  { id: "favourites", title: "Favourites", eyebrow: "KEPT CLOSE", description: "Entries you have marked as favourites.", layout: "shelf", limit: 6 },
  { id: "recentlyCompleted", title: "Recently Completed", eyebrow: "CHAPTERS CLOSED", description: "Experiences you have recently marked completed.", layout: "shelf", limit: 6 },
  { id: "currentlyExperiencing", title: "Currently Experiencing", eyebrow: "IN PROGRESS", description: "Things you are currently reading, watching or playing.", layout: "shelf", limit: 6 },
  { id: "wantToExperience", title: "Want to Experience", eyebrow: "ON YOUR LIST", description: "Things you have planned for later.", layout: "grid", limit: 6 },
  { id: "recentlyUpdated", title: "Recently Updated", eyebrow: "LATEST NOTES", description: "Entries with recent progress, journal or library changes.", layout: "list", limit: 6 },
  { id: "randomDiscovery", title: "Random Discovery", eyebrow: "A LITTLE DETOUR", description: "One random entry from your own library.", layout: "shelf", limit: 1 }
]);

export function createDefaultDashboardPreferences() {
  return {
    version: 1,
    sections: DASHBOARD_SECTIONS.map((section) => ({
      id: section.id,
      visible: true,
      layout: section.layout,
      limit: section.limit
    }))
  };
}

export function normalizeDashboardPreferences(source) {
  const defaults = createDefaultDashboardPreferences();
  const provided = Array.isArray(source?.sections) ? source.sections : [];
  const byId = new Map(provided.filter((item) => item && typeof item.id === "string").map((item) => [item.id, item]));
  const sections = [];
  const seen = new Set();

  // Keep the user's valid order, then append any sections introduced by a newer app version.
  provided.forEach((item) => {
    const definition = DASHBOARD_SECTIONS.find((section) => section.id === item?.id);
    if (!definition || seen.has(definition.id)) return;
    seen.add(definition.id);
    const fallback = defaults.sections.find((section) => section.id === definition.id);
    const layout = DASHBOARD_LAYOUTS.includes(item.layout) ? item.layout : fallback.layout;
    const limit = definition.id === "randomDiscovery" ? 1 :
      DASHBOARD_LIMITS.includes(Number(item.limit)) ? Number(item.limit) : fallback.limit;
    sections.push({
      id: definition.id,
      visible: typeof item.visible === "boolean" ? item.visible : true,
      layout,
      limit
    });
  });

  defaults.sections.forEach((section) => {
    if (!seen.has(section.id)) sections.push(section);
  });

  return { version: 1, sections };
}

export function validateDashboardPreferences(source) {
  if (!source || typeof source !== "object" || Array.isArray(source)) {
    return { valid: false, errors: ["Dashboard preferences must be an object."], data: createDefaultDashboardPreferences() };
  }
  return { valid: true, errors: [], data: normalizeDashboardPreferences(source) };
}

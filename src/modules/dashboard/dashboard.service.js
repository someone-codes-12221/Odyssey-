import { readDashboardSnapshot, writeDashboardPreferences } from "./dashboard.repository.js";
import {
  createDefaultDashboardPreferences,
  normalizeDashboardPreferences,
  validateDashboardPreferences
} from "./dashboard.model.js";

const RECENT_ACTIVITY_TYPES = new Set([
  "progress-updated", "journal-updated", "rating-updated",
  "status-changed", "updated", "favorite-changed", "session"
]);

function newestFirst(a, b) {
  return String(b || "").localeCompare(String(a || ""));
}

function latestCompletion(entry) {
  const history = Array.isArray(entry.completionHistory) ? entry.completionHistory : [];
  return history.length ? history[history.length - 1] : entry.completedAt || entry.updatedAt || entry.addedAt;
}

function buildRecentlyUpdated(records, activityLogs) {
  const recordById = new Map(records.map((record) => [record.entry.id, record]));
  const seen = new Set();
  const result = [];

  [...activityLogs].sort((a, b) => newestFirst(a.occurredAt, b.occurredAt)).forEach((activity) => {
    if (!RECENT_ACTIVITY_TYPES.has(activity.type) || seen.has(activity.entryId)) return;
    const record = recordById.get(activity.entryId);
    if (!record) return;
    seen.add(activity.entryId);
    result.push({ ...record, dashboardUpdatedAt: activity.occurredAt, dashboardActivityType: activity.type });
  });

  records
    .filter(({ entry }) => !seen.has(entry.id) && entry.updatedAt && entry.updatedAt !== entry.addedAt)
    .sort((a, b) => newestFirst(a.entry.updatedAt, b.entry.updatedAt))
    .forEach((record) => result.push({ ...record, dashboardUpdatedAt: record.entry.updatedAt }));

  return result;
}

export async function getDashboardState() {
  const snapshot = await readDashboardSnapshot();
  const records = snapshot.records;
  const completed = records
    .filter(({ entry }) => entry.status === "COMPLETED")
    .sort((a, b) => newestFirst(latestCompletion(a.entry), latestCompletion(b.entry)));
  const sections = {
    recentlyAdded: [...records].sort((a, b) => newestFirst(a.entry.addedAt, b.entry.addedAt)),
    collections: [...snapshot.collections].sort((a, b) => newestFirst(a.updatedAt, b.updatedAt)),
    favourites: records
      .filter(({ entry }) => entry.isFavorite === true)
      .sort((a, b) => newestFirst(a.entry.updatedAt, b.entry.updatedAt)),
    recentlyCompleted: completed,
    currentlyExperiencing: records
      .filter(({ entry }) => entry.status === "IN_PROGRESS")
      .sort((a, b) => newestFirst(a.entry.updatedAt, b.entry.updatedAt)),
    wantToExperience: records
      .filter(({ entry }) => entry.status === "PLANNED")
      .sort((a, b) => newestFirst(a.entry.addedAt, b.entry.addedAt)),
    recentlyUpdated: buildRecentlyUpdated(records, snapshot.activityLogs),
    randomDiscovery: []
  };

  return {
    total: records.length,
    inProgressCount: sections.currentlyExperiencing.length,
    completedCount: records.filter(({ entry }) => entry.status === "COMPLETED").length,
    sections,
    records,
    preferences: normalizeDashboardPreferences(snapshot.storedPreferences)
  };
}

export async function saveDashboardPreferences(source) {
  const checked = validateDashboardPreferences(source);
  if (!checked.valid) throw new Error(checked.errors.join(" "));
  await writeDashboardPreferences(checked.data);
  return checked.data;
}

export async function resetDashboardPreferences() {
  const defaults = createDefaultDashboardPreferences();
  await writeDashboardPreferences(defaults);
  return defaults;
}

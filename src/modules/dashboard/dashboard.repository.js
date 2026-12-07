import { performTransaction } from "../../core/database.js";
import { DASHBOARD_SETTINGS_KEY } from "./dashboard.model.js";

function requestPromise(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("IndexedDB request failed."));
  });
}

export function readDashboardSnapshot() {
  return performTransaction(
    ["libraryEntries", "mediaItems", "collections", "activityLogs", "settings"],
    (stores) => Promise.all([
      requestPromise(stores.libraryEntries.getAll()),
      requestPromise(stores.mediaItems.getAll()),
      requestPromise(stores.collections.getAll()),
      requestPromise(stores.activityLogs.getAll()),
      requestPromise(stores.settings.get(DASHBOARD_SETTINGS_KEY))
    ]).then(([entries, mediaItems, collections, activityLogs, setting]) => {
      const mediaById = new Map(mediaItems.map((item) => [item.id, item]));
      const records = entries
        .map((entry) => ({ entry, mediaItem: mediaById.get(entry.mediaItemId) }))
        .filter((record) => record.mediaItem);
      return {
        records,
        collections,
        activityLogs,
        storedPreferences: setting?.value ?? null
      };
    })
  );
}

export function writeDashboardPreferences(preferences) {
  return performTransaction("settings", (stores) => requestPromise(stores.settings.put({
    key: DASHBOARD_SETTINGS_KEY,
    value: preferences,
    updatedAt: new Date().toISOString()
  })), "readwrite");
}

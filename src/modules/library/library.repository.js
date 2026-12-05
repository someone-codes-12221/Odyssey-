import { performTransaction } from "../../core/database.js";

function requestPromise(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("IndexedDB request failed."));
  });
}

function activityRecord(entryId, type, detail = {}) {
  return {
    id: globalThis.crypto?.randomUUID?.() || "act-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8),
    entryId,
    type,
    detail,
    occurredAt: new Date().toISOString()
  };
}

export function listLibraryRecords() {
  return performTransaction(["libraryEntries", "mediaItems"], (stores) =>
    Promise.all([
      requestPromise(stores.libraryEntries.getAll()),
      requestPromise(stores.mediaItems.getAll())
    ]).then(([entries, mediaItems]) => {
      const byId = new Map(mediaItems.map((item) => [item.id, item]));
      return entries
        .map((entry) => ({ entry, mediaItem: byId.get(entry.mediaItemId) }))
        .filter((record) => record.mediaItem);
    })
  );
}

export function getLibraryRecord(entryId) {
  return performTransaction(["libraryEntries", "mediaItems"], (stores) =>
    new Promise((resolve, reject) => {
      const entryRequest = stores.libraryEntries.get(entryId);
      entryRequest.onerror = () => reject(entryRequest.error);
      entryRequest.onsuccess = () => {
        const entry = entryRequest.result;
        if (!entry) {
          resolve(null);
          return;
        }
        const mediaRequest = stores.mediaItems.get(entry.mediaItemId);
        mediaRequest.onerror = () => reject(mediaRequest.error);
        mediaRequest.onsuccess = () => {
          resolve(mediaRequest.result ? { entry, mediaItem: mediaRequest.result } : null);
        };
      };
    })
  );
}

export function findMediaItems() {
  return performTransaction("mediaItems", (stores) => requestPromise(stores.mediaItems.getAll()));
}

export function insertLibraryRecord(mediaItem, entry) {
  return performTransaction(["mediaItems", "libraryEntries", "activityLogs"], (stores) => {
    const log = activityRecord(entry.id, "created", { title: mediaItem.title, kind: mediaItem.kind });
    return Promise.all([
      requestPromise(stores.mediaItems.add(mediaItem)),
      requestPromise(stores.libraryEntries.add(entry)),
      requestPromise(stores.activityLogs.add(log))
    ]);
  }, "readwrite");
}

export function updateLibraryRecord(mediaItem, entry, activityType = "updated") {
  return performTransaction(["mediaItems", "libraryEntries", "activityLogs"], (stores) => {
    const log = activityRecord(entry.id, activityType, { title: mediaItem.title, status: entry.status });
    return Promise.all([
      requestPromise(stores.mediaItems.put(mediaItem)),
      requestPromise(stores.libraryEntries.put(entry)),
      requestPromise(stores.activityLogs.add(log))
    ]);
  }, "readwrite");
}

export function removeLibraryRecord(record) {
  return performTransaction(["mediaItems", "libraryEntries", "activityLogs"], (stores) => {
    const log = activityRecord(record.entry.id, "deleted", { title: record.mediaItem.title, kind: record.mediaItem.kind });
    return Promise.all([
      requestPromise(stores.mediaItems.delete(record.mediaItem.id)),
      requestPromise(stores.libraryEntries.delete(record.entry.id)),
      requestPromise(stores.activityLogs.add(log))
    ]);
  }, "readwrite");
}

export function getSetting(key) {
  return performTransaction("settings", (stores) => requestPromise(stores.settings.get(key)));
}

export function saveSetting(key, value) {
  return performTransaction("settings", (stores) =>
    requestPromise(stores.settings.put({
      key,
      value,
      updatedAt: new Date().toISOString()
    })), "readwrite");
}

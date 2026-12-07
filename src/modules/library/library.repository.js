import { performTransaction } from "../../core/database.js";
import { normalizeTitle } from "./library.model.js";

function requestPromise(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("IndexedDB request failed."));
  });
}

function activityRecord(entryId, type, detail = {}, occurredAt = new Date().toISOString(), id = null) {
  return {
    id: id || globalThis.crypto?.randomUUID?.() || "act-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8),
    entryId,
    type,
    detail,
    occurredAt
  };
}

function joinRecords(entries, mediaItems) {
  const byId = new Map(mediaItems.map((item) => [item.id, item]));
  return entries.map((entry) => ({ entry, mediaItem: byId.get(entry.mediaItemId) })).filter((record) => record.mediaItem);
}

export function listLibraryRecords() {
  return performTransaction(["libraryEntries", "mediaItems"], (stores) =>
    Promise.all([requestPromise(stores.libraryEntries.getAll()), requestPromise(stores.mediaItems.getAll())])
      .then(([entries, mediaItems]) => joinRecords(entries, mediaItems))
  );
}

export function queryLibraryRecords(options = {}) {
  return performTransaction(["libraryEntries", "mediaItems"], (stores) => {
    const entryRequest = options.favoritesOnly
      ? stores.libraryEntries.index("by-favorite").getAll(true)
      : options.status && options.status !== "all"
        ? stores.libraryEntries.index("by-status").getAll(options.status)
        : stores.libraryEntries.getAll();
    const itemRequest = options.kind && options.kind !== "all"
      ? stores.mediaItems.index("by-kind").getAll(options.kind)
      : stores.mediaItems.getAll();
    return Promise.all([requestPromise(entryRequest), requestPromise(itemRequest)]).then(([entries, mediaItems]) => {
      const query = normalizeTitle(options.query || "");
      const matchingEntries = options.status && options.status !== "all"
        ? entries.filter((entry) => entry.status === options.status)
        : entries;
      const matchingItems = query ? mediaItems.filter((item) => String(item.normalizedTitle || "").includes(query)) : mediaItems;
      return joinRecords(matchingEntries, matchingItems);
    });
  });
}

export function findEntriesByStatus(status) {
  return performTransaction("libraryEntries", (stores) => requestPromise(stores.libraryEntries.index("by-status").getAll(status)));
}
export function findMediaItemsByKind(kind) {
  return performTransaction("mediaItems", (stores) => requestPromise(stores.mediaItems.index("by-kind").getAll(kind)));
}
export async function searchMediaItemsByTitle(query) {
  const normalized = normalizeTitle(query);
  if (!normalized) return [];
  return performTransaction("mediaItems", (stores) => requestPromise(stores.mediaItems.index("by-normalized-title").getAll())
    .then((items) => items.filter((item) => String(item.normalizedTitle || "").includes(normalized))));
}

export function getLibraryRecord(entryId) {
  return performTransaction(["libraryEntries", "mediaItems"], (stores) => new Promise((resolve, reject) => {
    const entryRequest = stores.libraryEntries.get(entryId);
    entryRequest.onerror = () => reject(entryRequest.error);
    entryRequest.onsuccess = () => {
      const entry = entryRequest.result;
      if (!entry) return resolve(null);
      const mediaRequest = stores.mediaItems.get(entry.mediaItemId);
      mediaRequest.onerror = () => reject(mediaRequest.error);
      mediaRequest.onsuccess = () => resolve(mediaRequest.result ? { entry, mediaItem: mediaRequest.result } : null);
    };
  }));
}

export function getLibraryRecordForMediaItem(mediaItemId) {
  return performTransaction(["libraryEntries", "mediaItems"], (stores) => new Promise((resolve, reject) => {
    const entryRequest = stores.libraryEntries.index("by-media-item").get(mediaItemId);
    entryRequest.onerror = () => reject(entryRequest.error);
    entryRequest.onsuccess = () => {
      const entry = entryRequest.result;
      if (!entry) return resolve(null);
      const mediaRequest = stores.mediaItems.get(mediaItemId);
      mediaRequest.onerror = () => reject(mediaRequest.error);
      mediaRequest.onsuccess = () => resolve(mediaRequest.result ? { entry, mediaItem: mediaRequest.result } : null);
    };
  }));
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

export function updateLibraryRecord(mediaItem, entry, activityType = "updated", activityDetail = {}) {
  return performTransaction(["mediaItems", "libraryEntries", "activityLogs"], (stores) => {
    const log = activityRecord(entry.id, activityType, { title: mediaItem.title, status: entry.status, ...activityDetail });
    return Promise.all([
      requestPromise(stores.mediaItems.put(mediaItem)),
      requestPromise(stores.libraryEntries.put(entry)),
      requestPromise(stores.activityLogs.add(log))
    ]);
  }, "readwrite");
}

export function saveEntryActivity(entry, type, detail = {}, occurredAt = new Date().toISOString(), activityId = null) {
  return performTransaction(["libraryEntries", "activityLogs"], (stores) => {
    const log = activityRecord(entry.id, type, detail, occurredAt, activityId);
    return Promise.all([
      requestPromise(stores.libraryEntries.put(entry)),
      requestPromise(stores.activityLogs.add(log))
    ]);
  }, "readwrite");
}

export function getActivityLogsForEntry(entryId) {
  return performTransaction("activityLogs", (stores) =>
    requestPromise(stores.activityLogs.index("by-entry-id").getAll(entryId))
      .then((logs) => logs.sort((a, b) => String(a.occurredAt).localeCompare(String(b.occurredAt))))
  );
}

// Removing a library entry also removes its ID from every collection in the same
// IndexedDB transaction. Collection deletion never deletes media records.
export function removeLibraryRecord(record) {
  return performTransaction(["mediaItems", "libraryEntries", "activityLogs", "collections"], (stores) => {
    const log = activityRecord(record.entry.id, "deleted", { title: record.mediaItem.title, kind: record.mediaItem.kind });
    const pruneCollections = requestPromise(stores.collections.getAll()).then((collections) =>
      Promise.all(collections.filter((collection) =>
        Array.isArray(collection.entryIds) && collection.entryIds.includes(record.entry.id)
      ).map((collection) => requestPromise(stores.collections.put({
        ...collection,
        entryIds: collection.entryIds.filter((id) => id !== record.entry.id),
        updatedAt: new Date().toISOString()
      }))))
    );
    return Promise.all([
      requestPromise(stores.mediaItems.delete(record.mediaItem.id)),
      requestPromise(stores.libraryEntries.delete(record.entry.id)),
      requestPromise(stores.activityLogs.add(log)),
      pruneCollections
    ]);
  }, "readwrite");
}

export function getSetting(key) {
  return performTransaction("settings", (stores) => requestPromise(stores.settings.get(key)));
}
export function saveSetting(key, value) {
  return performTransaction("settings", (stores) => requestPromise(stores.settings.put({
    key, value, updatedAt: new Date().toISOString()
  })), "readwrite");
}

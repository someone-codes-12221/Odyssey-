import { performTransaction } from "../../core/database.js";

function requestPromise(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("IndexedDB request failed."));
  });
}

export function listCollectionRecords() {
  return performTransaction("collections", (stores) =>
    requestPromise(stores.collections.getAll())
  );
}

export function getCollectionRecord(collectionId) {
  return performTransaction("collections", (stores) =>
    requestPromise(stores.collections.get(collectionId))
  );
}

export function getCollectionWithEntries(collectionId) {
  return performTransaction(["collections", "libraryEntries", "mediaItems"], (stores) =>
    Promise.all([
      requestPromise(stores.collections.get(collectionId)),
      requestPromise(stores.libraryEntries.getAll()),
      requestPromise(stores.mediaItems.getAll())
    ]).then(([collection, entries, mediaItems]) => {
      if (!collection) return null;
      const entryMap = new Map(entries.map((entry) => [entry.id, entry]));
      const itemMap = new Map(mediaItems.map((item) => [item.id, item]));
      const records = [];
      const missingEntryIds = [];
      const entryIds = Array.isArray(collection.entryIds) ? collection.entryIds : [];
      entryIds.forEach((entryId) => {
        const entry = entryMap.get(entryId);
        const mediaItem = entry ? itemMap.get(entry.mediaItemId) : null;
        if (entry && mediaItem) records.push({ entry, mediaItem });
        else missingEntryIds.push(entryId);
      });
      return { collection: { ...collection, entryIds }, records, missingEntryIds };
    })
  );
}

export function saveCollectionRecord(collection) {
  return performTransaction("collections", (stores) =>
    requestPromise(stores.collections.put(collection)), "readwrite"
  );
}

export function deleteCollectionRecord(collectionId) {
  return performTransaction("collections", (stores) =>
    requestPromise(stores.collections.delete(collectionId)), "readwrite"
  );
}

export function addEntryToCollectionRecord(collectionId, entryId) {
  return performTransaction(["collections", "libraryEntries"], (stores) =>
    Promise.all([
      requestPromise(stores.collections.get(collectionId)),
      requestPromise(stores.libraryEntries.get(entryId))
    ]).then(([collection, entry]) => {
      if (!collection) throw new Error("This collection no longer exists.");
      if (!entry) throw new Error("Only entries already in your library can be added.");
      const entryIds = Array.isArray(collection.entryIds) ? collection.entryIds : [];
      if (entryIds.includes(entryId)) return collection;
      const updated = {
        ...collection,
        entryIds: [...entryIds, entryId],
        updatedAt: new Date().toISOString()
      };
      return requestPromise(stores.collections.put(updated)).then(() => updated);
    }), "readwrite"
  );
}

export function removeEntryFromCollectionRecord(collectionId, entryId) {
  return performTransaction("collections", (stores) =>
    requestPromise(stores.collections.get(collectionId)).then((collection) => {
      if (!collection) throw new Error("This collection no longer exists.");
      const entryIds = Array.isArray(collection.entryIds) ? collection.entryIds : [];
      const updated = {
        ...collection,
        entryIds: entryIds.filter((id) => id !== entryId),
        updatedAt: new Date().toISOString()
      };
      return requestPromise(stores.collections.put(updated)).then(() => updated);
    }), "readwrite"
  );
}

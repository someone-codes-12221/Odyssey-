const DATABASE_NAME = "odyssey-db";
const DATABASE_VERSION = 4;

export const STORE_NAMES = Object.freeze(["mediaItems", "libraryEntries", "collections", "activityLogs", "syncQueue", "settings", "catalogCache"]);
let databasePromise = null;

export class OdysseyDatabaseError extends Error {
  constructor(message, cause) {
    super(message);
    this.name = "OdysseyDatabaseError";
    this.cause = cause;
  }
}

export function handleDatabaseErrors(error, operation = "database operation") {
  const detail = error && error.message ? error.message : "Unknown storage error";
  return new OdysseyDatabaseError("ODYSSEY could not complete the " + operation + ": " + detail, error);
}

function ensureStore(database, transaction, name, keyPath) {
  return database.objectStoreNames.contains(name)
    ? transaction.objectStore(name)
    : database.createObjectStore(name, { keyPath });
}

function createIndex(store, name, keyPath, options = {}) {
  if (!store.indexNames.contains(name)) store.createIndex(name, keyPath, options);
}

// Existing stores and records are extended additively; no store is cleared or recreated.
function migrateLibraryEntryDefaults(store) {
  const defaults = {
    firstImpressions: "", finalThoughts: "", personalReview: "",
    favouriteMoment: "", favouriteCharacter: "", favouriteCreator: "", mainTakeaway: "",
    rewatchThoughts: "", thoughtsDuringSeries: "", favouriteEpisode: "",
    thoughtsOnEnding: "", favouriteChapter: "", gameplayExperience: "",
    privateNotes: "", highlights: []
  };
  const request = store.openCursor();
  request.onsuccess = () => {
    const cursor = request.result;
    if (!cursor) return;
    const entry = cursor.value;
    const prior = entry.journal && typeof entry.journal === "object" ? entry.journal : {};
    const journal = { ...defaults, ...prior };
    journal.highlights = Array.isArray(prior.highlights) ? prior.highlights : [];
    cursor.update({
      ...entry,
      isFavorite: entry.isFavorite === true,
      journal
    });
    cursor.continue();
  };
}

// Version 4 adds journal/favourite defaults and indexes without replacing any records.
function upgradeDatabase(database, transaction) {
  let store;
  store = ensureStore(database, transaction, "mediaItems", "id");
  createIndex(store, "by-kind", "kind");
  createIndex(store, "by-normalized-title", "normalizedTitle");
  createIndex(store, "by-provider-key", "externalProvider.key");

  store = ensureStore(database, transaction, "libraryEntries", "id");
  createIndex(store, "by-media-item", "mediaItemId");
  createIndex(store, "by-status", "status");
  createIndex(store, "by-added-at", "addedAt");
  createIndex(store, "by-updated-at", "updatedAt");
  createIndex(store, "by-completed-at", "completedAt");
  createIndex(store, "by-favorite", "isFavorite");
  migrateLibraryEntryDefaults(store);

  store = ensureStore(database, transaction, "collections", "id");
  createIndex(store, "by-updated-at", "updatedAt");

  store = ensureStore(database, transaction, "activityLogs", "id");
  createIndex(store, "by-occurred-at", "occurredAt");
  createIndex(store, "by-type", "type");
  createIndex(store, "by-entry-id", "entryId");
  createIndex(store, "by-entry-occurred-at", ["entryId", "occurredAt"]);

  store = ensureStore(database, transaction, "syncQueue", "id");
  createIndex(store, "by-status", "status");
  createIndex(store, "by-created-at", "createdAt");

  store = ensureStore(database, transaction, "settings", "key");
  createIndex(store, "by-updated-at", "updatedAt");

  store = ensureStore(database, transaction, "catalogCache", "key");
  createIndex(store, "by-expires-at", "expiresAt");
}

export function openDatabase() {
  if (databasePromise) return databasePromise;
  if (!("indexedDB" in window)) {
    return Promise.reject(handleDatabaseErrors(new Error("IndexedDB is not supported in this browser"), "database initialization"));
  }

  databasePromise = new Promise((resolve, reject) => {
    let request;
    try {
      request = window.indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
    } catch (error) {
      reject(handleDatabaseErrors(error, "database initialization"));
      return;
    }

    request.onupgradeneeded = () => {
      try {
        upgradeDatabase(request.result, request.transaction);
      } catch (error) {
        request.transaction.abort();
        reject(handleDatabaseErrors(error, "database upgrade"));
      }
    };

    request.onsuccess = () => {
      const database = request.result;
      database.onversionchange = () => {
        database.close();
        databasePromise = null;
      };
      resolve(database);
    };
    request.onerror = () => {
      databasePromise = null;
      reject(handleDatabaseErrors(request.error, "database initialization"));
    };
    request.onblocked = () => {
      databasePromise = null;
      reject(handleDatabaseErrors(new Error("A previous ODYSSEY tab is blocking the database upgrade"), "database initialization"));
    };
  }).catch((error) => {
    databasePromise = null;
    throw error;
  });
  return databasePromise;
}

export async function getStore(storeName, mode = "readonly") {
  if (!STORE_NAMES.includes(storeName)) throw handleDatabaseErrors(new Error("Unknown object store: " + storeName), "opening an object store");
  const database = await openDatabase();
  try {
    const transaction = database.transaction(storeName, mode);
    return { store: transaction.objectStore(storeName), transaction, database };
  } catch (error) {
    throw handleDatabaseErrors(error, "opening the " + storeName + " store");
  }
}

export function performTransaction(storeNames, operation, mode = "readonly") {
  return openDatabase().then((database) => new Promise((resolve, reject) => {
    const names = Array.isArray(storeNames) ? storeNames : [storeNames];
    let transaction;
    let result;
    try {
      if (!names.length || names.some((name) => !STORE_NAMES.includes(name))) throw new Error("A valid object store is required");
      transaction = database.transaction(names, mode);
      const stores = {};
      names.forEach((name) => { stores[name] = transaction.objectStore(name); });
      result = operation(stores, transaction);
    } catch (error) {
      if (transaction) transaction.abort();
      reject(handleDatabaseErrors(error, "starting a transaction"));
      return;
    }
    transaction.oncomplete = () => resolve(result);
    transaction.onerror = () => reject(handleDatabaseErrors(transaction.error, "committing a transaction"));
    transaction.onabort = () => reject(handleDatabaseErrors(transaction.error || new Error("Transaction aborted"), "committing a transaction"));
  })).catch((error) => {
    throw error instanceof OdysseyDatabaseError ? error : handleDatabaseErrors(error, "running a transaction");
  });
}

export function requestToPromise(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(handleDatabaseErrors(request.error, "reading a database request"));
  });
}

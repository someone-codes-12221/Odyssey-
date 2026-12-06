import { performTransaction } from "../../core/database.js";

export async function readCatalogCache(key) {
  return performTransaction("catalogCache", (stores) => new Promise((resolve, reject) => {
    const request = stores.catalogCache.get(key);
    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () => reject(request.error || new Error("Catalogue cache read failed."));
  }));
}

export async function writeCatalogCache(key, data, ttl) {
  const now = Date.now();
  return performTransaction("catalogCache", (stores) => new Promise((resolve, reject) => {
    const request = stores.catalogCache.put({
      key,
      data,
      savedAt: now,
      expiresAt: now + ttl
    });
    request.onsuccess = () => resolve(true);
    request.onerror = () => reject(request.error || new Error("Catalogue cache write failed."));
  }), "readwrite");
}

export async function getCatalogCache(key) {
  const record = await readCatalogCache(key);
  if (!record) return null;
  return { data: record.data, stale: record.expiresAt <= Date.now(), savedAt: record.savedAt };
}

export async function clearCatalogCache() {
  return performTransaction("catalogCache", (stores) => new Promise((resolve, reject) => {
    const request = stores.catalogCache.clear();
    request.onsuccess = () => resolve(true);
    request.onerror = () => reject(request.error || new Error("Catalogue cache could not be cleared."));
  }), "readwrite");
}

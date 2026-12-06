import { CATALOG_CONFIG } from "./config.js";
import { getCatalogCache, writeCatalogCache } from "./catalog.cache.js";
import { searchTmdb, getTmdbDetail } from "./providers/tmdb.js";
import { searchAniList, getAniListDetail } from "./providers/anilist.js";
import { searchGoogleBooks, getGoogleBookDetail } from "./providers/google-books.js";
import { searchRawg, getRawgDetail } from "./providers/rawg.js";

const SEARCHERS = {
  movie: (query, page, signal) => searchTmdb("movie", query, page, signal),
  tv: (query, page, signal) => searchTmdb("tv", query, page, signal),
  anime: (query, page, signal) => searchAniList("anime", query, page, signal),
  manga: (query, page, signal) => searchAniList("manga", query, page, signal),
  book: (query, page, signal) => searchGoogleBooks(query, page, signal),
  game: (query, page, signal) => searchRawg(query, page, signal)
};
const DETAILS = {
  tmdb: {
    movie: (id, signal) => getTmdbDetail("movie", id, signal),
    tv: (id, signal) => getTmdbDetail("tv", id, signal)
  },
  anilist: {
    anime: (id, signal) => getAniListDetail("anime", id, signal),
    manga: (id, signal) => getAniListDetail("manga", id, signal)
  },
  googlebooks: { book: getGoogleBookDetail },
  rawg: { game: getRawgDetail }
};
const ALL_KINDS = ["movie", "tv", "anime", "book", "manga", "game"];

function cacheKey(parts) {
  return parts.map((part) => encodeURIComponent(String(part ?? ""))).join("|");
}

async function cachedRequest(key, ttl, loader, signal) {
  let cached = null;
  try { cached = await getCatalogCache(key); } catch { /* Cache is optional if browser storage is unavailable. */ }
  if (cached && !cached.stale) return { ...cached.data, fromCache: true, stale: false };
  try {
    const data = await loader();
    if (signal?.aborted) throw new DOMException("Search cancelled", "AbortError");
    try { await writeCatalogCache(key, data, ttl); } catch { /* Never fail a live request because cache writing failed. */ }
    return { ...data, fromCache: false, stale: false };
  } catch (error) {
    if (error?.name === "AbortError") throw error;
    if (cached) return { ...cached.data, fromCache: true, stale: true, warning: error.message };
    throw error;
  }
}

async function searchOne(kind, query, page, signal) {
  const key = cacheKey(["search", kind, query.toLocaleLowerCase(), page]);
  return cachedRequest(key, CATALOG_CONFIG.searchCacheTtl, () => SEARCHERS[kind](query, page, signal), signal);
}

export async function searchCatalog(query, category = "all", page = 1, signal) {
  const kinds = category === "all" ? ALL_KINDS : [category];
  const jobs = kinds.map(async (kind) => {
    try {
      const result = await searchOne(kind, query, page, signal);
      return { kind, ...result, error: null };
    } catch (error) {
      if (error?.name === "AbortError") throw error;
      return { kind, items: [], page, hasMore: false, total: 0, error: error.message || "Search failed." };
    }
  });
  const settled = await Promise.all(jobs);
  const errors = settled.filter((item) => item.error).map((item) => ({ kind: item.kind, message: item.error }));
  const successful = settled.filter((item) => !item.error);
  const items = successful.flatMap((item) => item.items || []);
  const hasMore = successful.some((item) => item.hasMore);
  const fromCache = successful.length > 0 && successful.every((item) => item.fromCache);
  const stale = successful.some((item) => item.stale);
  if (!successful.length) {
    throw new Error(errors.map((item) => item.message).join(" · ") || "No catalogue providers are available.");
  }
  return { items, errors, page, hasMore, fromCache, stale, successfulProviders: successful.length, total: successful.reduce((sum, item) => sum + (item.total || 0), 0) };
}

export async function getCatalogDetail(provider, kind, id, signal) {
  const loader = DETAILS[provider]?.[kind];
  if (!loader) throw new Error("This catalogue provider does not support the selected category.");
  const key = cacheKey(["detail", provider, kind, id]);
  return cachedRequest(key, CATALOG_CONFIG.detailCacheTtl, async () => ({ item: await loader(id, signal) }), signal)
    .then((result) => ({ ...result.item, fromCache: result.fromCache, stale: result.stale, warning: result.warning || "" }));
}

export function getCatalogCategories() {
  return [
    { id: "all", label: "All" },
    { id: "movie", label: "Movies" },
    { id: "tv", label: "TV Shows" },
    { id: "anime", label: "Anime" },
    { id: "book", label: "Books" },
    { id: "manga", label: "Manga" },
    { id: "game", label: "Games" }
  ];
}

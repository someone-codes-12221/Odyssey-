import { postProxy } from "../config.js";
import { normalizeTmdb } from "../catalog.normalizer.js";

export async function searchTmdb(kind, query, page = 1, signal) {
  const response = await postProxy("tmdb", { action: "search", kind, query, page }, signal);
  const items = (response.results || []).map((item) => normalizeTmdb(item, kind));
  return { items, page: response.page || page, hasMore: (response.page || page) < (response.total_pages || 1), total: response.total_results || items.length };
}

export async function getTmdbDetail(kind, id, signal) {
  const item = await postProxy("tmdb", { action: "detail", kind, id }, signal);
  return normalizeTmdb(item, kind, true);
}

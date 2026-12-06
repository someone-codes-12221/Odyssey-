import { postProxy } from "../config.js";
import { normalizeRawg } from "../catalog.normalizer.js";

export async function searchRawg(query, page = 1, signal) {
  const response = await postProxy("rawg", { action: "search", query, page }, signal);
  const items = (response.results || []).map((item) => normalizeRawg(item));
  return { items, page, hasMore: Boolean(response.next), total: response.count || items.length };
}

export async function getRawgDetail(id, signal) {
  const item = await postProxy("rawg", { action: "detail", id }, signal);
  return normalizeRawg(item, true);
}

import { normalizeGoogleBook } from "../catalog.normalizer.js";
import { CATALOG_CONFIG, CatalogConfigurationError, CatalogRequestError } from "../config.js";

const ENDPOINT = "https://www.googleapis.com/books/v1/volumes";
async function request(url, signal) {
  let response;
  try { response = await fetch(url, { signal, headers: { "Accept": "application/json" } }); }
  catch (error) {
    if (error?.name === "AbortError") throw error;
    throw new CatalogRequestError("Could not reach Google Books. Check your internet connection.");
  }
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new CatalogRequestError(body.error?.message || "Google Books request failed.", response.status);
  return body;
}

function withApiKey(url) {
  if (!CATALOG_CONFIG.googleBooksApiKey) {
    throw new CatalogConfigurationError("Google Books search needs a Google Books API key. Add googleBooksApiKey to ODYSSEY_CONFIG in index.html and restrict that key to the Books API and your GitHub Pages referrer.");
  }
  url.searchParams.set("key", CATALOG_CONFIG.googleBooksApiKey);
  return url;
}

export async function searchGoogleBooks(query, page = 1, signal) {
  const startIndex = (page - 1) * 20;
  const url = withApiKey(new URL(ENDPOINT));
  url.searchParams.set("q", query);
  url.searchParams.set("startIndex", String(startIndex));
  url.searchParams.set("maxResults", "20");
  url.searchParams.set("printType", "books");
  const data = await request(url.href, signal);
  const items = (data.items || []).map((item) => normalizeGoogleBook(item));
  return { items, page, hasMore: startIndex + items.length < (data.totalItems || 0), total: data.totalItems || 0 };
}

export async function getGoogleBookDetail(id, signal) {
  const url = withApiKey(new URL(ENDPOINT + "/" + encodeURIComponent(id)));
  const data = await request(url.href, signal);
  return normalizeGoogleBook(data, true);
}

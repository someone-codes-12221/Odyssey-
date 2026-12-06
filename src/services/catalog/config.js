const supplied = globalThis.ODYSSEY_CONFIG || {};

export const CATALOG_CONFIG = Object.freeze({
  supabaseUrl: String(supplied.supabaseUrl || "").replace(/\/$/, ""),
  supabaseAnonKey: String(supplied.supabaseAnonKey || ""),
  googleBooksApiKey: String(supplied.googleBooksApiKey || ""),
  searchCacheTtl: 24 * 60 * 60 * 1000,
  detailCacheTtl: 7 * 24 * 60 * 60 * 1000,
  searchDebounceMs: 550,
  pageSize: 20
});

export class CatalogConfigurationError extends Error {
  constructor(message) {
    super(message);
    this.name = "CatalogConfigurationError";
  }
}

export class CatalogRequestError extends Error {
  constructor(message, status = 0) {
    super(message);
    this.name = "CatalogRequestError";
    this.status = status;
  }
}

export function requireProxy(provider) {
  if (!CATALOG_CONFIG.supabaseUrl || !CATALOG_CONFIG.supabaseAnonKey) {
    throw new CatalogConfigurationError(
      provider.toUpperCase() + " search needs the ODYSSEY Supabase proxy. Add the public Supabase URL and anon key in the ODYSSEY_CONFIG block in index.html, then deploy the " + provider + "-proxy Edge Function. No provider secret belongs in this file."
    );
  }
  return CATALOG_CONFIG.supabaseUrl + "/functions/v1/" + provider + "-proxy";
}

export async function postProxy(provider, payload, signal) {
  const url = requireProxy(provider);
  let response;
  try {
    response = await fetch(url, {
      method: "POST",
      signal,
      headers: {
        "Content-Type": "application/json",
        "apikey": CATALOG_CONFIG.supabaseAnonKey,
        "Authorization": "Bearer " + CATALOG_CONFIG.supabaseAnonKey
      },
      body: JSON.stringify(payload)
    });
  } catch (error) {
    if (error?.name === "AbortError") throw error;
    throw new CatalogRequestError("Could not reach the " + provider.toUpperCase() + " catalogue proxy. Check your connection and Supabase setup.");
  }
  let body;
  try { body = await response.json(); }
  catch { throw new CatalogRequestError(provider.toUpperCase() + " returned an unreadable response.", response.status); }
  if (!response.ok) {
    const message = body?.error || body?.message || (response.status === 404 ? "The " + provider.toUpperCase() + " proxy is not deployed." : "The " + provider.toUpperCase() + " request failed.");
    throw new CatalogRequestError(String(message), response.status);
  }
  return body;
}

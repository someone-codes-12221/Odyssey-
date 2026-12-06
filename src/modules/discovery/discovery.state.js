import { getSetting, saveSetting } from "../../modules/library/library.repository.js";

const HISTORY_KEY = "catalog.searchHistory";
const HISTORY_LIMIT = 8;

export async function getSearchHistory() {
  try {
    const record = await getSetting(HISTORY_KEY);
    return Array.isArray(record?.value) ? record.value : [];
  } catch {
    return [];
  }
}

export async function rememberSearch(query) {
  const value = String(query || "").trim();
  if (value.length < 2) return getSearchHistory();
  const current = await getSearchHistory();
  const next = [value, ...current.filter((item) => item.toLocaleLowerCase() !== value.toLocaleLowerCase())].slice(0, HISTORY_LIMIT);
  await saveSetting(HISTORY_KEY, next);
  return next;
}

export async function clearSearchHistory() {
  await saveSetting(HISTORY_KEY, []);
  return [];
}

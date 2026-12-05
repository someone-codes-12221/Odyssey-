import { getSetting, saveSetting } from "../modules/library/library.repository.js";

const THEME_KEY = "theme";
const ALLOWED_THEMES = ["light", "dark", "system"];
let currentPreference = "system";
let mediaQuery = null;

function validTheme(value) {
  return ALLOWED_THEMES.includes(value) ? value : "system";
}

function cachePreference(value) {
  try {
    window.localStorage.setItem("odyssey.theme.v1", value);
  } catch {
    // IndexedDB remains the durable preference store when local storage is blocked.
  }
}

function updateThemeColor() {
  const meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) return;
  const dark = document.documentElement.dataset.theme === "dark" ||
    (document.documentElement.dataset.theme === "system" && window.matchMedia?.("(prefers-color-scheme: dark)")?.matches);
  meta.setAttribute("content", dark ? "#181a17" : "#eae5d9");
}

export function applyTheme(preference) {
  currentPreference = validTheme(preference);
  document.documentElement.dataset.theme = currentPreference;
  document.documentElement.style.colorScheme = currentPreference === "system" ? "light dark" : currentPreference;
  document.documentElement.dataset.themeReady = "true";
  cachePreference(currentPreference);
  updateThemeColor();
  window.dispatchEvent(new CustomEvent("odyssey:theme-changed", { detail: { theme: currentPreference } }));
}

function handleSystemChange() {
  if (currentPreference === "system") updateThemeColor();
}

export async function initializeTheme() {
  let cached = "system";
  try {
    cached = validTheme(window.localStorage.getItem("odyssey.theme.v1"));
  } catch {
    // The CSS system preference is still applied before this module runs.
  }

  let preference = cached;
  try {
    const stored = await getSetting(THEME_KEY);
    if (stored?.value) preference = validTheme(stored.value);
  } catch {
    // Keep the early cached/system preference if local database access is unavailable.
  }

  applyTheme(preference);
  if (mediaQuery) {
    if (mediaQuery.removeEventListener) mediaQuery.removeEventListener("change", handleSystemChange);
    else mediaQuery.removeListener(handleSystemChange);
  }
  mediaQuery = window.matchMedia?.("(prefers-color-scheme: dark)") || null;
  if (mediaQuery) {
    if (mediaQuery.addEventListener) mediaQuery.addEventListener("change", handleSystemChange);
    else mediaQuery.addListener(handleSystemChange);
  }
  return preference;
}

export function getThemePreference() {
  return currentPreference;
}

export async function setThemePreference(preference) {
  const next = validTheme(preference);
  applyTheme(next);
  try {
    await saveSetting(THEME_KEY, next);
    return next;
  } catch (error) {
    throw new Error("Theme changed for this visit, but could not be saved: " + error.message);
  }
}

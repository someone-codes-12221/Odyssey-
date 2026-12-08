import { initRouter } from "./router.js";
import { openDatabase } from "./core/database.js";
import { initializeTheme } from "./core/theme.js";
import { initializeCustomization } from "./modules/customization/customization.service.js";

const storageStatus = document.getElementById("storage-status");
const pwaStatus = document.getElementById("pwa-status");

function setStatus(element, message, state) {
  if (!element) return;
  element.textContent = message;
  if (state) element.dataset.state = state;
}

async function initializeLocalDatabase() {
  try {
    await openDatabase();
    setStatus(storageStatus, "LOCAL ARCHIVE READY", "ready");
  } catch (error) {
    setStatus(storageStatus, "LOCAL STORAGE UNAVAILABLE", "error");
    window.dispatchEvent(new CustomEvent("odyssey:storage-error", { detail: { message: error.message } }));
  }
}

async function registerOfflineShell() {
  if (!("serviceWorker" in navigator)) {
    setStatus(pwaStatus, "OFFLINE INSTALL NOT AVAILABLE", "muted");
    return;
  }
  if (!window.isSecureContext) {
    setStatus(pwaStatus, "HTTPS REQUIRED FOR OFFLINE MODE", "muted");
    return;
  }
  try {
    const scriptURL = new URL("../service-worker.js", import.meta.url);
    const scopeURL = new URL("../", import.meta.url);
    const registration = await navigator.serviceWorker.register(scriptURL, { scope: scopeURL.pathname, updateViaCache: "none" });
    setStatus(pwaStatus, registration.active ? "OFFLINE SHELL ACTIVE" : "OFFLINE WORKER REGISTERED", "ready");
    navigator.serviceWorker.ready.then(() => setStatus(pwaStatus, "OFFLINE SHELL ACTIVE", "ready"));
  } catch (error) {
    setStatus(pwaStatus, "OFFLINE SETUP UNAVAILABLE", "error");
    window.dispatchEvent(new CustomEvent("odyssey:pwa-error", { detail: { message: error.message } }));
  }
}

async function boot() {
  await initializeTheme();
  await initializeCustomization();
  initRouter();
  initializeLocalDatabase();
  registerOfflineShell();
}

boot().catch((error) => {
  setStatus(storageStatus, "STARTUP ERROR", "error");
  console.error("ODYSSEY startup failed", error);
});

const CACHE_PREFIX = "odyssey-shell-";
const CACHE_VERSION = "v16";
const CACHE_NAME = CACHE_PREFIX + CACHE_VERSION;

const APP_SHELL = [
  "./index.html", "./manifest.webmanifest",
  "./styles/variables.css", "./styles/base.css", "./styles/layout.css",
  "./styles/components.css", "./styles/pages.css", "./styles/responsive-fixes.css",
  "./styles/theme.css", "./styles/phase2.css", "./styles/catalog.css", "./styles/phase4.css", "./styles/phase5.css",
  "./styles/phase6.css", "./styles/phase7.css", "./styles/customization.css",
  "./src/app.js", "./src/router.js",
  "./src/core/database.js", "./src/core/storage.js", "./src/core/events.js", "./src/core/theme.js",
  "./src/modules/customization/customization.service.js",
  "./src/components/shell.js", "./src/components/empty-state.js",
  "./src/components/media-card.js", "./src/components/media-form.js",
  "./src/components/favourite-control.js", "./src/components/journal-editor.js",
  "./src/components/progress-updater.js", "./src/components/experience-timeline.js",
  "./src/components/media-detail.js", "./src/components/confirmation-dialog.js",
  "./src/components/search-bar.js", "./src/components/search-result.js", "./src/components/search-results.js",
  "./src/components/catalogue-detail.js",
  "./src/components/collection-card.js", "./src/components/collection-editor.js",
  "./src/components/collection-picker.js", "./src/components/library-entry-picker.js",
  "./src/components/collection-detail.js",
  "./src/components/dashboard-sections.js", "./src/components/editorial-reveals.js",
  "./src/pages/home.js", "./src/pages/library.js", "./src/pages/add.js", "./src/pages/customization.js",
  "./src/pages/collections.js", "./src/pages/insights.js", "./src/pages/item.js", "./src/pages/settings.js", "./src/pages/catalogue.js",
  "./src/modules/library/library.model.js", "./src/modules/library/library.validation.js",
  "./src/modules/library/library.repository.js", "./src/modules/library/library.service.js",
  "./src/modules/library/library.events.js",
  "./src/modules/collections/collections.model.js", "./src/modules/collections/collections.validation.js",
  "./src/modules/collections/collections.repository.js", "./src/modules/collections/collections.service.js",
  "./src/modules/collections/collections.events.js",
  "./src/modules/dashboard/dashboard.model.js", "./src/modules/dashboard/dashboard.repository.js",
  "./src/modules/dashboard/dashboard.service.js",
  "./src/modules/journal/journal.model.js", "./src/modules/journal/journal.validation.js", "./src/modules/journal/journal.service.js",
  "./src/modules/progress/progress.validation.js", "./src/modules/progress/progress.service.js",
  "./src/modules/discovery/discovery.controller.js", "./src/modules/discovery/discovery.state.js",
  "./src/services/catalog/config.js", "./src/services/catalog/catalog.cache.js",
  "./src/services/catalog/catalog.normalizer.js", "./src/services/catalog/catalog.service.js",
  "./src/services/catalog/providers/tmdb.js", "./src/services/catalog/providers/anilist.js",
  "./src/services/catalog/providers/google-books.js", "./src/services/catalog/providers/rawg.js",
  "./src/utils/dom.js", "./src/utils/media.js",
  "./assets/icons/odyssey-icon.svg", "./assets/icons/odyssey-maskable.svg"
];

const scopedURL = (path) => new URL(path, self.registration.scope).href;

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(APP_SHELL.map(scopedURL));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names
      .filter((name) => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME)
      .map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const requestURL = new URL(request.url);
  const scopeURL = new URL(self.registration.scope);
  if (requestURL.origin !== scopeURL.origin) return;

  event.respondWith((async () => {
    const cached = await caches.match(request);
    if (cached) return cached;
    try {
      return await fetch(request);
    } catch (error) {
      if (request.mode === "navigate") {
        const fallback = await caches.match(scopedURL("./index.html"));
        if (fallback) return fallback;
      }
      throw error;
    }
  })());
});

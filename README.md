# ODYSSEY

**Every experience leaves a trace.**

ODYSSEY is a mobile-first personal archive for the films, series, anime, books, manga and games that become part of your story. Phase 1 establishes the responsive application shell, navigation, local database schema and Progressive Web App foundation.

## Technology

- HTML5 and CSS3
- Vanilla JavaScript with native ES modules
- IndexedDB for the local data foundation
- Service Workers for application-shell caching
- Web App Manifest for installation
- Hash-based routing for GitHub Pages compatibility

There is no framework, build step or third-party runtime dependency.

## Project structure

    ODYSSEY/
    ├── index.html
    ├── manifest.webmanifest
    ├── service-worker.js
    ├── README.md
    ├── assets/
    │   └── icons/
    │       ├── odyssey-icon.svg
    │       └── odyssey-maskable.svg
    ├── src/
    │   ├── app.js
    │   ├── router.js
    │   ├── core/
    │   │   ├── database.js
    │   │   ├── storage.js
    │   │   └── events.js
    │   ├── components/
    │   │   ├── shell.js
    │   │   └── empty-state.js
    │   ├── pages/
    │   │   ├── home.js
    │   │   ├── library.js
    │   │   ├── add.js
    │   │   ├── collections.js
    │   │   └── insights.js
    │   ├── utils/
    │   │   ├── dom.js
    │   │   └── media.js
    └── styles/
        ├── variables.css
        ├── base.css
        ├── layout.css
        ├── components.css
        └── pages.css

## Run locally

A local HTTP server is required for ES modules, IndexedDB and service-worker testing. From the repository directory, run:

    python -m http.server 8000

Then open:

    http://localhost:8000/

No package installation or build command is needed.

## Deploy with GitHub Pages

1. Push the project files to the repository's default branch.
2. Open the repository's **Settings → Pages**.
3. Choose **Deploy from a branch**.
4. Select the default branch and the repository root folder.
5. Save and open the published Pages URL.

The application uses relative asset URLs and derives the service-worker script and scope from the module URL. This supports a project site such as https://username.github.io/Odyssey-/ without assuming the site is hosted at the domain root. Hash routes keep page navigation within the single static entry point.

## Install on Android

1. Open the published HTTPS site in a Chromium-based Android browser.
2. Allow the first visit to finish loading so the application shell can be cached.
3. Open the browser menu and choose **Install app** or **Add to Home screen**.
4. Launch ODYSSEY from the new home-screen icon.

The service worker caches the app shell only. It does not indiscriminately cache external API responses. Offline support covers the application interface; future remote catalogue features will need their own explicit network and cache policies.

## Local database foundation

The database name is odyssey-db, at schema version 1. The upgrade path creates these stores without inserting example data:

| Store | Key path | Initial indexes |
| --- | --- | --- |
| mediaItems | id | kind, normalizedTitle |
| libraryEntries | id | mediaItemId, status, addedAt |
| collections | id | updatedAt |
| activityLogs | id | occurredAt, type |
| syncQueue | id | status, createdAt |
| settings | key | updatedAt |

Database responsibilities live in src/core/database.js. openDatabase() owns the versioned connection, getStore() opens a single store transaction, performTransaction() wraps multi-store work, and requestToPromise() adapts IndexedDB requests. handleDatabaseErrors() normalizes failures for callers.

Future schema changes should increment DATABASE_VERSION and add or update stores and indexes inside upgradeDatabase(). Do not rename or repurpose existing key paths once user data exists; use a migration instead. Keep transaction callbacks synchronous when scheduling IndexedDB requests so the browser does not close a transaction between asynchronous steps.

## Current implementation — Phase 1

- Responsive editorial interface and five working destinations: Home, Library, Add, Collections and Insights.
- Functional media-type selection on Add, plus working Library category, search-input and sort-control state.
- IndexedDB v1 initialization with six empty object stores and indexes.
- PWA manifest, vector app icons, scoped service-worker registration and versioned application-shell cache.
- Offline navigation fallback to the cached application entry point.
- No sample library items, fake statistics or fabricated activity.

Search and sort controls are interface foundations only; the Phase 1 library has no records to search or sort. Media selection does not yet call an external catalogue. Collections and Insights are honest empty states.

## Development roadmap

- **Phase 1 — Foundation:** app shell, navigation, responsive design, IndexedDB schema and PWA. (Current)
- **Phase 2 — Personal library:** media records, library-entry workflows, status tracking and local CRUD.
- **Phase 3 — Catalogue discovery:** external metadata search and media detail matching.
- **Phase 4 — Collections and notes:** custom collections, descriptions, covers and personal reflections.
- **Phase 5 — Insights:** real statistics and activity views derived from the user's archive.
- **Phase 6 — Sync and resilience:** account layer, optional cloud sync, conflict handling and backup/restore.

## Scope and privacy

Phase 1 stores only the IndexedDB schema; it does not create demo entries or send personal data to a server. Authentication, cloud synchronization, catalogue APIs, reviews, collection editing, computed statistics and recommendation systems are intentionally out of scope.

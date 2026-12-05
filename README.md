# ODYSSEY

**Every experience leaves a trace.**

ODYSSEY is a mobile-first personal media archive for movies, TV shows, anime, books, manga and video games. It is a static, GitHub Pages-friendly web app with local-first storage.

## Technology

- HTML5, CSS custom properties and responsive CSS
- Vanilla JavaScript ES modules
- IndexedDB (odyssey-db) for durable local records and preferences
- Service Worker and Web App Manifest for PWA installation/offline shell
- Hash routing for GitHub Pages repository subpaths
- No framework, package manager or build step

## Project structure

    ODYSSEY/
    ├── index.html
    ├── manifest.webmanifest
    ├── service-worker.js
    ├── assets/icons/
    ├── src/
    │   ├── app.js
    │   ├── router.js
    │   ├── core/ (database, storage, events, theme)
    │   ├── components/ (shell, empty-state, media-card, media-form, media-detail, confirmation-dialog)
    │   ├── modules/library/ (model, validation, repository, service, events)
    │   ├── pages/ (home, library, add, collections, insights, item, settings)
    │   └── utils/ (dom, media)
    └── styles/ (variables, base, layout, components, pages, responsive-fixes, theme, phase2)

## Run locally

Use a local HTTP server from the repository folder:

    python -m http.server 8000

Open http://localhost:8000/. No dependency installation or build process is required.

## GitHub Pages deployment

1. Push to the repository's default branch.
2. Open Settings → Pages.
3. Select Deploy from a branch, choose main and /(root), then save.
4. Open the published repository site, for example https://username.github.io/Odyssey-/.

The app uses relative URLs for assets and modules. Service-worker scope is derived from the application module URL, so a project page under /Odyssey-/ is supported. Hash routes do not require server rewrite rules.

## Install on Android

Visit the HTTPS Pages site in a Chromium-based browser, allow the first load to finish, then use the browser menu's Install app or Add to Home screen action. The service worker caches the application shell. IndexedDB records remain available offline on the same browser/device.

## Database schema

Database version is 2. The upgrade from Phase 1 version 1 is additive: it keeps all six original stores and all existing key paths and adds indexes only. It never clears or recreates the database.

| Store | Key path | Role |
| --- | --- | --- |
| mediaItems | id | Shared media metadata and category metadata |
| libraryEntries | id | Personal status, progress, rating, notes and completion history |
| collections | id | Reserved for a later collections phase |
| activityLogs | id | Local archive activity history |
| syncQueue | id | Reserved for a future sync phase |
| settings | key | Local app preferences, including theme |

Phase 2 adds indexes for provider IDs, updated/completed dates and activity entry IDs. The original Phase 1 indexes remain.

A media record contains common fields (title, kind, coverUrl, description, year, genres, creator, external provider identity, categoryMetadata, addedAt, updatedAt). A separate library entry contains user-specific status, category-specific progress, notes, rating, completedAt, completionHistory and statusHistory. This separation keeps catalogue metadata independent from an individual archive entry.

### Progress by category

- Movies: rewatch count.
- TV: current season and episode; optional total seasons and episodes in category metadata.
- Anime: current season/episode; optional total episodes and season note.
- Books: current page; optional total pages.
- Manga: current chapter and volume; optional total chapters.
- Games: completion percentage and playtime; optional platform and developer.

Numbers are validated before writing. Page, episode, chapter, season and rewatch counts cannot be negative; current progress cannot exceed a known total; completion percentage is limited to 0–100.

## Theme preferences

Settings offers Light Mode, Dark Mode and System Default. The selected value is stored in the existing settings object store under key theme. A small localStorage mirror is read before the stylesheets to avoid a flash while IndexedDB opens; IndexedDB remains the durable source of truth. System Default follows prefers-color-scheme changes.

## Current implementation

### Phase 1 — Foundation
- Editorial mobile-first application shell and five primary destinations.
- Hash-based routing, IndexedDB v1, PWA manifest and application-shell cache.

### Phase 2 — Library Engine
- Universal media model and a separate user library-entry model.
- Create, read, update and delete records entirely in IndexedDB.
- Five statuses, completion history, rating, notes and category-specific progress.
- Library search, category/status filters and sorting.
- Duplicate review dialog, detail view, status changes and delete confirmation.
- Live Home archive counts and lists driven by stored records.
- Light, Dark and System Default themes.

Search and filtering operate on records stored on the current device. No external catalogue API, authentication or cloud sync is included.

## Development roadmap

- Phase 3 — Catalogue discovery: external metadata search and matching.
- Phase 4 — Collections and notes: custom collections, descriptions and covers.
- Phase 5 — Insights: statistics and activity views derived from the archive.
- Phase 6 — Sync and resilience: optional account layer, cloud sync, conflict handling and backup/restore.

## Data and privacy

Your media metadata, library entries, notes, ratings, progress and theme preference are stored locally in this browser's IndexedDB. Clearing site data in the browser can remove this archive. Phase 2 does not transmit personal archive data to a server.

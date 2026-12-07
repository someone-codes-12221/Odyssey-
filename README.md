# ODYSSEY

**Every experience leaves a trace.**

ODYSSEY is a mobile-first personal media archive for movies, TV shows, anime, books, manga and video games. It is a static, GitHub Pages-friendly web app with local-first storage.

## Technology

- HTML5, CSS custom properties and responsive CSS
- Vanilla JavaScript ES modules
- IndexedDB for durable local records, preferences and catalogue cache
- Service Worker and Web App Manifest for PWA installation/offline shell
- Hash routing for GitHub Pages repository subpaths
- No framework, package manager or build step

## Project structure

    ODYSSEY/
    ├── index.html
    ├── manifest.webmanifest
    ├── service-worker.js
    ├── supabase/
    │   ├── config.toml
    │   └── functions/ (tmdb-proxy, rawg-proxy)
    ├── src/
    │   ├── app.js, router.js
    │   ├── core/ (database, storage, events, theme)
    │   ├── components/ (library forms/cards/details and catalogue search/detail)
    │   ├── modules/library/ (existing Phase 2 library engine)
    │   ├── modules/discovery/ (search controller and local search history)
    │   ├── services/catalog/ (provider adapters, normalisers, cache and configuration)
    │   ├── pages/ (home, library, add/discovery, catalogue detail, settings, etc.)
    │   └── utils/
    └── styles/ (base design, Phase 2, Phase 3 catalogue and Phase 4 journal styles)

## Run locally

Use a local HTTP server from the repository folder:

    python -m http.server 8000

Open http://localhost:8000/. No dependency installation or build process is required. External provider requests require internet access.

## GitHub Pages deployment

1. Push to the repository's default branch.
2. Open Settings → Pages.
3. Select Deploy from a branch, choose main and /(root), then save.
4. Open the published repository site, for example https://username.github.io/Odyssey-/.

The app uses relative URLs for assets and modules. Service-worker scope is derived from the application module URL, so a project page under /Odyssey-/ is supported. Hash routes do not require server rewrite rules.

## Install on Android

Visit the HTTPS Pages site in a Chromium-based browser, allow the first load to finish, then use the browser menu's Install app or Add to Home screen action. The service worker caches the application shell. Personal library records remain available offline on the same browser/device.

## Database schema

Database version is 4. Upgrades are additive: Phase 3 added `catalogCache`; Phase 4 extends existing `libraryEntries` with optional `journal` and `isFavorite` properties and adds a `by-favorite` index. Experience sessions and progress/journal events reuse `activityLogs`. The migration does not clear or recreate any store and preserves existing records, notes, ratings, provider metadata, progress, status history, completion history, settings and activity logs.

| Store | Key path | Role |
| --- | --- | --- |
| mediaItems | id | Shared media metadata and provider identity |
| libraryEntries | id | Personal status, progress, rating, notes and completion history |
| collections | id | Reserved for a later collections phase |
| activityLogs | id | Local archive activity history, progress events and experience sessions |
| syncQueue | id | Reserved for a future sync phase |
| settings | key | Local app preferences and search history |
| catalogCache | key | Expiring external search and detail responses |

A media record contains common fields (title, kind, coverUrl, description, year, genres, creator, external provider identity, categoryMetadata, addedAt, updatedAt). A separate library entry contains user-specific status, category-specific progress, notes, rating, completedAt, completionHistory, statusHistory, journal fields and `isFavorite`. Experience session log records include their own ID, category, session type, progress before/after/change, optional duration and note, and an explicit timestamp.

Catalogue responses are not saved into the personal library until the user chooses **Add to my library**. The existing library remains the source of truth for saved experiences.

## Phase 1 and Phase 2

- Editorial mobile-first application shell, hash routing, PWA manifest and offline application shell.
- Six media categories and universal media / library-entry model.
- Add, read, update and delete records in IndexedDB.
- Five statuses, completion history, category-specific progress, ratings and notes.
- Library search, filters, sorting, duplicate review and detail pages.
- Dashboard data from the local archive.
- Light, Dark and System Default themes.

## Phase 3 — Search & Discovery

### Providers

- **TMDB** — movie and TV search/detail; posters, backdrops, dates, overview, genres, runtime, TV season and episode counts.
- **AniList** — anime and manga through the public GraphQL API; title variants, description, covers, genres, dates, episodes, chapters, volumes, studio/author information where returned.
- **Google Books** — book search/detail; cover, author, publication date, publisher, page count, description, categories and ISBN identifiers.
- **RAWG** — game search/detail; artwork, release date, genres, developers, publishers, platforms, description and ratings where returned.

Search is debounced (550 ms), uses AbortController cancellation and sequence guards, supports category filtering and load-more, stores the last eight searches locally, and reports partial provider failures instead of hiding them. Successful search results are cached for 24 hours and detail responses for 7 days. Expired cache entries can be used as a labelled stale fallback when a live request fails. Search and details are not claimed to be available offline unless that exact query or detail was cached earlier.

The Add page is the catalogue discovery screen. A manual-entry panel preserves the Phase 2 workflow for titles not found through providers.

### API and key setup

The app is static on GitHub Pages. Do not put TMDB tokens, RAWG keys, Supabase service-role keys or other private credentials in browser JavaScript.

AniList and Google Books use public read endpoints. TMDB and RAWG need credentials and are called through the included Supabase Edge Functions.

1. Create a Supabase project and update `project_id` in `supabase/config.toml`.
2. Copy your Supabase Project URL and public anon key into `window.ODYSSEY_CONFIG` in the root `index.html` script:

       window.ODYSSEY_CONFIG = Object.freeze({
         supabaseUrl: "https://YOUR_PROJECT_REF.supabase.co",
         supabaseAnonKey: "YOUR_PUBLIC_ANON_KEY",
         googleBooksApiKey: "YOUR_RESTRICTED_GOOGLE_BOOKS_API_KEY"
       });

   These are browser-visible public client settings. Never use a service-role or secret key here. Google Books requires an API key for these requests; restrict it to the Books API and your GitHub Pages HTTP referrer, because this key is public in the browser.
3. Set the following secrets in Supabase Edge Function secrets (Dashboard → Edge Functions → Secrets), or locally in the ignored file `supabase/functions/.env`:

       TMDB_READ_ACCESS_TOKEN=...
       RAWG_API_KEY=...
       ODYSSEY_ALLOWED_ORIGIN=https://YOUR_GITHUB_USERNAME.github.io
       ODYSSEY_PUBLIC_CLIENT_KEY=YOUR_PUBLIC_ANON_KEY

   The origin is the site origin only, without the `/Odyssey-` repository path. Do not commit the real `.env` file.
4. Deploy the functions using the Supabase CLI:

       supabase login
       supabase link --project-ref YOUR_PROJECT_REF
       supabase functions deploy tmdb-proxy
       supabase functions deploy rawg-proxy

   Function configuration sets `verify_jwt = false` because this static no-login version uses a public app key. Each handler also checks the exact configured Origin and app key. This is a lightweight public-app gate, not account authentication; the public key can be seen by visitors. Monitor usage and provider quotas, and add stronger rate limiting before broader public release.

No real provider credentials or Supabase project values are committed in this repository. When a required setting is blank, the UI displays an actionable configuration error for the relevant provider rather than silently failing.

### Provider notes and attribution

- TMDB requires this notice in an About/Credits area: “This product uses the TMDB API but is not endorsed or certified by TMDB.” The notice and official logo-guidance link are in Settings → Catalogue Credits. Use only an approved TMDB logo if you decide to display one.
- AniList documents a normal request limit of 90 requests/minute and currently warns of a temporary 30 requests/minute degraded-state limit. ODYSSEY debounces and caches requests; still avoid rapid repeated searches.
- Google Books API public volume data is used without putting a private API key in the client.
- RAWG’s free API terms require attribution with an active link on every page where RAWG data or artwork is used, limit free use to personal/non-commercial projects, and require an API key. ODYSSEY places a RAWG source link on catalogue results, catalogue details, archive cards and saved-entry details. The RAWG terms also specify eligibility requirements; an adult with legal capacity should review the terms and handle any account/key setup. Confirm current terms and plan limits before deployment or public/commercial use.

## Theme preferences

Settings offers Light Mode, Dark Mode and System Default. The selected value remains in the existing settings store. System Default follows the device appearance.

## Data and privacy

Your personal media records, library entries, notes, ratings, progress, history and theme preference remain in this browser's IndexedDB. Catalogue responses and search history are cached locally. Catalogue searches send the search text to the selected external provider (or the Supabase proxy); they do not send your personal library, notes, ratings or progress. Clearing site data in the browser can remove this local archive.

## Phase 4 — The Experience Journal\n\n- Optional category-aware journal prompts, personal review, highlights, favourite creator and private notes on each library entry.\n- Persistent favourites, favourite-only library filtering and favourite-first sorting.\n- Quick category-specific progress updates with known-total validation and explicit completion confirmation.\n- Manually logged experience sessions with optional duration, note and user-selected date/time.\n- A per-entry timeline built from actual stored creation, status, completion, progress, journal, favourite and session events.\n- No generated history, auto-completion from guessed totals, cloud sync or additional navigation tab.\n\n


## Phase 5 — Collections & Curated Shelves

- Personal collections with a title, description, optional image URL, and six visual cover themes.
- Searchable collection dashboard with recently updated, recently created, and alphabetical sorting.
- Collection detail views with ordered media entries, edit/delete actions, and touch-friendly up/down reordering.
- Add existing library entries from their detail page, from the library, or from a collection's media picker. One entry can belong to multiple collections without creating duplicate media records.
- Removing a collection or a membership never deletes the underlying library entry, journal, rating, progress, favourite, or activity history.
- Deleting a library entry removes its membership IDs from collections in the same local database transaction.
- Phase 5 reuses the existing IndexedDB `collections` object store. Database version remains 4; no migration, store recreation, cloud accounts, or sync are introduced.
- The app shell cache is version 9 and includes the new collection modules, components, page route, and stylesheet.

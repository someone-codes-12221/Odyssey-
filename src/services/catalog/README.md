# ODYSSEY catalogue configuration

The browser app uses the AniList GraphQL endpoint and Google Books public volumes API directly. TMDB and RAWG are called through Supabase Edge Functions so their provider keys remain on the server.

## Browser-safe Supabase settings

Add the Supabase project URL and public anon/publishable key to `window.ODYSSEY_CONFIG` in the root `index.html` script. These are public client settings, not provider secrets. Never place a Supabase service-role/secret key or a TMDB/RAWG key in the browser.

## Server-side secrets

Set these as Supabase Edge Function secrets:

- `TMDB_READ_ACCESS_TOKEN`
- `RAWG_API_KEY`
- `ODYSSEY_ALLOWED_ORIGIN` (the exact HTTPS origin, without the repository path, for example `https://your-user.github.io`)
- `ODYSSEY_PUBLIC_CLIENT_KEY` (the same public anon/publishable key used by the browser)

Deploy `tmdb-proxy` and `rawg-proxy` from the Supabase project. The `verify_jwt = false` setting is used because this personal static app does not have user login; each handler checks the configured allowed origin and app key. This is a lightweight public-app gate, not user authentication or a substitute for provider quotas. Enable provider usage alerts and monitor request limits.

RAWG's free API terms are for personal/non-commercial use and require a clickable RAWG source link on every page where its data or artwork appears. Confirm the current RAWG plan/terms before publishing or using this app commercially. TMDB's approved-logo and notice requirements are listed in Settings → Catalogue Credits; add an approved TMDB logo asset from the official attribution page before broad public release.

AniList currently documents a reduced limit of 30 requests/minute while its API is in a degraded state. ODYSSEY debounces requests and caches successful responses to reduce requests.

No credentials are included in this repository.

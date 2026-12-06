const corsHeaders = (origin: string) => ({
  "Access-Control-Allow-Origin": origin,
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin"
});

function json(body: unknown, status: number, origin: string) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(origin), "Content-Type": "application/json; charset=utf-8" }
  });
}

Deno.serve(async (request: Request) => {
  const configuredOrigin = Deno.env.get("ODYSSEY_ALLOWED_ORIGIN") || "";
  const origin = request.headers.get("origin") || "";
  if (!configuredOrigin || origin !== configuredOrigin) {
    return new Response("Origin not allowed.", { status: 403 });
  }
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders(origin) });
  if (request.method !== "POST") return json({ error: "Use POST." }, 405, origin);

  const publicKey = Deno.env.get("ODYSSEY_PUBLIC_CLIENT_KEY") || "";
  if (!publicKey || request.headers.get("apikey") !== publicKey) {
    return json({ error: "Catalogue proxy is not configured for this app." }, 401, origin);
  }

  const apiKey = Deno.env.get("RAWG_API_KEY") || "";
  if (!apiKey) return json({ error: "RAWG proxy is missing its server-side RAWG_API_KEY secret." }, 503, origin);

  try {
    const body = await request.json();
    const url = new URL("https://api.rawg.io/api/games");
    url.searchParams.set("key", apiKey);

    if (body.action === "search") {
      const query = String(body.query || "").trim().slice(0, 120);
      const page = Math.max(1, Math.min(500, Number(body.page) || 1));
      if (query.length < 2) return json({ error: "Enter at least two characters." }, 400, origin);
      url.searchParams.set("search", query);
      url.searchParams.set("search_precise", "true");
      url.searchParams.set("page", String(page));
      url.searchParams.set("page_size", "20");
    } else if (body.action === "detail") {
      const id = String(body.id || "");
      if (!/^\d{1,12}$/.test(id)) return json({ error: "Invalid RAWG entry ID." }, 400, origin);
      url.pathname += "/" + id;
    } else {
      return json({ error: "Unsupported RAWG action." }, 400, origin);
    }

    const upstream = await fetch(url, { signal: request.signal, headers: { "Accept": "application/json" } });
    const payload = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      return json({ error: payload.detail || payload.error || "RAWG returned an error.", upstreamStatus: upstream.status }, upstream.status, origin);
    }
    return json(payload, 200, origin);
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "RAWG proxy failed." }, 500, origin);
  }
});

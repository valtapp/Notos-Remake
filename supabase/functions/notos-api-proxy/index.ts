// Proxy CORS vers l'API NotosApp, utilisé par le build GitHub Pages.
// Déployé sur le projet Supabase fjhkgsmxvecnxoocdnbk (fonction notos-api-proxy, verify_jwt: false).
const UPSTREAM = "https://api.cremenormand.fr:3001";
const ALLOWED = new Set([
  "https://valtapp.github.io",
  "http://localhost:3001",
  "http://localhost:5173",
]);

function cors(origin: string | null) {
  const allow = origin && ALLOWED.has(origin) ? origin : "https://valtapp.github.io";
  return {
    "Access-Control-Allow-Origin": allow,
    "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Authorization, Content-Type, Accept",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin",
  };
}

Deno.serve(async (req) => {
  const origin = req.headers.get("origin");
  const c = cors(origin);
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: c });
  const url = new URL(req.url);
  const marker = "/notos-api-proxy";
  const i = url.pathname.indexOf(marker);
  const path = i >= 0 ? url.pathname.slice(i + marker.length) : "";
  const target = UPSTREAM + (path || "/") + url.search;
  const headers = new Headers();
  const auth = req.headers.get("authorization");
  if (auth) headers.set("Authorization", auth);
  const ct = req.headers.get("content-type");
  if (ct) headers.set("Content-Type", ct);
  headers.set("Accept", req.headers.get("accept") || "application/json");
  const init: RequestInit = { method: req.method, headers };
  if (req.method !== "GET" && req.method !== "HEAD") init.body = await req.arrayBuffer();
  try {
    const up = await fetch(target, init);
    const h = new Headers(c);
    const rct = up.headers.get("content-type");
    if (rct) h.set("Content-Type", rct);
    const cd = up.headers.get("content-disposition");
    if (cd) h.set("Content-Disposition", cd);
    return new Response(up.body, { status: up.status, headers: h });
  } catch (e) {
    return new Response(JSON.stringify({ error: "Proxy error", detail: String(e) }), {
      status: 502,
      headers: { ...c, "Content-Type": "application/json" },
    });
  }
});

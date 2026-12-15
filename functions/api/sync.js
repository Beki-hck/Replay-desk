// Nocta sync: keeps one person's setup (drawings, indicators, favourites, settings) the same on every device.
// Storage: Cloudflare D1, bound to this Pages project as NOCTA_DB. The sync code is never stored, only its SHA-256.
// Each item is {k, v, t}: k = which part of the setup, v = its JSON text, t = when the device changed it.
// The newest t wins. s = server time of the write, used by devices to fetch only what changed since they last looked.
// Open to any page (the D: drive copy runs from file://); the sync code is what protects the data.
const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type, x-sync-code", "access-control-allow-methods": "GET, POST, OPTIONS", "access-control-max-age": "86400" };
const H = { "content-type": "application/json", "cache-control": "no-store", ...CORS };
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: H });
const MAX_ITEMS = 200, MAX_V = 1_500_000;
let ready = false;

async function ensure(db) {
  if (ready) return;
  await db.prepare("CREATE TABLE IF NOT EXISTS sync (id TEXT NOT NULL, k TEXT NOT NULL, v TEXT NOT NULL, t INTEGER NOT NULL, s INTEGER NOT NULL, PRIMARY KEY (id, k))").run();
  await db.prepare("CREATE INDEX IF NOT EXISTS sync_s ON sync (id, s)").run();
  ready = true;
}
async function idOf(code) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("nocta-sync:" + code));
  return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, "0")).join("");
}

export async function onRequest({ request, env }) {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  const db = env.NOCTA_DB;
  if (!db) return json({ error: "Sync storage is not connected yet." }, 503);
  const code = (request.headers.get("x-sync-code") || "").trim();
  if (code.length < 12 || code.length > 200) return json({ error: "Sync code must be at least 12 characters." }, 400);
  const id = await idOf(code);
  await ensure(db);

  if (request.method === "GET") {
    const since = Math.max(0, +new URL(request.url).searchParams.get("since") || 0);
    const { results } = await db.prepare("SELECT k, v, t, s FROM sync WHERE id = ? AND s > ? ORDER BY s").bind(id, since).all();
    return json({ rows: results || [] });
  }
  if (request.method === "POST") {
    let body;
    try { body = await request.json(); } catch (e) { return json({ error: "Bad request." }, 400); }
    const items = Array.isArray(body && body.items) ? body.items : null;
    if (!items || items.length > MAX_ITEMS) return json({ error: "Bad request." }, 400);
    const now = Date.now(), ok = [];
    const st = db.prepare("INSERT INTO sync (id, k, v, t, s) VALUES (?, ?, ?, ?, ?) ON CONFLICT (id, k) DO UPDATE SET v = excluded.v, t = excluded.t, s = excluded.s WHERE excluded.t > sync.t");
    const batch = [];
    for (const it of items) {
      if (!it || typeof it.k !== "string" || it.k.length > 200 || typeof it.v !== "string" || it.v.length > MAX_V || !Number.isFinite(it.t)) continue;
      batch.push(st.bind(id, it.k, it.v, Math.round(it.t), now)); ok.push(it.k);
    }
    if (batch.length) await db.batch(batch);
    return json({ saved: ok.length, s: now });
  }
  return json({ error: "Method not allowed." }, 405);
}

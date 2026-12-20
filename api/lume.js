const APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbwq03rm3d2B3LyQdZ0jb8TgkDfIsFSbJ-100UY8ijNlK2DJNI1uzWgcdvfoGwHtyuHnFQ/exec";
const ALLOWED_ACTIONS = new Set(["register","login","requestReset","resetPassword","referralStatus","createReferral","clientRegister","clientLogin","clientQuote"]);
const UPSTREAM_TIMEOUT_MS = 25000;
const MAX_BODY_BYTES = 10 * 1024;

export default async function handler(req, res) {
  if (req.method === "OPTIONS") {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    return res.status(204).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, error: "Method not allowed." });
  }

  try {
    let payload = req.body;
    if (typeof payload === "string") {
      if (new TextEncoder().encode(payload).byteLength > MAX_BODY_BYTES) return res.status(413).json({ ok: false, error: "Request is too large." });
      try { payload = JSON.parse(payload); } catch (_) { return res.status(400).json({ ok: false, error: "Invalid request body." }); }
    }
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) return res.status(400).json({ ok: false, error: "Invalid request body." });
    if (new TextEncoder().encode(JSON.stringify(payload)).byteLength > MAX_BODY_BYTES) return res.status(413).json({ ok: false, error: "Request is too large." });
    if (!ALLOWED_ACTIONS.has(String(payload.action || ""))) return res.status(400).json({ ok: false, error: "Unknown action." });
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);
    let upstream, body;
    try {
      upstream = await fetch(APPS_SCRIPT_URL,{method:"POST",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify(payload),signal:controller.signal});
      body = await upstream.text();
    } finally { clearTimeout(timeout); }
    let json;
    try { json = JSON.parse(body); } catch (_) { return res.status(502).json({ ok: false, error: "Unexpected response from the service. Please try again." }); }
    res.status(upstream.status);
    res.setHeader("Content-Type","application/json; charset=utf-8");
    res.setHeader("Cache-Control","no-store");
    return res.json(json);
  } catch (error) {
    if (error && error.name === "AbortError") return res.status(504).json({ ok:false,error:"The service is taking too long. Please try again." });
    return res.status(502).json({ ok:false,error:"The LUME backend could not be reached." });
  }
}

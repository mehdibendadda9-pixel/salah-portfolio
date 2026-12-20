const APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbwq03rm3d2B3LyQdZ0jb8TgkDfIsFSbJ-100UY8ijNlK2DJNI1uzWgcdvfoGwHtyuHnFQ/exec";
const ALLOWED_ACTIONS = new Set(["register","login","requestReset","resetPassword","referralStatus","createReferral","clientRegister","clientLogin","clientQuote"]);
const UPSTREAM_TIMEOUT_MS = 25000;
const MAX_REDIRECTS = 4;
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
    const startedAt = Date.now();
    console.log("[LUME] request", String(payload.action || ""), "started");
    const timeout = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);
    let upstream;
    try {
      const bodyText = JSON.stringify(payload);
      let url = APPS_SCRIPT_URL;

      // Apps Script web apps can return a redirect before the actual execution
      // endpoint. Follow it explicitly so the POST body is preserved instead of
      // relying on fetch's automatic 301/302 method handling.
      for (let i = 0; i <= MAX_REDIRECTS; i += 1) {
        upstream = await fetch(url, {
          method: "POST",
          headers: {
            "Content-Type": "text/plain;charset=utf-8",
            "Accept": "application/json"
          },
          body: bodyText,
          redirect: "manual",
          signal: controller.signal
        });

        console.log("[LUME] upstream response", upstream.status, "after", Date.now() - startedAt, "ms");
        if (![301, 302, 303, 307, 308].includes(upstream.status)) break;

        const location = upstream.headers.get("location");
        if (!location || i === MAX_REDIRECTS) {
          return res.status(502).json({
            ok: false,
            error: "The service returned an invalid redirect."
          });
        }

        url = new URL(location, url).toString();

        // Apps Script normally returns 302 after executing doPost, with the
        // actual response available at the redirect target via GET. Only
        // preserve POST for redirects that explicitly require it (307/308).
        if ([301, 302, 303].includes(upstream.status)) {
          upstream = await fetch(url, {
            method: "GET",
            headers: { "Accept": "application/json" },
            redirect: "manual",
            signal: controller.signal
          });
          console.log("[LUME] redirect GET response", upstream.status, "after", Date.now() - startedAt, "ms");
          break;
        }
      }

      const body = await upstream.text();
      console.log("[LUME] upstream body received after", Date.now() - startedAt, "ms", "bytes", body.length);
      let json;
      try {
        json = JSON.parse(body);
      } catch (_) {
        return res.status(502).json({
          ok: false,
          error: "Unexpected response from the service. Please try again."
        });
      }

      res.status(upstream.status);
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.setHeader("Cache-Control", "no-store");
      return res.json(json);
    } finally {
      clearTimeout(timeout);
    }
  } catch (error) {
    console.error("[LUME] proxy error", error && error.name, error && error.message);
    if (error && error.name === "AbortError") return res.status(504).json({ ok:false,error:"The service is taking too long. Please try again." });
    return res.status(502).json({ ok:false,error:"The LUME backend could not be reached." });
  }
}

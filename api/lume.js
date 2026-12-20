const APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbwq03rm3d2B3LyQdZ0jb8TgkDfIsFSbJ-100UY8ijNlK2DJNI1uzWgcdvfoGwHtyuHnFQ/exec";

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
      try { payload = JSON.parse(payload); }
      catch (_) { return res.status(400).json({ ok: false, error: "Invalid request body." }); }
    }
    if (!payload || typeof payload !== "object") {
      return res.status(400).json({ ok: false, error: "Invalid request body." });
    }

    const upstream = await fetch(APPS_SCRIPT_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload)
    });
    const body = await upstream.text();
    res.status(upstream.status);
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");
    return res.send(body);
  } catch (error) {
    console.error("LUME proxy error:", error);
    return res.status(502).json({ ok: false, error: "The LUME backend could not be reached." });
  }
}

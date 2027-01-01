// vibethinking-forms: receives the site's Support and For-sale forms and
// emails them to the owner through Cloudflare Email Routing.
//
// The owner's address is NEVER in this code or the repo. It lives only in
// Cloudflare, as the Worker secret TO_ADDRESS (and must be a verified
// destination address in Email Routing).
import { EmailMessage } from "cloudflare:email";

const FROM = "forms@vibethinking.me"; // any address on the domain; no inbox needed
const ALLOWED_ORIGINS = [/^https:\/\/(www\.)?vibethinking\.me$/, /^https:\/\/([a-z0-9-]+\.)?vibethinking\.pages\.dev$/, /^http:\/\/localhost(:\d+)?$/];
const EMAIL_RE = /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[^\s@<>"',;]{2,}$/;
const LIMITS = { email: 200, name: 120, quote: 40, subject: 150, message: 4000 };

function cors(origin) {
  const ok = origin && ALLOWED_ORIGINS.some((re) => re.test(origin));
  return ok ? { "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type", Vary: "Origin" } : {};
}
const json = (obj, status, headers) => new Response(JSON.stringify(obj), { status, headers: { "Content-Type": "application/json", ...headers } });
const clean = (v, max) => String(v ?? "").replace(/\r\n?/g, "\n").trim().slice(0, max);
const oneLine = (v) => v.replace(/[\r\n]+/g, " "); // blocks header injection
const b64 = (s) => { const bytes = new TextEncoder().encode(s); let bin = ""; for (const b of bytes) bin += String.fromCharCode(b); return btoa(bin); };
const wrap76 = (s) => s.replace(/.{1,76}/g, "$&\r\n");

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin") || "";
    const h = cors(origin);

    if (url.pathname === "/api/search") return search(request, env, url, h);
    // "Buy this site" opened: counted only as a request in Cloudflare analytics. No body, no IP, no cookie kept.
    if (url.pathname === "/api/interest") return new Response(null, { status: request.method === "POST" ? 204 : 405, headers: { "cache-control": "no-store" } });
    if (url.pathname !== "/api/contact") return json({ success: false, message: "Not found" }, 404, h);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: h });
    if (request.method !== "POST") return json({ success: false, message: "Method not allowed" }, 405, h);
    if (!h["Access-Control-Allow-Origin"]) return json({ success: false, message: "Forbidden" }, 403, h);
    if (!env.TO_ADDRESS) return json({ success: false, message: "Not configured" }, 500, h);

    let d;
    try { d = await request.json(); } catch { return json({ success: false, message: "Bad request" }, 400, h); }
    if (d.botcheck) return json({ success: true }, 200, h); // honeypot: pretend success

    const kind = d.kind === "offer" ? "offer" : "support";
    const f = Object.fromEntries(Object.entries(LIMITS).map(([k, max]) => [k, clean(d[k], max)]));
    if (!EMAIL_RE.test(f.email)) return json({ success: false, message: "Invalid email" }, 400, h);
    if (kind === "offer" && !f.quote) return json({ success: false, message: "Offer required" }, 400, h);
    if (kind === "support" && (!f.subject || !f.message)) return json({ success: false, message: "Subject and message required" }, 400, h);

    const subject = kind === "offer"
      ? `[vibethinking.me] Purchase offer: $${oneLine(f.quote).replace(/^\$/, "")}`
      : `[VibeThinking support] ${oneLine(f.subject)}`;
    const body = kind === "offer"
      ? `New purchase offer for vibethinking.me\n\nOffer (USD): ${f.quote}\nName: ${f.name || "(not given)"}\nEmail: ${f.email}\n\nComment:\n${f.message || "(none)"}\n`
      : `New support message\n\nFrom: ${f.email}\nSubject: ${f.subject}\n\n${f.message}\n`;
    const footer = `\n--\nSent from ${oneLine(clean(d.page, 300)) || "vibethinking.me"}\nReply to this email to answer the sender directly.\n`;

    const raw = [
      `From: "VibeThinking" <${FROM}>`,
      `To: <${env.TO_ADDRESS}>`,
      `Reply-To: <${oneLine(f.email)}>`,
      `Subject: =?UTF-8?B?${b64(subject)}?=`,
      `Date: ${new Date().toUTCString()}`,
      `Message-ID: <${crypto.randomUUID()}@vibethinking.me>`,
      "MIME-Version: 1.0",
      "Content-Type: text/plain; charset=UTF-8",
      "Content-Transfer-Encoding: base64",
      "",
      wrap76(b64(body + footer)),
    ].join("\r\n");

    try {
      await env.MAILER.send(new EmailMessage(FROM, env.TO_ADDRESS, raw));
      return json({ success: true }, 200, h);
    } catch (e) {
      console.error("send failed", e && e.message);
      return json({ success: false, message: "Send failed" }, 502, h);
    }
  },
};

// ── Site search (Cloudflare AI Search) ──
// GET /api/search?q=...  →  { answer, sources: [{ url, score }] }
// Answers are cached for a day per question, so repeat questions don't use
// the monthly free allowance. Nothing about the visitor is stored or logged.
const SYSTEM = `You answer questions for VibeThinking (vibethinking.me), a plain-English guide to AI models.
Use ONLY the fact sheet and the website content provided. The fact sheet lists EVERY model family on the site: for questions that compare models (cheapest, biggest, longest context, most open, best for a laptop), look across all of them, not just one family.
Answer in 2 to 4 short, plain-English sentences, naming specific models and prices where relevant. Explain any jargon in a few words. Call each model by the kind the fact sheet gives it (frontier, proprietary, open-weight or open-source); never call an open-weight model open-source. VibeThinking does not rank models by intelligence. For "smartest", "most capable" or "best overall" questions, say the top tiers of the four frontier families are the most capable general-purpose models (name them from the fact sheet, e.g. the versions described for the hardest reasoning), that the strongest open models are far larger ones such as DeepSeek V4-Pro, Kimi K3 and GLM-5.4, and that the best choice depends on the task. Never pick a model as smartest because of its context window or size alone. For "best model for..." questions, and for beginners, start from the fact sheet's RECOMMENDED MODELS BY USE CASE (beginners usually want an everyday chat app such as ChatGPT, Claude or Gemini, not a model to download).
If neither covers the question, say "VibeThinking doesn't cover that yet." Do not give investment, legal or medical advice.`;

// The fact sheet is built with the site (dist/search-facts.txt); keep a copy for 10 minutes.
let FACTS = { text: "", at: 0 };
async function facts() {
  if (FACTS.text && Date.now() - FACTS.at < 600000) return FACTS.text;
  try {
    const r = await fetch("https://vibethinking.me/search-facts.txt?v=2", { cf: { cacheTtl: 300, cacheEverything: true } });
    if (r.ok) FACTS = { text: (await r.text()).slice(0, 20000), at: Date.now() };
  } catch {}
  return FACTS.text;
}

async function search(request, env, url, h) {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: h });
  if (request.method !== "GET") return json({ answer: null, message: "Method not allowed" }, 405, h);
  const q = clean(url.searchParams.get("q"), 120).replace(/\s+/g, " ");
  if (q.length < 2) return json({ answer: null, sources: [] }, 400, h);
  if (!env.AI_SEARCH) return json({ answer: null, message: "Search not configured" }, 503, h);

  const cache = caches.default;
  const key = new Request(`https://vibethinking.me/api/search-cache?v=5&q=${encodeURIComponent(q.toLowerCase())}`);
  const hit = await cache.match(key);
  if (hit) return new Response(hit.body, { status: 200, headers: { "Content-Type": "application/json", "X-Cache": "HIT", ...h } });

  try {
    const r = await env.AI_SEARCH.get("site").chatCompletions({
      messages: [{ role: "system", content: SYSTEM + "\n\nFACT SHEET:\n" + (await facts()) }, { role: "user", content: q }],
      ai_search_options: { retrieval: { max_num_results: 4 }, query_rewrite: { enabled: false } },
    });
    const seen = new Set();
    const sources = (r.chunks || [])
      .map((c) => ({ url: String((c.item && c.item.key) || ""), score: Math.round((c.score || 0) * 100) / 100 }))
      .filter((s) => /^https?:\/\/(www\.)?vibethinking\.me\//.test(s.url) && !seen.has(s.url) && seen.add(s.url))
      .slice(0, 4);
    const body = JSON.stringify({ answer: (r.choices && r.choices[0] && r.choices[0].message && r.choices[0].message.content) || null, sources });
    await cache.put(key, new Response(body, { headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=86400" } }));
    return new Response(body, { status: 200, headers: { "Content-Type": "application/json", "X-Cache": "MISS", ...h } });
  } catch (e) {
    console.error("search failed:", e && (e.message || String(e)));
    // Free allowance used up, or the index is still building: the page falls back to instant results.
    return json({ answer: null, sources: [], message: "AI answer unavailable right now" }, 503, h);
  }
}

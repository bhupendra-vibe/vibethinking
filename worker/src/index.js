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
  return ok ? { "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type", Vary: "Origin" } : {};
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
      : `[Vibe Thinking support] ${oneLine(f.subject)}`;
    const body = kind === "offer"
      ? `New purchase offer for vibethinking.me\n\nOffer (USD): ${f.quote}\nName: ${f.name || "(not given)"}\nEmail: ${f.email}\n\nComment:\n${f.message || "(none)"}\n`
      : `New support message\n\nFrom: ${f.email}\nSubject: ${f.subject}\n\n${f.message}\n`;
    const footer = `\n--\nSent from ${oneLine(clean(d.page, 300)) || "vibethinking.me"}\nReply to this email to answer the sender directly.\n`;

    const raw = [
      `From: "Vibe Thinking" <${FROM}>`,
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

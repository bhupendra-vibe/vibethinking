// VibeThinking static site builder. No dependencies.
// Usage: node build.js   → writes the site into ./dist
const fs = require("fs");
const path = require("path");
const MODELS = require("./data/models.js");
const COMPANIES = require("./data/companies.js");
const GLOSSARY = require("./data/glossary.js");
const USECASES = require("./data/usecases.js");

// ── Data checks: stop with a clear message instead of publishing a broken page.
// (If a build fails on Cloudflare, the previous version stays live.)
const VALID_TYPES = ["frontier", "proprietary", "open-weight", "open-source"];
// What a model DOES. The four types above say how OPEN it is; the two are
// independent (a speech model can be open-weight too). To cover a new kind,
// add it here, then add models with kind: "<id>". "needs" lists the fields
// that kind must have (on top of the common ones). Leaving kind out = "llm".
const KINDS = {
  "llm": { label: "Language model (LLM)", plural: "Language models", term: "llm", needs: ["context"] },
  "voice": { label: "Voice model (speech in, speech out)", plural: "Voice models", needs: [] },
  "speech-to-text": { label: "Speech-to-text", plural: "Speech-to-text", needs: [] },
  "text-to-speech": { label: "Text-to-speech", plural: "Text-to-speech", needs: [] },
  "image": { label: "Image generation", plural: "Image models", needs: [] },
  "video": { label: "Video generation", plural: "Video models", needs: [] },
};
const REQUIRED = ["slug", "name", "company", "type", "license", "summary", "sourceUrl", "verified"];
const problems = [];
const seen = new Set();
MODELS.forEach((m, i) => {
  const who = m.name || m.slug || `entry #${i + 1}`;
  if (!m.kind) m.kind = "llm";
  if (!KINDS[m.kind]) problems.push(`${who}: kind "${m.kind}" must be one of ${Object.keys(KINDS).join(", ")} (or add it to KINDS in build.js)`);
  for (const f of [...REQUIRED, ...((KINDS[m.kind] || {}).needs || [])]) if (!m[f]) problems.push(`${who}: missing "${f}"`);
  if (m.type && !VALID_TYPES.includes(m.type)) problems.push(`${who}: type "${m.type}" must be one of ${VALID_TYPES.join(", ")}`);
  if (m.company && !COMPANIES[m.company]) problems.push(`${who}: unknown company "${m.company}". Add it to data/companies.js (valid: ${Object.keys(COMPANIES).join(", ")})`);
  if (m.slug && !/^[a-z0-9-]+$/.test(m.slug)) problems.push(`${who}: slug "${m.slug}" may only use lowercase letters, numbers and dashes`);
  if (m.slug && seen.has(m.slug)) problems.push(`${who}: slug "${m.slug}" is used twice`);
  seen.add(m.slug);
  for (const f of ["released", "verified"]) if (m[f] && !/^\d{4}-\d{2}(-\d{2})?$/.test(m[f])) problems.push(`${who}: ${f} "${m[f]}" should look like 2026-12 or 2026-12-20`);
});
for (const [id, c] of Object.entries(COMPANIES)) for (const f of ["name", "country", "code", "url", "about"]) if (!c[f]) problems.push(`Company ${id}: missing "${f}"`);
if (problems.length) {
  console.error("\nThe site was NOT built. Please fix these in the data files:\n\n- " + problems.join("\n- ") + "\n");
  process.exit(1);
}

// Attach company name, country and website to every model.
for (const m of MODELS) {
  const co = COMPANIES[m.company];
  Object.assign(m, { developer: co.name, country: co.country, countryCode: co.code, companyUrl: co.url });
}

const LOGO_SVG = (size = 64) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="vtg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7c9cff"/><stop offset="1" stop-color="#b48cff"/></linearGradient></defs><rect width="64" height="64" rx="15" fill="url(#vtg)"/><path d="M15 24 L32 54 L49 24" fill="none" stroke="#0b0d12" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><circle cx="24" cy="12" r="4.2" fill="#fff"/><circle cx="40" cy="12" r="4.2" fill="#fff"/><path d="M32 19 V36" stroke="#fff" stroke-width="5.5" stroke-linecap="round"/></svg>`;
const DISCLAIMER = "For information only. VibeThinking is an independent guide, not professional, legal, financial or investment advice. AI models change fast: specs, prices and licences can change without notice. Always check the developer's official page and licence, and do your own research before you use, buy or build on any model.";

const SITE = {
  name: "VibeThinking",
  url: "https://vibethinking.me",
  tagline: "The plain-English guide to AI models",
  description:
    "Compare frontier, proprietary, open-weight and open-source AI models in plain English: who makes them, where, specs, licences, context windows, prices and which one to use.",
  // The latest "verified" date across all models: changes on its own when any model is re-checked.
  updated: MODELS.map((m) => m.verified || "").sort().pop() || "2026-12-20",
  // Forms post to /api/contact, handled by the Cloudflare Worker in worker/.
  // Never put an email address in this repo.
};

// Shared form markup. kind = "support" | "offer"
function contactForm(kind) {
  const offer = kind === "offer";
  return `<form class="vt-form" data-kind="${kind}" novalidate>
  <label><span>Your email <span class="muted small">(so we can reply)</span></span><input type="email" name="email" required autocomplete="email" maxlength="200"></label>
  ${offer
    ? `<label><span>Your name <span class="muted small">(optional)</span></span><input type="text" name="name" autocomplete="name" maxlength="120"></label>
  <label><span>Your offer (USD)</span><input type="text" name="quote" required inputmode="decimal" placeholder="e.g. 10,000" maxlength="40"></label>
  <label><span>Comment</span><textarea name="message" rows="4" maxlength="4000" placeholder="Anything you'd like us to know: timeline, plans for the site, questions…"></textarea></label>`
    : `<label><span>Subject</span><input type="text" name="subject" required maxlength="100"></label>
  <label><span>Message</span><textarea name="message" rows="6" required maxlength="4000"></textarea></label>`}
  <input type="checkbox" name="botcheck" class="hp" tabindex="-1" autocomplete="off" aria-hidden="true">
  <button class="btn primary" type="submit">${offer ? "Send offer" : "Send message"}</button>
  <p class="form-status" role="status" aria-live="polite"></p>
</form>`;
}

const OUT = path.join(__dirname, "dist");
const TYPES = {
  "frontier": {
    label: "Frontier",
    long: "Frontier models",
    slug: "frontier-models",
    term: "frontier",
    blurb: "The flagship closed models from the four labs leading general-purpose AI: Anthropic (Claude), Google (Gemini), OpenAI (GPT) and xAI (Grok). Used through an app or API; the weights stay private.",
    points: ["Top of the leaderboards", "Pay per use, no hardware needed", "Weights, data and recipe are secret"],
  },
  "proprietary": {
    label: "Proprietary",
    long: "Proprietary models",
    slug: "proprietary-models",
    term: "proprietary",
    blurb: "Closed models from companies outside the four frontier labs, such as Amazon, Microsoft and Mistral. Like frontier models, they're used only through an app or API.",
    points: ["Often much cheaper than frontier", "Strong for specific clouds or regions", "Weights stay private"],
  },
  "open-weight": {
    label: "Open-weight",
    long: "Open-weight models",
    slug: "open-weight-models",
    term: "open-weight",
    blurb: "You can download the trained weights and run or fine-tune them yourself, but the training data and full recipe are not published.",
    points: ["Run on your own hardware", "Fine-tune for your use case", "Licence terms vary: always check"],
  },
  "open-source": {
    label: "Open-source",
    long: "Open-source models",
    slug: "open-source-models",
    term: "open-source",
    blurb: "Fully open: weights, training data and training code are all public under an open licence, so anyone can study or rebuild them.",
    points: ["Fully reproducible", "Auditable training data", "Best for research and trust"],
  },
};

// ── helpers ──
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const badge = (t) => `<span class="badge ${t}" data-term="${TYPES[t].term}" tabindex="0">${TYPES[t].label}</span>`;
const countryTag = (m) => `<span class="country" title="${esc(m.country)}">${esc(m.countryCode)}</span>`;
const companyLink = (m) => `<a href="/companies/${m.company}/">${esc(m.developer)}</a>`;

// ── Glossary auto-linking ──
// Wraps the FIRST mention of each glossary term on a page in a link that
// shows a pop-up definition (assets/app.js). Skips text inside links,
// headings, buttons, form fields, scripts, badges and chips.
const TERM_INDEX = GLOSSARY.flatMap((g) => g.match.map((p) => ({ id: g.id, p })))
  .sort((a, b) => b.p.length - a.p.length);
const TERM_RE = new RegExp(
  "(?<![\\w-])(" + TERM_INDEX.map((t) => t.p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") + ")(?![\\w-])", "gi");
const termFor = (text) => {
  const exact = TERM_INDEX.find((t) => t.p === text); // case-sensitive acronyms (MIT, API, MoE)
  if (exact) return exact.id;
  const t = TERM_INDEX.find((t) => t.p.toLowerCase() === text.toLowerCase() && !/[A-Z].*[A-Z]/.test(t.p));
  return t && t.id;
};
const SKIP_TAGS = new Set(["a", "h1", "h2", "h3", "h4", "button", "select", "option", "textarea", "label", "script", "style", "summary", "th", "dt", "title"]);
const VOID_TAGS = new Set(["br", "img", "input", "meta", "link", "hr", "source", "wbr"]);
function linkTerms(html) {
  const used = new Set(), stack = [];
  const out = html.split(/(<[^>]+>)/).map((part) => {
    if (part.startsWith("<")) {
      const m = /^<\s*(\/)?\s*([a-z0-9]+)([^>]*)>/i.exec(part);
      if (!m) return part;
      const name = m[2].toLowerCase();
      if (m[1]) { const i = stack.map((s) => s.name).lastIndexOf(name); if (i > -1) stack.length = i; }
      else if (!VOID_TAGS.has(name) && !/\/>$/.test(part)) {
        const skip = SKIP_TAGS.has(name) || /class="[^"]*\b(badge|chip|country|crumbs|no-terms)\b/.test(m[3]);
        stack.push({ name, skip: skip || (stack.length && stack[stack.length - 1].skip) });
      }
      return part;
    }
    if (stack.length && stack[stack.length - 1].skip) return part;
    return part.replace(TERM_RE, (match) => {
      const id = termFor(match);
      if (!id || used.has(id)) return match;
      used.add(id);
      return `<a class="term" href="/guides/glossary/#${id}" data-term="${id}">${match}</a>`;
    });
  }).join("");
  return { html: out, used };
}
// Spec panel: every label and technical value links to its glossary entry.
const termLink = (id, text) => `<a class="term" href="/guides/glossary/#${id}" data-term="${id}">${text}</a>`;
const termsAll = (html, skip) => html.split(/(<[^>]+>)/).map((part) => part.startsWith("<") ? part
  : part.replace(TERM_RE, (match) => { const id = termFor(match); return id && id !== skip ? termLink(id, match) : match; })).join("");
const SPEC_TERMS = { Kind: "llm", Parameters: "parameters", "Context window": "context-window", "Max output": "tokens", Licence: "licence", "API price": "api" };
const specLabel = (k, m) => {
  const id = k === "Type" ? TYPES[m.type].term : SPEC_TERMS[k];
  return id ? termLink(id, k) : k;
};
const listAnd = (xs) => xs.length <= 1 ? (xs[0] || "") : xs.slice(0, -1).join(", ") + " and " + xs[xs.length - 1];
const fmtDate = (ym) => {
  if (!ym) return "";
  const [y, m, d] = ym.split("-");
  const mon = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][+m - 1];
  return d ? `${+d} ${mon} ${y}` : `${mon} ${y}`;
};
const write = (rel, html) => {
  const f = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, html);
  pages.push(rel);
};
const pages = [];
const byReleased = [...MODELS].sort((a, b) => (b.released || "9999").localeCompare(a.released || "9999"));

// Cache-busting: a short fingerprint of each asset goes in its URL, so when
// the CSS or JS changes, browsers fetch the new file instead of a cached one.
const ASSET_V = Object.fromEntries(["style.css", "app.js", "og.png", "favicon.ico"].map((f) => [f,
  require("crypto").createHash("sha1").update(fs.readFileSync(path.join(__dirname, "assets", f))).digest("hex").slice(0, 10)]));

// Drop-down menus for the top tabs (desktop hover / keyboard focus).
// Built once, lazily, from the data, so new models/companies appear automatically.
let NAV_MENUS = null;
function navMenus() {
  if (NAV_MENUS) return NAV_MENUS;
  const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const ctryCount = {};
  for (const m of MODELS) {
    for (const c of m.country.split(" / ")) ctryCount[c] = (ctryCount[c] || 0) + 1;
  }
  const countries = Object.keys(ctryCount).sort((a, b) => ctryCount[b] - ctryCount[a] || a.localeCompare(b));
  NAV_MENUS = {
    "/models/": [...Object.values(TYPES).map((t) => [`/${t.slug}/`, t.long]), ["/models/", "All models →"]],
    // "Makers" tab: companies and countries together.
    "/companies/": [["/companies/", "By company →"], ["/countries/", "By country →"], ...countries.map((c) => [`/countries/#${slug(c)}`, `${c} (${ctryCount[c]})`])],
    "/guides/": [...GUIDES.map((g) => [`/guides/${g.slug}/`, g.short]), ["/guides/glossary/", "Glossary of AI terms"], ["/guides/", "All guides →"]],
    "/choose/": [
      ...USECASES.slice(0, 6).map((u) => [`/choose/#${u.slug}`, u.title]),
      ["/choose/#decide", "All use cases →"],
      ["/choose/?m=claude,gemini,gpt,grok#compare", "Compare the 4 frontier families"],
      ["/choose/#compare", "Compare side by side →"],
    ],
    "/share/": [["/share/#share", "Share the site"], ["/share/#credit", "Credit us (copy a line)"], ["/share/#fix", "Report a correction"]],
  };
  return NAV_MENUS;
}

// ── Sharing helpers: plain links (no tracking scripts). JS swaps in the
// live address on pages whose URL changes, like a compare view.
function shareRow(url, text, fixed = false) {
  const u = encodeURIComponent(url), t = encodeURIComponent(text);
  const nets = [
    ["linkedin", "LinkedIn", `https://www.linkedin.com/sharing/share-offsite/?url=${u}`],
    ["x", "X", `https://x.com/intent/post?url=${u}&text=${t}`],
    ["whatsapp", "WhatsApp", `https://wa.me/?text=${t}%20${u}`],
    ["reddit", "Reddit", `https://www.reddit.com/submit?url=${u}&title=${t}`],
  ];
  const du = fixed ? ` data-url="${esc(url)}"` : "";
  return `<div class="share no-terms" data-share data-text="${esc(text)}"${du}><span class="share-label">Share</span><button type="button" class="share-btn" data-copy-link${du}>Copy link</button>${nets.map(([k, l, h]) => `<a class="share-btn" data-net="${k}" href="${h}" target="_blank" rel="noopener nofollow">${l}</a>`).join("")}</div>`;
}
function citeBox(text) {
  return `<div class="cite no-terms"><div><b>Using this info? Credit us</b><p class="cite-text">${esc(text)}</p><p class="cite-why">Paste this wherever you use it. <a href="/share/">Why it helps →</a></p></div><button type="button" class="share-btn" data-copy-cite>Copy</button></div>`;
}

function layout({ title, description, pathname, body, jsonld = [], current = "", scripts = "", terms = true }) {
  const canonical = SITE.url + pathname;
  const fullTitle = pathname === "/" ? `${SITE.name}: ${SITE.tagline}` : `${title} | ${SITE.name}`;
  // Tabs: [link, label, other pages that also light this tab up]. The logo is the way home.
  const nav = [["/models/", "Models"], ["/companies/", "Makers", ["/countries/"]], ["/choose/", "Use cases", ["/compare/"]], ["/guides/", "Guides"], ["/share/", "Share & credit"]];
  // Link glossary terms in the page body, and ship the definitions it needs
  // (plus every term a badge on the page can point to).
  const linked = terms ? linkTerms(body) : { html: body, used: new Set() };
  body = linked.html;
  for (const m of body.matchAll(/data-term="([a-z0-9-]+)"/g)) linked.used.add(m[1]);
  if (scripts.includes("window.MODELS")) Object.values(TYPES).forEach((t) => linked.used.add(t.term));
  const defs = Object.fromEntries(GLOSSARY.filter((g) => linked.used.has(g.id)).map((g) => [g.id, { t: g.term, d: g.short }]));
  scripts = `window.TERMS=${JSON.stringify(defs)};` + scripts;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${canonical}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${SITE.name}">
<meta property="og:title" content="${esc(fullTitle)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${SITE.url}/og.png?v=${ASSET_V["og.png"]}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="VibeThinking: every major AI model, explained in plain English">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${SITE.url}/og.png?v=${ASSET_V["og.png"]}">
<meta name="theme-color" content="#ffffff">
<link rel="icon" href="/favicon.ico?v=${ASSET_V["favicon.ico"]}" sizes="48x48">
<link rel="icon" href="/favicon.svg?v=${ASSET_V["favicon.ico"]}" type="image/svg+xml">
<link rel="icon" href="/favicon-32.png?v=${ASSET_V["favicon.ico"]}" type="image/png" sizes="32x32">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="stylesheet" href="/assets/style.css?v=${ASSET_V["style.css"]}">
${jsonld.map((j) => `<script type="application/ld+json">${JSON.stringify(j)}</script>`).join("\n")}
</head>
<body>
<header class="site-header"><div class="wrap">
  <a class="logo" href="/">${LOGO_SVG(30)}<b class="wm">Vibe<span>Thinking</span></b></a>
  <form class="head-search" action="/search/" method="get" role="search"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true" class="hs-ico"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg><input type="search" maxlength="100" name="q" placeholder="Search models, terms…" aria-label="Search VibeThinking"></form>
  <a class="search-link" href="/search/" aria-label="Search the site"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg></a>
  <a class="contact-link" href="/support/"${current === "/support/" ? ' aria-current="page"' : ""} aria-label="Contact"><svg class="ct-ico" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg><span class="ct-text">Contact</span></a>
  <button class="sale-tab" type="button" data-open-offer>Buy this site</button>
  <nav class="nav" id="site-nav" aria-label="Main">${nav.map(([h, l, also = []]) => {
    const link = `<a href="${h}"${current === h || also.includes(current) ? ' aria-current="page"' : ""}>${l}</a>`;
    const items = navMenus()[h];
    return items ? `<div class="nav-item">${link}<div class="nav-menu">${items.map(([u, t]) => `<a href="${u}">${esc(t)}</a>`).join("")}</div></div>` : link;
  }).join("")}</nav>
</div></header>
<dialog id="offer-dialog" aria-labelledby="offer-title">
  <button class="dialog-close" type="button" aria-label="Close" data-close-offer>×</button>
  <p class="eyebrow">Acquisition</p>
  <h2 id="offer-title">vibethinking.me is for sale</h2>
  <p class="muted">The domain and this site (content, model database and build system) are available. Tell us what you'd offer and we'll get back to you.</p>
  ${contactForm("offer")}
</dialog>
<main>
${body}
</main>
<footer class="site-footer"><div class="wrap">
  <div class="cols">
    <div><a class="logo" href="/">${LOGO_SVG(30)}<b class="wm">Vibe<span>Thinking</span></b></a><p>${SITE.tagline}. Independent, no hype, updated as models ship.</p></div>
    <div><h4>Models</h4>${Object.entries(TYPES).map(([, t]) => `<a href="/${t.slug}/">${t.long}</a>`).join("")}<a href="/models/">All models</a></div>
    <div><h4>Guides</h4>${GUIDES.map((g) => `<a href="/guides/${g.slug}/">${esc(g.short)}</a>`).join("")}</div>
    <div><h4>Site</h4><a href="/companies/">Companies</a><a href="/countries/">Countries</a><a href="/choose/">Use cases &amp; compare</a><a href="/guides/glossary/">Glossary</a><a href="/share/">Share &amp; credit</a><a href="/how-we-choose-models/">How we choose models</a><a href="/about/">About</a><a href="/support/">Contact</a></div>
  </div>
  <div class="acquire"><span><b>Interested in acquiring vibethinking.me?</b> The domain and site are available.</span><button class="btn" type="button" data-open-offer>Make an offer</button></div>
  <p class="small disclaimer" style="margin-top:22px"><b>Disclaimer:</b> ${DISCLAIMER}</p>
  <p class="small updated">Data last reviewed ${fmtDate(SITE.updated)}.</p>
  <p class="small">© ${new Date(SITE.updated).getFullYear()} ${SITE.name}. Model names and trademarks belong to their owners.</p>
</div></footer>
<script>${scripts}</script>
<script src="/assets/app.js?v=${ASSET_V["app.js"]}" defer></script>
</body>
</html>`;
}

function modelCard(m) {
  return `<a class="card model-card" href="/models/${m.slug}/">
  <div class="top"><span class="dev">${esc(m.developer)} ${countryTag(m)}</span>${badge(m.type)}</div>
  <h3>${esc(m.name)}</h3>
  <p>${esc(m.summary.split(". ")[0])}.</p>
  <dl><dt>Context</dt><dd>${esc(m.context)}</dd><dt>Licence</dt><dd>${esc(m.license)}</dd>${m.released ? `<dt>Released</dt><dd>${fmtDate(m.released)}</dd>` : ""}</dl>
</a>`;
}

const breadcrumbLd = (items) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: items.map(([name, p], i) => ({ "@type": "ListItem", position: i + 1, name, item: SITE.url + p })),
});
const faqLd = (qa) => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: qa.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
});
const faqHtml = (qa) => `<div class="faq">${qa.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("")}</div>`;

// ── Guides content ──
const GUIDES = [
  {
    slug: "frontier-vs-open-weight-vs-open-source",
    short: "Frontier vs proprietary vs open-weight vs open-source",
    title: "Frontier, Proprietary, Open-Weight and Open-Source AI Models: What's the Difference?",
    description: "A plain-English explanation of frontier, proprietary, open-weight and open-source AI models: what each term means, who makes them, the trade-offs, and how to choose.",
    body: () => `
<p>People use "open" loosely when they talk about AI models. A model whose weights you can download is not necessarily open-source, and "frontier" says nothing about licensing. This guide explains the four categories we use on this site.</p>
<div class="toc"><b>On this page</b><ol><li><a href="#frontier">Frontier models</a></li><li><a href="#proprietary">Proprietary models</a></li><li><a href="#open-weight">Open-weight models</a></li><li><a href="#open-source">Open-source models</a></li><li><a href="#table">Side-by-side table</a></li><li><a href="#choose">Which should you use?</a></li></ol></div>
<h2 id="frontier">1. Frontier models</h2>
<p>On this site, frontier means the flagship model lines of the four labs leading general-purpose AI: <a href="/companies/anthropic/">Anthropic</a> (Claude), <a href="/companies/google/">Google DeepMind</a> (Gemini), <a href="/companies/openai/">OpenAI</a> (GPT) and <a href="/companies/xai/">xAI</a> (Grok), all based in the United States (Google DeepMind's lab is in London). They are closed: you use them through an app or a paid API, and the company keeps the weights, the training data and the method private.</p>
<p><b>Pros:</b> the best quality, nothing to install, constant upgrades. <b>Cons:</b> you pay per use, your data goes to the provider, and the model can change or be retired on the provider's schedule.</p>
<p class="note">There's no single official definition of "frontier". Laws use training compute instead: the EU AI Act presumes "systemic risk" above 10<sup>25</sup> operations, and California's SB 53 defines frontier models above 10<sup>26</sup>. We use a simpler editorial rule and review it as the field changes.</p>
<p>Examples: ${MODELS.filter((m) => m.type === "frontier").slice(0, 5).map((m) => `<a href="/models/${m.slug}/">${esc(m.name)}</a>`).join(", ")}.</p>
<h2 id="proprietary">2. Proprietary models</h2>
<p>Proprietary models are closed too (no downloadable weights), but they come from companies outside the frontier four, for example <a href="/companies/amazon/">Amazon</a> (Nova), <a href="/companies/microsoft/">Microsoft</a> and <a href="/companies/mistral/">Mistral AI</a> (France). They're often much cheaper than frontier models and tied to a particular cloud or region.</p>
<p>The same company can appear in several categories: Mistral sells closed models <i>and</i> releases open-weight ones, and Microsoft builds closed models alongside its open-weight Phi family. We classify each model by how <i>it</i> is released.</p>
<p>Examples: ${MODELS.filter((m) => m.type === "proprietary").map((m) => `<a href="/models/${m.slug}/">${esc(m.name)}</a>`).join(", ")}.</p>
<h2 id="open-weight">3. Open-weight models</h2>
<p>An <b>open-weight</b> model publishes its trained <i>weights</i>: the billions of numbers that make up the model. You can download them, run the model on your own hardware and fine-tune it. What you usually <i>don't</i> get is the training data or the full recipe, so you can't rebuild it from scratch or fully audit what it learned.</p>
<p>Licences vary a lot. Some are truly permissive (Apache 2.0, MIT). Others, like Meta's Llama licence or Google's Gemma terms, add usage rules or limits for very large companies. Always read the licence before you ship a product on one.</p>
<p>Examples: ${MODELS.filter((m) => m.type === "open-weight").slice(0, 6).map((m) => `<a href="/models/${m.slug}/">${esc(m.name)}</a>`).join(", ")}.</p>
<h2 id="open-source">4. Open-source models</h2>
<p>A truly <b>open-source</b> model releases everything needed to study and reproduce it: weights, training data, training code and usually intermediate checkpoints, under an open licence. This matches the Open Source Initiative's <i>Open Source AI Definition</i> (2024), which asks for enough information about the training data for a skilled person to rebuild a substantially equivalent system.</p>
<p>Fully open models are rarer and usually a step behind the frontier, but they are invaluable for research, safety work and organisations that need to audit exactly what went into a model.</p>
<p>Examples: ${MODELS.filter((m) => m.type === "open-source").map((m) => `<a href="/models/${m.slug}/">${esc(m.name)}</a>`).join(", ")}.</p>
<h2 id="table">Side-by-side</h2>
<div class="table-wrap"><table>
<thead><tr><th></th><th>Frontier</th><th>Proprietary</th><th>Open-weight</th><th>Open-source</th></tr></thead>
<tbody>
<tr><td>Who makes them?</td><td>Anthropic, Google, OpenAI, xAI</td><td>Everyone else selling closed models</td><td>Many labs, often Chinese and US</td><td>Mostly non-profits and research groups</td></tr>
<tr><td>Download the weights?</td><td>No</td><td>No</td><td>Yes</td><td>Yes</td></tr>
<tr><td>Training data public?</td><td>No</td><td>No</td><td>No (usually)</td><td>Yes</td></tr>
<tr><td>Training code public?</td><td>No</td><td>No</td><td>Sometimes</td><td>Yes</td></tr>
<tr><td>Run offline / privately?</td><td>No</td><td>Sometimes, in your own cloud</td><td>Yes</td><td>Yes</td></tr>
<tr><td>Fine-tune freely?</td><td>Limited, via the vendor</td><td>Limited, via the vendor</td><td>Yes, within licence terms</td><td>Yes</td></tr>
<tr><td>Typical capability</td><td>Highest</td><td>Mid to high</td><td>Close behind frontier</td><td>Further behind, closing</td></tr>
<tr><td>Cost model</td><td>Pay per token</td><td>Pay per token, often cheaper</td><td>Your own hardware or a host</td><td>Your own hardware or a host</td></tr>
</tbody></table></div>
<h2 id="choose">Which should you use?</h2>
<ul>
<li><b>You want the best answers with no setup:</b> a frontier model through its app or API.</li>
<li><b>You want a closed model at a lower price, or one tied to your cloud:</b> a proprietary model.</li>
<li><b>You need privacy, offline use or predictable costs at scale:</b> an open-weight model you host yourself.</li>
<li><b>You need to audit or reproduce training, or you're doing research:</b> a fully open-source model.</li>
</ul>
<p>Still unsure? <a href="/choose/">Pick by use case or compare models side by side</a> or browse the <a href="/models/">full directory</a>.</p>`,
    faq: [
      ["Is an open-weight model the same as open-source?", "No. Open-weight means the trained weights can be downloaded. Open-source, in the strict sense, also requires the training data, code and recipe to be public under an open licence."],
      ["What does 'frontier model' mean?", "On this site, a frontier model is a flagship closed model from one of the four labs leading general-purpose AI: Anthropic (Claude), Google (Gemini), OpenAI (GPT) and xAI (Grok). Laws define it by training compute instead, e.g. above 10^26 operations in California's SB 53."],
      ["What is the difference between frontier and proprietary models?", "Both are closed (no downloadable weights). Frontier models come from the four leading labs; proprietary models come from other companies such as Amazon, Microsoft or Mistral, and are often cheaper."],
      ["Is Llama open-source?", "Llama models are open-weight: the weights are downloadable under Meta's Llama Community License, but the training data is not released and the licence has usage restrictions, so it does not meet the OSI open-source definition."],
    ],
  },
  {
    slug: "run-llm-locally",
    short: "How to run an AI model locally",
    title: "How to Run an AI Model Locally (and Which Ones Fit Your Hardware)",
    description: "What you need to run an open-weight or open-source AI model on your own laptop or GPU, which models fit, and the easiest tools to start with.",
    body: () => `
<p>Running a model on your own machine means private, offline, unlimited use. You don't need a data centre for that any more: many good models run on a normal laptop.</p>
<h2>What decides whether a model fits?</h2>
<p>Mostly <b>memory</b>. A rough rule: at 4-bit quantisation a model needs about <b>0.6 GB of memory per billion parameters</b>, plus some headroom for the context. So a 7–8B model needs roughly 5–6 GB, and a 27B model around 16–18 GB.</p>
<p>Mixture-of-experts (MoE) models are a special case. Only a few "experts" run for each token, so they are <i>fast</i>, but all of their weights still have to fit in memory.</p>
<h2>What fits on what</h2>
<div class="table-wrap"><table><thead><tr><th>Your hardware</th><th>Good fits</th></tr></thead><tbody>
<tr><td>Any recent laptop (8–16 GB)</td><td><a href="/models/smollm/">SmolLM3 3B</a>, <a href="/models/gpt-oss/">gpt-oss-20b</a> (16 GB), <a href="/models/gemma/">Gemma 4 E2B and E4B</a></td></tr>
<tr><td>Gaming GPU (24 GB) or Mac with 32 GB+</td><td><a href="/models/gemma/">Gemma 4 26B and 31B</a> (quantised), <a href="/models/qwen/">Qwen4-35B-A3B</a> (quantised), <a href="/models/phi/">Phi-4</a></td></tr>
<tr><td>Single 80 GB data-centre GPU</td><td><a href="/models/gpt-oss/">gpt-oss-120b</a>, <a href="/models/llama/">Llama 4 Scout</a> (quantised)</td></tr>
<tr><td>Multi-GPU server</td><td><a href="/models/deepseek/">DeepSeek V4</a>, <a href="/models/glm/">GLM-5.4</a>, <a href="/models/mistral-small/">Mistral Small 4</a>; <a href="/models/kimi/">Kimi K3</a> needs a large cluster</td></tr>
</tbody></table></div>
<h2>Easiest tools to start with</h2>
<ul>
<li><b>Ollama</b>: one command to download and chat with a model (Windows, macOS, Linux).</li>
<li><b>LM Studio</b>: a desktop app with a model browser and chat window. No terminal needed.</li>
<li><b>llama.cpp</b>: the engine under many tools; best for tinkering and squeezing out speed.</li>
<li><b>vLLM</b>: for serving models to many users on GPU servers.</li>
</ul>
<p class="note">Frontier models such as Claude, GPT and Gemini can't be run locally: their weights aren't released. See <a href="/guides/frontier-vs-open-weight-vs-open-source/">frontier vs open-weight vs open-source</a>.</p>`,
    faq: [
      ["Can I run ChatGPT or Claude on my own computer?", "No. Frontier models such as GPT, Claude and Gemini are closed: their weights are not released. You can run open-weight models like gpt-oss, Llama, Qwen or Gemma instead."],
      ["How much RAM do I need to run a local LLM?", "At 4-bit quantisation, plan on about 0.6 GB per billion parameters plus headroom: about 6 GB for an 8B model and about 18 GB for a 27B model."],
      ["What is the easiest way to run an AI model locally?", "Ollama or LM Studio. Both download a model and give you a chat interface in a few minutes."],
    ],
  },
  {
    slug: "how-to-choose-an-ai-model",
    short: "How to choose an AI model",
    title: "How to Choose the Right AI Model: A Practical Checklist",
    description: "A practical checklist for picking an AI model: quality, cost, context window, privacy, licence and speed, with recommendations for common use cases.",
    body: () => `
<p>There are hundreds of models and new ones every week. Instead of chasing leaderboards, work through these six questions.</p>
<h2>1. How hard is the task?</h2>
<p>Complex reasoning, long agentic tasks and tricky code favour the top tier of a frontier family: <a href="/models/claude/">Claude</a>, <a href="/models/gemini/">Gemini</a>, <a href="/models/gpt/">GPT</a> or <a href="/models/grok/">Grok</a>. Simple classification or extraction runs fine on the cheapest tier of those families, or on a small local open-weight model.</p>
<h2>2. What's your budget at scale?</h2>
<p>API prices are quoted per million tokens, and output tokens usually cost several times more than input. Multiply by your expected volume. At high volume, self-hosting an open-weight model can be cheaper.</p>
<h2>3. How much text must it read at once?</h2>
<p>The <b>context window</b> limits how much the model can take in at a time. Current Claude, Gemini, GPT, DeepSeek and Qwen models accept about 1M tokens; <a href="/models/llama/">Llama 4 Scout</a> advertises 10M.</p>
<h2>4. Can your data leave your servers?</h2>
<p>If not, pick an open-weight or open-source model and run it in your own infrastructure.</p>
<h2>5. What does the licence allow?</h2>
<p>Apache 2.0 and MIT are the most permissive. Custom licences (Llama, Gemma) add conditions. Proprietary APIs have terms of service instead.</p>
<h2>6. How fast must it respond?</h2>
<p>Smaller models and mixture-of-experts designs respond faster. Reasoning ("thinking") models are slower but more accurate on hard problems.</p>
<h2>Quick picks</h2>
<div class="table-wrap"><table><thead><tr><th>Use case</th><th>Closed pick</th><th>Open pick</th></tr></thead><tbody>
<tr><td>Coding agent</td><td>Top tier of any frontier family</td><td><a href="/models/kimi/">Kimi K3</a>, <a href="/models/glm/">GLM-5.4</a></td></tr>
<tr><td>Everyday assistant</td><td>Mid tier of any frontier family</td><td><a href="/models/deepseek/">DeepSeek V4-Flash</a>, <a href="/models/mistral-small/">Mistral Small 4</a></td></tr>
<tr><td>Video / audio input</td><td><a href="/models/gemini/">Gemini</a></td><td><a href="/models/gemma/">Gemma 4</a> (images and video)</td></tr>
<tr><td>On a laptop, offline</td><td>n/a</td><td><a href="/models/gpt-oss/">gpt-oss-20b</a>, <a href="/models/smollm/">SmolLM3</a>, <a href="/models/gemma/">Gemma 4 E4B</a></td></tr>
<tr><td>High-volume, cheap</td><td>Cheapest tier of any frontier family</td><td><a href="/models/mistral-small/">Mistral Small 4</a>, <a href="/models/deepseek/">DeepSeek V4-Flash</a></td></tr>
<tr><td>Research / auditability</td><td>n/a</td><td><a href="/models/olmo/">Olmo 3</a></td></tr>
</tbody></table></div>`,
    faq: [
      ["What is the best AI model right now?", "It depends on the task. For hard reasoning and agentic coding, top frontier models from Anthropic, OpenAI and Google lead. For self-hosting, Qwen3, DeepSeek, Kimi K2 and gpt-oss are strong open-weight options."],
      ["What is a context window?", "The maximum amount of text, measured in tokens, that a model can consider at once, including your prompt and its reply."],
    ],
  },
];

// ── assets ──
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, "assets"), { recursive: true });
for (const f of ["style.css", "app.js"]) fs.copyFileSync(path.join(__dirname, "assets", f), path.join(OUT, "assets", f));
fs.writeFileSync(path.join(OUT, "favicon.svg"), LOGO_SVG());
for (const f of ["og.png", "apple-touch-icon.png", "favicon.ico", "favicon-32.png", "icon-192.png"]) fs.copyFileSync(path.join(__dirname, "assets", f), path.join(OUT, f));
const modelsJs = `window.MODELS=${JSON.stringify(MODELS)};`;
const KINDS_USED = Object.keys(KINDS).filter((k) => MODELS.some((m) => m.kind === k));

// ── Home ──
// Best-known picks shown on the home page for kinds with more than 4 models.
const HOME_PICKS = { "open-weight": ["deepseek", "gemma", "llama", "qwen"] };
const count = (t) => MODELS.filter((m) => m.type === t).length;
write("index.html", layout({
  title: SITE.name,
  description: SITE.description,
  pathname: "/",
  current: "/",
  jsonld: [{ "@context": "https://schema.org", "@type": "WebSite", name: SITE.name, url: SITE.url, description: SITE.description }],
  body: `
<section class="hero"><div class="wrap">
  <p class="eyebrow">AI model guide</p>
  <h1>Every major AI model,<br>explained in plain English.</h1>
  <p class="lede">Frontier, proprietary, open-weight or open-source? Compare specs, licences, context windows and prices, see who makes each model and where, and find the right one for your project in minutes.</p>
  <p class="hero-facts">${MODELS.length} models · ${new Set(MODELS.map((m) => m.company)).size} companies · ${new Set(MODELS.flatMap((m) => m.countryCode.split(" · "))).size} countries</p>
</div></section>
<div class="wrap">
<div class="home-split">
<section class="block"><h2>Four kinds of AI model</h2>
<div class="grid four">${Object.entries(TYPES).map(([k, t]) => {
  const all = MODELS.filter((m) => m.type === k).sort((x, y) => x.name.localeCompare(y.name));
  // Kinds with 4 or fewer models list every one; bigger kinds list the best-known picks.
  const shown = all.length <= 4 ? all : HOME_PICKS[k].map((s) => all.find((m) => m.slug === s)).filter(Boolean);
  return `<div class="card type-card" data-type="${k}">${badge(k)}<h3><a href="/${t.slug}/">${t.long}</a></h3><p>${t.blurb}</p>
<ul class="pick-list">${shown.map((m) => `<li><a href="/models/${m.slug}/">${esc(m.name)}</a> <span>${esc(m.developer)} ${countryTag(m)}</span></li>`).join("")}</ul>
<p class="see-all"><a href="/${t.slug}/">See all →</a></p></div>`;
}).join("")}</div>
</section>
<aside class="block whats-new"><h2>What's new</h2>
<ul class="news-list">${MODELS.flatMap((m) => (m.history || []).map((h) => ({ ...h, m }))).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6).map((h) => `<li><span class="h-date">${fmtDate(h.date)}</span><div><a href="/models/${h.m.slug}/#history"><b>${esc(h.name.toLowerCase().startsWith(h.m.name.toLowerCase()) ? h.name : h.m.name + " " + h.name)}</b></a> <span class="muted small">· ${esc(h.m.developer)}</span><p>${esc(h.note)}</p></div></li>`).join("")}</ul>
</aside>
</div>
<section class="block guides-strip"><h2>New to AI models? Start here</h2>
<form class="start-search" action="/search/" method="get" role="search"><input type="search" maxlength="100" name="q" placeholder="Ask anything, e.g. which models can run on a laptop?" aria-label="Ask a question about AI models"><button class="btn primary" type="submit">Ask</button></form>
<ul class="link-row">${GUIDES.map((g) => `<li><a href="/guides/${g.slug}/">${esc(g.short)}</a></li>`).join("")}<li><a href="/guides/glossary/">Glossary of AI terms</a></li></ul>
</section>
<p class="home-share">Found this useful? <a href="/share/">Share it or credit us →</a></p>
</div>`,
}));

// ── Directory ──
write("models/index.html", layout({
  title: "All AI Models: Directory and Specs",
  description: `Searchable directory of ${MODELS.length} AI models: frontier, proprietary, open-weight and open-source. Filter by type and company; see each model's country of origin; sort by context window or release date.`,
  pathname: "/models/",
  current: "/models/",
  scripts: modelsJs,
  jsonld: [breadcrumbLd([["Home", "/"], ["Models", "/models/"]]), {
    "@context": "https://schema.org", "@type": "ItemList", name: "AI models",
    itemListElement: MODELS.map((m, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITE.url}/models/${m.slug}/`, name: m.name })),
  }],
  body: `<div class="wrap" style="padding-top:24px">
<h1>AI model directory</h1>
<p class="lede">Search and filter every model we track. Click a column to sort, or a model to read its full profile.</p>
<div class="toolbar">
  <input id="q" type="search" maxlength="100" placeholder="Search models, developers, licences, use cases…" aria-label="Search models">
  <div class="seg" role="group" aria-label="Filter by type"><button data-type="all">All</button>${Object.entries(TYPES).map(([k, t]) => `<button data-type="${k}">${t.label}</button>`).join("")}</div>
  ${KINDS_USED.length > 1 ? `<select id="kind" aria-label="Filter by kind"><option value="">All kinds</option>${KINDS_USED.map((k) => `<option value="${k}">${KINDS[k].plural}</option>`).join("")}</select>` : ""}
  <select id="dev" aria-label="Filter by company"><option value="">All companies</option></select>
</div>
<p class="muted small" id="count"></p>
<div class="table-wrap"><table>
<thead><tr><th data-sort="name">Model</th><th data-sort="developer">Company</th><th data-sort="country">Country</th><th data-sort="type">Type</th><th>Parameters</th><th data-sort="context">Context</th><th data-sort="license">Licence</th><th data-sort="released">Released</th></tr></thead>
<tbody id="model-rows">${byReleased.map((m) => `<tr><td><a href="/models/${m.slug}/">${esc(m.name)}</a></td><td>${companyLink(m)}</td><td>${esc(m.country)}</td><td>${badge(m.type)}</td><td>${esc(m.params)}</td><td>${esc(m.context)}</td><td>${esc(m.license)}</td><td>${esc(m.released || "—")}</td></tr>`).join("")}</tbody>
</table></div>
</div>`,
}));

// ── Category pages ──
for (const [k, t] of Object.entries(TYPES)) {
  const list = byReleased.filter((m) => m.type === k);
  write(`${t.slug}/index.html`, layout({
    title: `${t.long}: ${list.length} Compared`,
    description: `${t.blurb} Compare ${list.length} ${t.label.toLowerCase()} models: ${list.slice(0, 4).map((m) => m.name).join(", ")} and more.`,
    pathname: `/${t.slug}/`,
    jsonld: [breadcrumbLd([["Home", "/"], [t.long, `/${t.slug}/`]])],
    body: `<div class="wrap"><p class="crumbs"><a href="/">Home</a> / ${t.long}</p>
<div class="model-head">${badge(k)}<h1 style="margin-top:12px">${t.long}</h1><p class="lede">${t.blurb}</p></div>
<div class="grid three" style="margin-top:30px">${list.map(modelCard).join("")}</div>
<p class="note" style="margin-top:30px">Not sure how this differs from the other categories? Read <a href="/guides/frontier-vs-open-weight-vs-open-source/">frontier vs proprietary vs open-weight vs open-source</a>.</p>
</div>`,
  }));
}

// ── Model pages ──
for (const m of MODELS) {
  const t = TYPES[m.type];
  const closed = m.type === "frontier" || m.type === "proprietary";
  const runAns = closed
    ? `No. ${m.name} is a closed model, so its weights are not released. You can use it through ${(m.access || []).join(", ")}.`
    : `Yes. ${m.name}'s weights can be downloaded. ${m.runLocal || ""}`.trim();
  const openAns = m.type === "open-source"
    ? `Yes. ${m.name} is fully open: ${(m.openArtifacts || []).join(", ").toLowerCase()} are public under the ${m.license} licence.`
    : m.type === "open-weight"
      ? `${m.name} is open-weight, not fully open-source. Its weights are downloadable under the ${m.license} licence, but the full training data is not published.`
      : `No. ${m.name} is a closed model from ${m.developer}: its weights, training data and code are not released.`;
  const qa = [
    [`Is ${m.name} open source?`, openAns],
    [`What is the context window of ${m.name}?`, `${m.name} supports a context window of ${m.context}${m.maxOutput ? `, with up to ${m.maxOutput} of output` : ""}.`],
    [`Can I run ${m.name} locally?`, runAns],
    [`Who made ${m.name}, and where is it from?`, `${m.name} was developed by ${m.developer}, a company based in ${m.country}${m.released ? `, and released in ${fmtDate(m.released)}` : ""}.`],
  ];
  if (m.pricing) qa.push([`How much does ${m.name} cost?`, `${m.name} is priced at ${m.pricing} through the developer's API.`]);
  const related = MODELS.filter((x) => x.slug !== m.slug && (x.company === m.company || x.type === m.type))
    .sort((a, b) => (b.company === m.company) - (a.company === m.company)).slice(0, 3);
  const spec = [
    ["Company", companyLink(m)], ["Country", esc(m.country)], ["Website", `<a href="${esc(m.companyUrl)}" target="_blank" rel="noopener">${esc(new URL(m.companyUrl).hostname.replace(/^www\./, ""))} ↗</a>`],
    ["Kind", esc(KINDS[m.kind].label)], ["Type", badge(m.type)], ["Released", fmtDate(m.released)], ["Parameters", m.params],
    ["Architecture", m.architecture], ["Context window", m.context], ["Max output", m.maxOutput],
    ["Licence", m.license], ["API price", m.pricing],
  ].filter(([, v]) => v).map(([k, v]) => [specLabel(k, m), ["Company", "Country", "Website", "Type"].includes(k) ? v : termsAll(esc(v), SPEC_TERMS[k])]);

  write(`models/${m.slug}/index.html`, layout({
    title: `${m.name}: Specs, Context Window, Licence${m.pricing ? " & Price" : ""}`,
    description: `${m.name} by ${m.developer}: ${t.label.toLowerCase()} model with a ${m.context} context window, ${m.license} licence. ${m.summary.split(". ")[0]}.`.slice(0, 300),
    pathname: `/models/${m.slug}/`,
    current: "/models/",
    jsonld: [
      breadcrumbLd([["Home", "/"], ["Models", "/models/"], [m.name, `/models/${m.slug}/`]]),
      faqLd(qa),
      {
        "@context": "https://schema.org", "@type": "SoftwareApplication", name: m.name, applicationCategory: "AI model",
        author: { "@type": "Organization", name: m.developer, url: m.companyUrl, address: { "@type": "PostalAddress", addressCountry: m.country } }, ...(m.released ? { datePublished: m.released } : {}),
        license: m.license, description: m.summary, url: `${SITE.url}/models/${m.slug}/`,
      },
    ],
    body: `<div class="wrap">
<p class="crumbs"><a href="/">Home</a> / <a href="/models/">Models</a> / ${esc(m.name)}</p>
<div class="model-head"><div class="meta">${badge(m.type)}<span class="muted">${companyLink(m)} · ${esc(m.country)}${m.released ? ` · ${fmtDate(m.released)}` : ""}</span></div>
<h1>${esc(m.name)}</h1><p class="lede">${esc(m.summary)}</p>
<p class="maker">Made by <a href="/companies/${m.company}/"><b>${esc(m.developer)}</b></a> <span class="muted">(${esc(m.country)})</span> · <a href="${esc(m.companyUrl)}" target="_blank" rel="noopener">Official website ↗</a></p></div>
<div class="layout"><article>
<h2>What it's good for</h2><p>${(m.bestFor || []).map((b) => `<span class="chip">${esc(b)}</span>`).join("")}</p>
${m.tiers && m.tiers.length ? `<h2>Versions in this family</h2><div class="table-wrap"><table class="tiers"><thead><tr><th>Version</th><th>Best for</th><th>${m.type === "frontier" || m.type === "proprietary" ? "Price per 1M tokens (in / out)" : "Size and hardware"}</th></tr></thead><tbody>${m.tiers.map((x) => `<tr><td><b>${esc(x.name)}</b></td><td>${esc(x.for || "")}</td><td>${esc(x.detail || "")}</td></tr>`).join("")}</tbody></table></div>` : ""}
${m.history && m.history.length ? `<h2 id="history">History</h2><ol class="history">${[...m.history].reverse().map((h, i) => `<li${i === 0 ? ' class="now"' : ""}><span class="h-date">${fmtDate(h.date)}</span><div><b>${esc(h.name)}</b><p>${esc(h.note)}</p></div></li>`).join("")}</ol>${m.historySources ? `<p class="muted small">Dates from: ${m.historySources.map(([l, u]) => `<a href="${esc(u)}" target="_blank" rel="nofollow noopener">${esc(l)}</a>`).join(" · ")}</p>` : ""}` : ""}
<h2>How to use it</h2><p>${(m.access || []).map((a) => `<span class="chip">${esc(a)}</span>`).join("")}</p>
${m.runLocal ? `<p><b>Running it yourself:</b> ${esc(m.runLocal)}</p>` : `<p class="muted">You can use ${esc(m.name)} only through ${listAnd((m.access || []).map((a) => /\b(API|app)\b/.test(a) ? "the " + a : a).map(esc))}. It's closed, so the model itself can't be downloaded.</p>`}
${m.openArtifacts ? `<h2>What's released</h2><p>${m.openArtifacts.map((a) => `<span class="chip">✓ ${esc(a)}</span>`).join("")}</p>` : ""}
<h2>What "${t.label}" means</h2><p>${t.blurb} <a href="/guides/frontier-vs-open-weight-vs-open-source/">Learn more →</a></p>
<h2>Inputs and outputs</h2><p>${(m.modalities || []).map((a) => `<span class="chip">${esc(a)}</span>`).join("")}</p>
<h2>FAQ</h2>${faqHtml(qa)}
<p class="note" style="margin-top:26px">Source: <a href="${esc(m.sourceUrl)}" rel="nofollow noopener" target="_blank">${esc(m.developer)}</a>. Last checked ${fmtDate(m.verified)}. Specs can change: confirm with the developer before relying on them.</p>
<p class="edit-link">Spotted something wrong or out of date? <a href="/support/?subject=${encodeURIComponent(`Correction: ${m.name}`)}">Suggest an edit</a></p>
${shareRow(`${SITE.url}/models/${m.slug}/`, `${m.name}: who makes it, how open it is, and its key specs`)}
${citeBox(`${m.name}: specs, licence and openness. VibeThinking, last checked ${fmtDate(m.verified)}. ${SITE.url}/models/${m.slug}/`)}
<h2>Related models</h2><div class="grid three">${related.map(modelCard).join("")}</div>
<p style="margin-top:24px"><a class="btn" href="/choose/?m=${m.slug}${related[0] ? "," + related[0].slug : ""}#compare">Compare ${esc(m.name)} with others →</a></p>
</article>
<aside class="specs no-terms">${spec.map(([k, v]) => `<div><span>${k}</span><span>${v}</span></div>`).join("")}</aside>
</div></div>`,
  }));
}

// ── Choose a model: Decide (use cases) + Compare ──
for (const u of USECASES) for (const p of [...u.picks, ...(u.open || [])]) {
  if (!MODELS.find((m) => m.slug === p.m)) { console.error(`\nThe site was NOT built: use case "${u.slug}" picks unknown model "${p.m}" (data/usecases.js).\n`); process.exit(1); }
}
const pickLi = (p) => { const m = MODELS.find((x) => x.slug === p.m); return `<li><a href="/models/${m.slug}/">${esc(m.name)}</a>${p.v ? ` <span class="uc-v">${esc(p.v)}</span>` : ""} ${badge(m.type)}<p>${esc(p.why)}</p></li>`; };
write("choose/index.html", layout({
  title: "Choose an AI Model: Best Model for Your Use Case",
  description: "Which AI model should you use? Pick a use case (coding, long documents, cheapest API, running on a laptop and more) to see recommended models, then compare them side by side.",
  pathname: "/choose/",
  current: "/choose/",
  scripts: modelsJs,
  jsonld: [breadcrumbLd([["Home", "/"], ["Use cases", "/choose/"]])],
  body: `<div class="wrap" style="padding-top:24px"><h1>Which model for your use case?</h1>
<p class="lede">Tell us what you want to do and we'll suggest models, then compare them side by side.</p>
<section class="block" id="decide"><h2>Decide: what do you want to do?</h2>
<div class="uc-chips" role="tablist">${USECASES.map((u, i) => `<a role="tab" href="#${u.slug}" data-uc="${u.slug}"${i === 0 ? ' aria-selected="true"' : ""}>${esc(u.title)}</a>`).join("")}</div>
<div class="uc-list">${USECASES.map((u) => `<article class="card uc" id="${u.slug}" data-uc-panel="${u.slug}">
<p class="eyebrow">Best models for</p><h3>${esc(u.title)}</h3><p class="muted">${esc(u.ask)}</p>
<h4>Top picks</h4><ol class="uc-picks">${u.picks.map(pickLi).join("")}</ol>
${u.open ? `<h4>Free to download</h4><ul class="uc-picks">${u.open.map(pickLi).join("")}</ul>` : ""}
${u.note ? `<p class="small muted">${esc(u.note)}</p>` : ""}
<p><a class="btn" href="/choose/?m=${[...new Set([...u.picks, ...(u.open || [])].map((p) => p.m))].slice(0, 4).join(",")}#compare">Compare these side by side →</a></p>
</article>`).join("")}</div>
<p class="uc-ask-h">Something else? Describe your use case:</p>
<form class="start-search uc-ask" action="/search/" method="get" role="search"><label class="uc-prefix"><span>Best AI model for</span><input type="search" maxlength="100" name="uc" placeholder="e.g. legal analysis" aria-label="Best AI model for (describe your use case)"></label><button class="btn primary" type="submit">Ask</button></form>
<p class="small muted">Picks follow each model's stated strengths and the facts on its page (price, size, context, licence). VibeThinking doesn't run its own benchmark tests: try two or three on your own task before committing.</p>
</section>
<section class="block" id="compare"><h2>Compare side by side</h2>
<p class="muted">Pick up to four models. The link updates as you go, so you can share the comparison.</p>
<div class="compare-pickers"><select aria-label="Model 1"></select><select aria-label="Model 2"></select><select aria-label="Model 3"></select><select aria-label="Model 4"></select></div>
<div id="compare-out"></div>
${shareRow(`${SITE.url}/choose/`, "Choose an AI model, or compare them side by side")}</section></div>`,
}));
// Old /compare/ address: send visitors (and any ?m= comparison) to the new page.
fs.mkdirSync(path.join(OUT, "compare"), { recursive: true });
fs.writeFileSync(path.join(OUT, "compare", "index.html"), `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Choose a model | VibeThinking</title><link rel="canonical" href="${SITE.url}/choose/"><meta name="robots" content="noindex"><script>location.replace("/choose/" + location.search + "#compare")</script><meta http-equiv="refresh" content="0; url=/choose/#compare"></head><body><p><a href="/choose/#compare">Compare AI models</a></p></body></html>`);


// ── Companies ──
const companyList = Object.entries(COMPANIES)
  .map(([id, c]) => ({ id, ...c, models: byReleased.filter((m) => m.company === id) }))
  .filter((c) => c.models.length)
  .sort((a, b) => b.models.length - a.models.length || a.name.localeCompare(b.name));
const typesOf = (c) => [...new Set(c.models.map((m) => m.type))];

write("companies/index.html", layout({
  title: "AI Companies and Labs: Who Makes Which Models",
  description: `The ${companyList.length} companies behind today's AI models, from ${[...new Set(MODELS.flatMap((m) => m.country.split(" / ")))].join(", ").replace(/, ([^,]*)$/, " and $1")}: their frontier, proprietary, open-weight and open-source models, with links to each official site.`,
  pathname: "/companies/",
  current: "/companies/",
  jsonld: [breadcrumbLd([["Home", "/"], ["Companies", "/companies/"]])],
  body: `<div class="wrap" style="padding-top:24px"><h1>AI companies and labs</h1>
<p class="lede">Who makes each model, where they're based, and how open their releases are. Many companies release models in more than one category.</p>
<div class="grid four" style="margin-top:28px">${companyList.map((c) => `<a class="card company-card" href="/companies/${c.id}/">
  <div class="top"><span class="country" title="${esc(c.country)}">${esc(c.code)}</span><span class="dev">${esc(c.country)}</span></div>
  <h3>${esc(c.name)}</h3><p>${esc(c.about)}</p>
  <p class="badges">${typesOf(c).map(badge).join(" ")}</p>
  <p style="margin-top:10px;color:var(--accent)">${c.models.length} model${c.models.length > 1 ? "s" : ""} →</p></a>`).join("")}</div></div>`,
}));

for (const c of companyList) {
  write(`companies/${c.id}/index.html`, layout({
    title: `${c.name.replace(/ AI$/, "")} AI Models: Full Lineup and Specs`,
    description: `Every ${c.name} AI model we track (${c.models.map((m) => m.name).slice(0, 5).join(", ")}), with specs, licences and openness. ${c.name} is based in ${c.country}.`.slice(0, 300),
    pathname: `/companies/${c.id}/`,
    current: "/companies/",
    jsonld: [
      breadcrumbLd([["Home", "/"], ["Companies", "/companies/"], [c.name, `/companies/${c.id}/`]]),
      { "@context": "https://schema.org", "@type": "Organization", name: c.name, url: c.url, description: c.about, address: { "@type": "PostalAddress", addressCountry: c.country } },
    ],
    body: `<div class="wrap"><p class="crumbs"><a href="/">Home</a> / <a href="/companies/">Companies</a> / ${esc(c.name)}</p>
<div class="model-head"><div class="meta"><span class="country" title="${esc(c.country)}">${esc(c.code)}</span><span class="muted">${esc(c.country)} · ${esc(c.hq)}</span></div>
<h1>${esc(c.name)}</h1><p class="lede">${esc(c.about)}</p>
<p class="maker"><a class="btn" href="${esc(c.url)}" target="_blank" rel="noopener">Official website ↗</a></p></div>
${Object.entries(TYPES).filter(([k]) => c.models.some((m) => m.type === k)).map(([k, t]) => `<section class="block"><h2>${t.long} from ${esc(c.name)}</h2>
<div class="grid three">${c.models.filter((m) => m.type === k).map(modelCard).join("")}</div></section>`).join("")}
<p class="note" style="margin-top:30px">We list models whose specs we've checked against ${esc(c.name)}'s own announcements. Missing one? <a href="/support/">Tell us</a>.</p>
</div>`,
  }));
}

// ── Countries ──
const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const countryMap = new Map();
for (const c of companyList) {
  const names = c.country.split(" / "), codes = c.code.split(" · ");
  names.forEach((name, i) => {
    if (!countryMap.has(name)) countryMap.set(name, { name, code: codes[i] || codes[0], companies: [] });
    countryMap.get(name).companies.push(c);
  });
}
const countryList = [...countryMap.values()]
  .map((k) => ({ ...k, id: slugify(k.name), models: [...new Set(k.companies.flatMap((c) => c.models))] }))
  .sort((a, b) => b.models.length - a.models.length || a.name.localeCompare(b.name));

write("countries/index.html", layout({
  title: "AI Models by Country: Who Builds AI Where",
  description: `AI models grouped by country of origin: ${countryList.map((k) => `${k.name} (${k.models.length})`).join(", ")}. See each country's AI companies and how open their models are.`,
  pathname: "/countries/",
  current: "/countries/",
  jsonld: [breadcrumbLd([["Home", "/"], ["Countries", "/countries/"]])],
  body: `<div class="wrap" style="padding-top:24px"><h1>AI models by country</h1>
<p class="lede">Where today's AI models come from. A model's country is where the company that made it is based. Labs split across two countries (like Google DeepMind) appear under both.</p>
<div class="country-strip">${countryList.map((k) => `<a href="#${k.id}"><span class="country">${esc(k.code)}</span> ${esc(k.name)} <b>${k.models.length}</b></a>`).join("")}</div>
${countryList.map((k) => {
  const counts = Object.entries(TYPES).map(([t, v]) => [v.label, k.models.filter((m) => m.type === t).length]).filter(([, n]) => n);
  return `<section class="block country-block" id="${k.id}"><h2><span class="country">${esc(k.code)}</span> ${esc(k.name)}</h2>
<p class="muted">${k.models.length} model${k.models.length > 1 ? "s" : ""} from ${k.companies.length} compan${k.companies.length > 1 ? "ies" : "y"}: ${counts.map(([l, n]) => `${n} ${l.toLowerCase()}`).join(", ")}.</p>
<div class="grid three">${k.companies.map((c) => `<a class="card company-card" href="/companies/${c.id}/"><h3>${esc(c.name)}</h3><p>${esc(c.about)}</p>
<p class="badges">${typesOf(c).map(badge).join(" ")}</p><p style="margin-top:10px;color:var(--accent)">${c.models.length} model${c.models.length > 1 ? "s" : ""} →</p></a>`).join("")}</div></section>`;
}).join("")}</div>`,
}));

// ── Search ──
const SEARCH_DATA = {
  models: MODELS.map((m) => ({ u: `/models/${m.slug}/`, t: m.name, k: TYPES[m.type].label, s: `${m.developer} · ${m.country}`, x: [m.summary, m.runLocal || "", (m.bestFor || []).join(" "), (m.tiers || []).map((t) => t.name).join(" "), m.license, m.developer, m.country, m.type].join(" ") })),
  pages: [
    ...Object.entries(COMPANIES).filter(([id]) => MODELS.some((m) => m.company === id)).map(([id, c]) => ({ u: `/companies/${id}/`, t: c.name, k: "Company", s: c.country, x: `${c.about} ${c.country} ${c.hq || ""}` })),
    ...GUIDES.map((g) => ({ u: `/guides/${g.slug}/`, t: g.short, k: "Guide", s: "", x: `${g.title} ${g.description}` })),
    ...GLOSSARY.map((g) => ({ u: `/guides/glossary/#${g.id}`, t: g.term, k: "Glossary", s: "", x: `${(g.match || []).join(" ")} ${g.short}` })),
    ...Object.values(TYPES).map((t) => ({ u: `/${t.slug}/`, t: t.long, k: "Category", s: "", x: t.blurb })),
    { u: "/countries/", t: "AI models by country", k: "Page", s: "", x: "country countries nation united states china france india uk" },
    { u: "/choose/", t: "Choose a model: best model for your use case", k: "Page", s: "", x: "choose best model for use case coding laptop cheapest compare versus vs side by side" },
    ...USECASES.map((u) => ({ u: `/choose/#${u.slug}`, t: `Best models: ${u.title}`, k: "Use case", s: u.ask, x: [...u.picks, ...(u.open || [])].map((p) => p.m + " " + p.v).join(" ") })),
    { u: "/how-we-choose-models/", t: "How we choose models", k: "Page", s: "", x: "inclusion rules criteria which models" },
  ],
};
write("search/index.html", layout({
  title: "Search",
  description: "Search VibeThinking: find AI models, companies and plain-English explanations, or ask a question.",
  pathname: "/search/",
  current: "/search/",
  terms: false,
  scripts: `window.SEARCH_DATA=${JSON.stringify(SEARCH_DATA)};`,
  body: `<div class="wrap search-page" style="padding-top:24px">
<h1>Search</h1>
<form id="search-form" class="hero-search big" role="search"><input id="q" type="search" maxlength="100" name="q" autocomplete="off" placeholder="Try: cheapest frontier model, open-source models from France, what is a token?" aria-label="Search VibeThinking"><button class="btn primary" type="submit">Ask</button></form>
<p class="muted small">Matches show as you type. Press <b>Ask</b> for a plain-English answer.</p>
<div id="ai-answer" class="ai-answer" hidden></div>
<div id="instant"></div>
</div>`,
}));

// ── Share & credit ──
const creditBox = (label, text) => `<div class="cite no-terms"><div><b>${label}</b><p class="cite-text">${esc(text)}</p></div><button type="button" class="share-btn" data-copy-cite>Copy</button></div>`;
write("share/index.html", layout({
  title: "Share & Credit Us",
  description: "Found VibeThinking useful? Share the site or credit it when you use its information. Links keep this plain-English AI model guide free and up to date.",
  pathname: "/share/",
  current: "/share/",
  terms: false,
  body: `<div class="wrap"><article class="article" style="padding-top:24px">
<h1>Share &amp; credit</h1>
<p class="lede">Found VibeThinking useful? The best way to help is a link. Every link helps more people find this free, plain-English guide, and keeps it up to date.</p>

<h2 id="share">1. Share the site</h2>
<p>Copy the link and send it to a friend or colleague, or post it wherever you talk about AI.</p>
<div class="share-hero">${shareRow(SITE.url + "/", "Every major AI model explained in plain English: who makes it, where, and how open it is", true)}</div>
<p class="muted small">Sharing a particular model or guide? Each page has its own share buttons at the bottom.</p>

<h2 id="credit">2. Using our info? Credit us</h2>
<p>If you quote our facts in an article, report, video, school project or post, please add a credit line and a link. Copy whichever fits:</p>
${creditBox("Short credit", `Source: VibeThinking (${SITE.url.replace("https://", "")})`)}
${creditBox("Full credit", `VibeThinking, "The plain-English guide to AI models", ${SITE.url}/, accessed ${fmtDate(SITE.updated)}.`)}
${creditBox("For your website (HTML link)", `<a href="${SITE.url}/">VibeThinking: the plain-English guide to AI models</a>`)}
<p class="muted small">Each model page also has its own ready-made credit line, under "Using this info? Credit us".</p>

<h2 id="fix">3. Help us keep it right</h2>
<p>Spotted a wrong price, an outdated spec or a missing model? <a href="/support/?subject=Correction">Tell us</a>. Corrections make the guide better for everyone.</p>
</article></div>`,
}));

// ── Glossary ──
write("guides/glossary/index.html", layout({
  title: "AI Model Glossary: Plain-English Definitions",
  description: "Plain-English definitions of AI model terms: frontier, proprietary, open-weight, open-source, weights, parameters, context window, tokens, mixture-of-experts and more.",
  pathname: "/guides/glossary/",
  current: "/guides/",
  terms: false,
  jsonld: [breadcrumbLd([["Home", "/"], ["Guides", "/guides/"], ["Glossary", "/guides/glossary/"]]), {
    "@context": "https://schema.org", "@type": "DefinedTermSet", name: "VibeThinking AI glossary", url: `${SITE.url}/guides/glossary/`,
    hasDefinedTerm: GLOSSARY.map((g) => ({ "@type": "DefinedTerm", name: g.term, description: g.short, url: `${SITE.url}/guides/glossary/#${g.id}` })),
  }],
  body: `<div class="wrap"><article class="article" style="padding-top:24px"><p class="crumbs" style="margin:0 0 12px"><a href="/guides/">Guides</a> / Glossary</p><h1>Glossary</h1>
<p class="lede">The jargon you'll meet on this site, in plain English. Across the site, underlined terms show these definitions when you hover over or tap them.</p>
<div class="toc"><b>Terms</b><p>${[...GLOSSARY].sort((a, b) => a.term.localeCompare(b.term)).map((g) => `<a href="#${g.id}">${esc(g.term)}</a>`).join(" · ")}</p></div>
<dl class="glossary">${[...GLOSSARY].sort((a, b) => a.term.localeCompare(b.term)).map((g) => `<div class="gterm" id="${g.id}"><dt>${esc(g.term)}</dt><dd><p>${esc(g.short)}</p>${g.long ? `<p class="muted">${esc(g.long)}</p>` : ""}</dd></div>`).join("")}</dl>
</article></div>`,
}));

// ── Guides index + pages ──
write("guides/index.html", layout({
  title: "AI Model Guides",
  description: "Plain-English guides to AI models: open vs closed, running models locally, and choosing the right model.",
  pathname: "/guides/",
  current: "/guides/",
  body: `<div class="wrap" style="padding-top:24px"><h1>Guides</h1><p class="lede">Short, practical explainers. No jargon without a definition.</p>
<div class="grid four" style="margin-top:28px">${GUIDES.map((g) => `<a class="card" href="/guides/${g.slug}/"><span class="eyebrow">Guide</span><h3>${esc(g.short)}</h3><p>${esc(g.description)}</p></a>`).join("")}<a class="card" href="/guides/glossary/"><span class="eyebrow">Glossary</span><h3>AI terms in plain English</h3><p>${GLOSSARY.length} definitions: open-weight, parameters, context window, tokens and more.</p></a></div></div>`,
}));
for (const g of GUIDES) {
  write(`guides/${g.slug}/index.html`, layout({
    title: g.title,
    description: g.description,
    pathname: `/guides/${g.slug}/`,
    current: "/guides/",
    jsonld: [
      breadcrumbLd([["Home", "/"], ["Guides", "/guides/"], [g.short, `/guides/${g.slug}/`]]),
      { "@context": "https://schema.org", "@type": "Article", headline: g.title, description: g.description, dateModified: SITE.updated, author: { "@type": "Organization", name: SITE.name }, publisher: { "@type": "Organization", name: SITE.name } },
      faqLd(g.faq),
    ],
    body: `<div class="wrap"><p class="crumbs"><a href="/">Home</a> / <a href="/guides/">Guides</a></p>
<article class="article"><p class="eyebrow">Guide</p><h1>${esc(g.title)}</h1>${g.body()}
<h2>FAQ</h2>${faqHtml(g.faq)}
${shareRow(`${SITE.url}/guides/${g.slug}/`, g.title)}</article></div>`,
  }));
}

// ── About ──
write("about/index.html", layout({
  title: "About",
  description: "About VibeThinking: an independent, plain-English guide to frontier, proprietary, open-weight and open-source AI models.",
  pathname: "/about/",
  current: "/about/",
  body: `<div class="wrap"><article class="article" style="padding-top:24px"><h1>About VibeThinking</h1>
<p>VibeThinking is an independent guide to AI models. We explain what each model is, who made it, how open it really is, and what it's good for, without the hype.</p>
<h2>How we collect data</h2><p>Every spec comes from the developer's own announcement, model card or documentation, and each model page links to its source with the date we last checked it. Where a developer hasn't published a figure (parameter counts for most closed models, for example), we say so rather than guess.</p>
<h2>How we classify models</h2><p><b>Frontier</b>: the flagship closed models from Anthropic, Google, OpenAI and xAI. <b>Proprietary</b>: closed models from every other company. <b>Open-weight</b>: downloadable weights, training data not released. <b>Open-source</b>: weights, data and code all public under an open licence. Each model is classified by how <i>it</i> is released, so one company can appear in several categories. <a href="/guides/frontier-vs-open-weight-vs-open-source/">Read the full explanation.</a></p>
<h2>Which models we include</h2><p>We keep the list short on purpose: a model is listed only if people actually use it, and we show the newest version of each. <a href="/how-we-choose-models/">Read how we choose models.</a></p>
<h2>Spotted an error?</h2><p>Tell us on the <a href="/support/">support page</a> and we'll fix it.</p>
<h2>Disclaimer</h2><p>${DISCLAIMER}</p>
<h2>Acquisition</h2><p>The vibethinking.me domain and this site are available for acquisition. <button class="linklike" type="button" data-open-offer>Make an offer</button>.</p>
</article></div>`,
}));

// ── How we choose models ──
write("how-we-choose-models/index.html", layout({
  title: "How We Choose Which AI Models to List",
  description: "Our rules for which AI models appear on VibeThinking: only models in real use, newest versions only, facts checked against the developer's own sources.",
  pathname: "/how-we-choose-models/",
  current: "/how-we-choose-models/",
  jsonld: [breadcrumbLd([["Home", "/"], ["How we choose models", "/how-we-choose-models/"]])],
  body: `<div class="wrap"><article class="article" style="padding-top:24px">
<h1>How we choose models</h1>
<p class="lede">We keep this list short on purpose. Here's what gets a model in, what keeps one out, and how we keep the facts right.</p>

<h2>What gets a model on the list</h2>
<p>A model has to be <b>in real use</b>. It needs at least one of these:</p>
<ul>
<li><b>Available on major platforms</b>, such as AWS, Microsoft Azure, Google Cloud, OpenRouter or Ollama.</li>
<li><b>Used in real products</b>, or by well-known companies.</li>
<li><b>Tested or covered independently</b> by major tech press or testers, not just announced by the company itself.</li>
</ul>
<p>It must also come from a real organisation (a company, lab, university or government programme) and have an official announcement or model card we can check facts against.</p>

<h2>What we leave out</h2>
<ul>
<li><b>Models nobody seems to use yet</b>, however big the launch event. They can join once they're in use.</li>
<li><b>One-off adaptations</b>: copies of another model tweaked for a single job, of which there are thousands.</li>
<li><b>Apps and chatbots.</b> We list the model behind them, not the app.</li>
<li><b>Claims we can't check.</b> If the key facts aren't published, we wait.</li>
</ul>

<h2>Keeping the list short</h2>
<ul>
<li><b>Newest version only.</b> When a new version arrives, it replaces the old one in the list. Older versions keep their page so links still work.</li>
<li><b>One entry per family</b> where possible, with the sizes listed inside.</li>
<li><b>Roughly 30 to 40 models in all.</b> We'd rather cover fewer models well.</li>
</ul>

<h2>What we cover</h2>
<p>Today we cover <b>language models</b> (the AI behind chatbots and assistants). We plan to add voice, image and video models later, under the same rules.</p>

<h2>How we check the facts</h2>
<ul>
<li>Every fact comes from the developer's own announcement, model card or documentation.</li>
<li>Each model page links to its source and shows the date we last checked it.</li>
<li>If a developer hasn't published something, we say "not disclosed" rather than guess.</li>
<li>We report what developers say and what anyone can check. We don't take sides in disputes.</li>
</ul>

<h2>Borderline cases</h2>
<p>Some models are hard to call. The final decision is the editor's, and we re-check borderline models from time to time. A model can leave the list if it falls out of use.</p>

<h2>Suggest a model</h2>
<p>Think we're missing one that meets these rules? <a href="/support/">Tell us on the support page</a>, ideally with a link showing where it's being used.</p>

<div class="callout"><b>Disclaimer</b><p>${DISCLAIMER}</p></div>
</article></div>`,
}));

// ── Support ──
write("support/index.html", layout({
  title: "Support",
  description: "Contact VibeThinking: report a mistake, suggest a model to add, or ask a question.",
  pathname: "/support/",
  current: "/support/",
  jsonld: [breadcrumbLd([["Home", "/"], ["Support", "/support/"]])],
  body: `<div class="wrap"><div class="article" style="padding-top:24px">
<h1>Support</h1>
<p class="lede">Found a wrong spec, want a model added, or have a question? Send us a message and we'll reply by email.</p>
<p class="note">Suggesting a model? Please read <a href="/how-we-choose-models/">how we choose models</a> first. We only list models that are in real use.</p>
<div class="card form-card">${contactForm("support")}</div>
<p class="muted small" style="margin-top:18px">${DISCLAIMER}</p>
<p class="muted small">Interested in buying the site instead? <button class="linklike" type="button" data-open-offer>Make an offer</button>.</p>
</div></div>`,
}));

// ── 404 ──
write("404.html", layout({
  title: "Page not found",
  description: "Page not found.",
  pathname: "/404.html",
  body: `<div class="wrap" style="padding:80px 22px"><h1>Page not found</h1><p class="lede">That page doesn't exist, or the model may have been renamed.</p><p><a class="btn primary" href="/models/">Browse all models</a></p></div>`,
}));

// ── sitemap + robots ──
const urls = pages.filter((p) => p !== "404.html").map((p) => "/" + p.replace(/index\.html$/, ""));
fs.writeFileSync(path.join(OUT, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${SITE.url}${u}</loc><lastmod>${SITE.updated}</lastmod></url>`).join("\n")}\n</urlset>\n`);
// Old model addresses → their family page, so shared links keep working.
const REDIRECTS = {
  "claude-fable-5-2": "claude", "claude-opus-5-5": "claude", "claude-sonnet-5-5": "claude", "claude-haiku-5-5": "claude",
  "gpt-5": "gpt", "gemini-3-pro": "gemini", "gpt-6": "gpt", "gemini-4": "gemini", "grok-4": "grok", "llama-4-maverick": "llama", "llama-4-scout": "llama",
  "amazon-nova-pro": "amazon-nova", "mistral-medium-3": "mistral-medium", "llama-4": "llama", "deepseek-r1": "deepseek", "deepseek-v3": "deepseek", "qwen3-235b-a22b": "qwen", "kimi-k2": "kimi", "glm-4-5": "glm", "gemma-3-27b": "gemma", "mistral-small-3-1": "mistral-small", "phi-4": "phi", "olmo-2-32b": "olmo", "smollm3-3b": "smollm", "pythia-12b": "pythia", "gpt-oss-120b": "gpt-oss", "gpt-oss-20b": "gpt-oss", "sarvam-105b": "sarvam", "sarvam-30b": "sarvam",
};
fs.writeFileSync(path.join(OUT, "_redirects"), ["/glossary/ /guides/glossary/ 301", "/glossary /guides/glossary/ 301", ...Object.entries(REDIRECTS).map(([a, b]) => `/models/${a}/ /models/${b}/ 301\n/models/${a} /models/${b}/ 301`)].join("\n") + "\n");
fs.writeFileSync(path.join(OUT, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${SITE.url}/sitemap.xml\n`);

// ── llms.txt: a plain summary of the site for AI search tools (llmstxt.org format) ──
const llms = [
  `# ${SITE.name}`,
  ``,
  `> ${SITE.description}`,
  ``,
  `Independent, plain-English guide to AI language models (LLMs). Every model is sorted by how open it is: frontier (flagship closed models from Anthropic, Google, OpenAI and xAI), proprietary (closed models from other companies), open-weight (downloadable weights, training data not released) and open-source (weights, training data and code all released). Every model page names the company, its country and official website, and links to the developer's own source with the date we last checked it. Data last reviewed ${SITE.updated}.`,
  ``,
  `## Key pages`,
  `- [All models](${SITE.url}/models/): searchable directory of every model we track`,
  `- [Choose a model](${SITE.url}/choose/): best models for common use cases, and side-by-side comparison`,
  `- [Companies](${SITE.url}/companies/): who makes each model`,
  `- [Countries](${SITE.url}/countries/): models by country of origin`,
  `- [Glossary](${SITE.url}/guides/glossary/): plain-English definitions of AI terms`,
  `- [How we choose models](${SITE.url}/how-we-choose-models/): inclusion rules and how facts are checked`,
  ``,
  `## Guides`,
  ...GUIDES.map((g) => `- [${g.title}](${SITE.url}/guides/${g.slug}/): ${g.description}`),
  ``,
  `## Models`,
  ...byReleased.map((m) => `- [${m.name}](${SITE.url}/models/${m.slug}/): ${TYPES[m.type].label} model by ${m.developer} (${m.country})${m.released ? `, released ${m.released}` : ""}. ${m.license}.`),
  ``,
  `## Companies`,
  ...companyList.map((c) => `- [${c.name}](${SITE.url}/companies/${c.id}/): ${c.country}. ${c.about}`),
  ``,
  `## Optional`,
  `- [About](${SITE.url}/about/)`,
  `- [Support](${SITE.url}/support/): report an error or suggest a model`,
  ``,
  `Disclaimer: ${DISCLAIMER}`,
  ``,
].join("\n");
fs.writeFileSync(path.join(OUT, "llms.txt"), llms);

// ── search-facts.txt: one compact line per family, read by the site search (worker/)
// so questions that compare models ("cheapest", "longest context") see every model.
const facts = [`VibeThinking fact sheet (data last reviewed ${SITE.updated}). VibeThinking covers exactly ${MODELS.length} model families from ${new Set(MODELS.map((m) => m.company)).size} companies (the list is deliberately short: only models in real use). Prices are per million input / output tokens through the maker's API; open-weight and open-source models are free to download and run on your own hardware.`,
  ...MODELS.map((m) => [
    `${m.name} (${TYPES[m.type].long.replace(/ models$/, "")}, by ${m.developer || m.company}) ${SITE.url}/models/${m.slug}/`,
    m.pricing ? `Price: ${m.pricing}` : "Price: free to download (you pay for your own hardware or a hosting provider)",
    `Context: ${m.context}`, `Licence: ${m.license}`, m.params ? `Size: ${m.params}` : "",
    (m.tiers || []).length ? `Versions: ${m.tiers.map((t) => `${t.name} (${t.for}${t.detail ? "; " + t.detail : ""})`).join("; ")}` : "",
    m.bestFor ? `Best for: ${[].concat(m.bestFor).join(", ")}` : "",
  ].filter(Boolean).join(" | ")),
  "RECOMMENDED MODELS BY USE CASE (from the Choose a model page, " + SITE.url + "/choose/; use these for 'best model for...' and beginner questions):",
  // Kept short: Cloudflare AI Search refuses a question over 16 KB including this sheet.
  ...USECASES.map((u) => `${u.title}: ${u.picks.map((p) => `${MODELS.find((m) => m.slug === p.m).name} (${p.v})`).join(", ")}${u.open ? `; free to download: ${u.open.map((p) => `${MODELS.find((m) => m.slug === p.m).name} (${p.v})`).join(", ")}` : ""}`)].join("\n");
if (Buffer.byteLength(facts) > 12000) { console.error(`\nThe site was NOT built: search-facts.txt is ${Buffer.byteLength(facts)} bytes; keep it under 12000 (AI Search's 16 KB limit includes the instructions).\n`); process.exit(1); }
fs.writeFileSync(path.join(OUT, "search-facts.txt"), facts + "\n");

console.log(`Built ${pages.length} pages + sitemap.xml + robots.txt + llms.txt → dist/`);

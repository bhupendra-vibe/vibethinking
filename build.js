// Vibe Thinking static site builder. No dependencies.
// Usage: node build.js   → writes the site into ./dist
const fs = require("fs");
const path = require("path");
const MODELS = require("./data/models.js");

const SITE = {
  name: "Vibe Thinking",
  url: "https://vibethinking.me",
  tagline: "The plain-English guide to AI models",
  description:
    "Compare frontier, open-weight and open-source AI models in plain English: specs, licences, context windows, prices and which one to use.",
  updated: "2026-12-20",
  // Form delivery: Web3Forms access key. It routes messages to the owner's
  // inbox WITHOUT the address ever appearing in the site or this repo.
  // Set WEB3FORMS_KEY as an environment variable in Cloudflare Pages
  // (Settings → Variables and secrets). Never put an email address here.
  formsKey: process.env.WEB3FORMS_KEY || "",
};

// Shared form markup. kind = "support" | "offer"
function contactForm(kind) {
  const offer = kind === "offer";
  return `<form class="vt-form" data-kind="${kind}" novalidate>
  <label><span>Your email <span class="muted small">(so we can reply)</span></span><input type="email" name="email" required autocomplete="email" maxlength="200"></label>
  ${offer
    ? `<label><span>Your name <span class="muted small">(optional)</span></span><input type="text" name="name" autocomplete="name" maxlength="120"></label>
  <label><span>Your offer (USD)</span><input type="text" name="quote" required inputmode="decimal" placeholder="e.g. 2,500" maxlength="40"></label>
  <label><span>Comment</span><textarea name="message" rows="4" maxlength="4000" placeholder="Anything you'd like us to know: timeline, plans for the site, questions…"></textarea></label>`
    : `<label><span>Subject</span><input type="text" name="subject" required maxlength="150"></label>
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
    long: "Frontier (closed) models",
    slug: "frontier-models",
    blurb: "The most capable models from the big labs. You reach them only through an app or API: the weights stay private.",
    points: ["Top of the leaderboards", "Pay per use, no hardware needed", "Weights, data and recipe are secret"],
  },
  "open-weight": {
    label: "Open-weight",
    long: "Open-weight models",
    slug: "open-weight-models",
    blurb: "You can download the trained weights and run or fine-tune them yourself, but the training data and full recipe are not published.",
    points: ["Run on your own hardware", "Fine-tune for your use case", "Licence terms vary: always check"],
  },
  "open-source": {
    label: "Open-source",
    long: "Open-source models",
    slug: "open-source-models",
    blurb: "Fully open: weights, training data and training code are all public under an open licence, so anyone can study or rebuild them.",
    points: ["Fully reproducible", "Auditable training data", "Best for research and trust"],
  },
};

// ── helpers ──
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const badge = (t) => `<span class="badge ${t}">${TYPES[t].label}</span>`;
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

function layout({ title, description, pathname, body, jsonld = [], current = "", scripts = "" }) {
  const canonical = SITE.url + pathname;
  const fullTitle = pathname === "/" ? `${SITE.name}: ${SITE.tagline}` : `${title} | ${SITE.name}`;
  const nav = [["/models/", "Models"], ["/compare/", "Compare"], ["/guides/", "Guides"], ["/about/", "About"], ["/support/", "Support"]];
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
<meta name="twitter:card" content="summary">
<meta name="theme-color" content="#0b0d12">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/assets/style.css">
${jsonld.map((j) => `<script type="application/ld+json">${JSON.stringify(j)}</script>`).join("\n")}
</head>
<body data-forms-key="${esc(SITE.formsKey)}">
<header class="site-header"><div class="wrap">
  <a class="logo" href="/">Vibe<span>Thinking</span></a>
  <div class="head-right">
    <button class="sale-tab" type="button" data-open-offer>For sale</button>
    <button class="nav-toggle" aria-expanded="false" aria-label="Menu">Menu</button>
    <nav class="nav">${nav.map(([h, l]) => `<a href="${h}"${current === h ? ' aria-current="page"' : ""}>${l}</a>`).join("")}</nav>
  </div>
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
    <div><a class="logo" href="/">Vibe<span>Thinking</span></a><p>${SITE.tagline}. Independent, no hype, updated as models ship.</p><p class="small">Data last reviewed ${fmtDate(SITE.updated)}.</p></div>
    <div><h4>Models</h4>${Object.entries(TYPES).map(([, t]) => `<a href="/${t.slug}/">${t.long}</a>`).join("")}<a href="/models/">All models</a></div>
    <div><h4>Guides</h4>${GUIDES.map((g) => `<a href="/guides/${g.slug}/">${esc(g.short)}</a>`).join("")}</div>
    <div><h4>Site</h4><a href="/compare/">Compare models</a><a href="/about/">About</a><a href="/support/">Support</a></div>
  </div>
  <div class="acquire"><span><b>Interested in acquiring vibethinking.me?</b> The domain and site are available.</span><button class="btn" type="button" data-open-offer>Make an offer</button></div>
  <p class="small" style="margin-top:22px">© ${new Date(SITE.updated).getFullYear()} ${SITE.name}. Model names and trademarks belong to their owners. Specs come from each developer's own announcements: check the source link before relying on them.</p>
</div></footer>
<script>${scripts}</script>
<script src="/assets/app.js" defer></script>
</body>
</html>`;
}

function modelCard(m) {
  return `<a class="card model-card" href="/models/${m.slug}/">
  <div class="top"><span class="dev">${esc(m.developer)}</span>${badge(m.type)}</div>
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
    short: "Frontier vs open-weight vs open-source",
    title: "Frontier vs Open-Weight vs Open-Source AI Models: What's the Difference?",
    description: "A plain-English explanation of frontier, open-weight and open-source AI models: what each term means, the trade-offs, and how to choose.",
    body: () => `
<p>People use "open" loosely when they talk about AI models. A model whose weights you can download is not necessarily open-source, and "frontier" says nothing about licensing. This guide sorts out the three terms you will see most often.</p>
<div class="toc"><b>On this page</b><ol><li><a href="#frontier">Frontier (closed) models</a></li><li><a href="#open-weight">Open-weight models</a></li><li><a href="#open-source">Open-source models</a></li><li><a href="#table">Side-by-side table</a></li><li><a href="#choose">Which should you use?</a></li></ol></div>
<h2 id="frontier">1. Frontier (closed) models</h2>
<p><b>Frontier</b> means the leading edge of capability: the most powerful models available at any moment. Today almost all of them are <b>closed</b>. You can use them through an app (ChatGPT, Claude, Gemini) or a paid API, but the company keeps the model weights, the training data and the method private.</p>
<p><b>Pros:</b> the best quality, nothing to install, constant upgrades. <b>Cons:</b> you pay per use, your data goes to the provider, and the model can change or be retired on the provider's schedule.</p>
<p>Examples: ${MODELS.filter((m) => m.type === "frontier").slice(0, 5).map((m) => `<a href="/models/${m.slug}/">${esc(m.name)}</a>`).join(", ")}.</p>
<h2 id="open-weight">2. Open-weight models</h2>
<p>An <b>open-weight</b> model publishes its trained <i>weights</i>: the billions of numbers that make up the model. You can download them, run the model on your own hardware and fine-tune it. What you usually <i>don't</i> get is the training data or the full recipe, so you can't rebuild it from scratch or fully audit what it learned.</p>
<p>Licences vary a lot. Some are truly permissive (Apache 2.0, MIT). Others, like Meta's Llama licence or Google's Gemma terms, add usage rules or limits for very large companies. Always read the licence before you ship a product on one.</p>
<p>Examples: ${MODELS.filter((m) => m.type === "open-weight").slice(0, 6).map((m) => `<a href="/models/${m.slug}/">${esc(m.name)}</a>`).join(", ")}.</p>
<h2 id="open-source">3. Open-source models</h2>
<p>A truly <b>open-source</b> model releases everything needed to study and reproduce it: weights, training data, training code and usually intermediate checkpoints, under an open licence. This matches the Open Source Initiative's <i>Open Source AI Definition</i> (2024), which asks for enough information about the training data for a skilled person to rebuild a substantially equivalent system.</p>
<p>Fully open models are rarer and usually a step behind the frontier, but they are invaluable for research, safety work and organisations that need to audit exactly what went into a model.</p>
<p>Examples: ${MODELS.filter((m) => m.type === "open-source").map((m) => `<a href="/models/${m.slug}/">${esc(m.name)}</a>`).join(", ")}.</p>
<h2 id="table">Side-by-side</h2>
<div class="table-wrap"><table>
<thead><tr><th></th><th>Frontier (closed)</th><th>Open-weight</th><th>Open-source</th></tr></thead>
<tbody>
<tr><td>Download the weights?</td><td>No</td><td>Yes</td><td>Yes</td></tr>
<tr><td>Training data public?</td><td>No</td><td>No (usually)</td><td>Yes</td></tr>
<tr><td>Training code public?</td><td>No</td><td>Sometimes</td><td>Yes</td></tr>
<tr><td>Run offline / privately?</td><td>No</td><td>Yes</td><td>Yes</td></tr>
<tr><td>Fine-tune freely?</td><td>Limited, via the vendor</td><td>Yes, within licence terms</td><td>Yes</td></tr>
<tr><td>Typical capability</td><td>Highest</td><td>Close behind</td><td>Further behind, closing</td></tr>
<tr><td>Cost model</td><td>Pay per token</td><td>Your own hardware or a host</td><td>Your own hardware or a host</td></tr>
</tbody></table></div>
<h2 id="choose">Which should you use?</h2>
<ul>
<li><b>You want the best answers with no setup:</b> a frontier model through its app or API.</li>
<li><b>You need privacy, offline use or predictable costs at scale:</b> an open-weight model you host yourself.</li>
<li><b>You need to audit or reproduce training, or you're doing research:</b> a fully open-source model.</li>
</ul>
<p>Still unsure? <a href="/compare/">Compare models side by side</a> or browse the <a href="/models/">full directory</a>.</p>`,
    faq: [
      ["Is an open-weight model the same as open-source?", "No. Open-weight means the trained weights can be downloaded. Open-source, in the strict sense, also requires the training data, code and recipe to be public under an open licence."],
      ["What does 'frontier model' mean?", "A frontier model is one of the most capable AI models available at a given time, usually built by a large lab and served through an API or app rather than released for download."],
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
<tr><td>Any recent laptop (8–16 GB)</td><td><a href="/models/smollm3-3b/">SmolLM3 3B</a>, <a href="/models/gpt-oss-20b/">gpt-oss-20b</a> (16 GB), small Qwen3 and Gemma 3 sizes</td></tr>
<tr><td>Gaming GPU (24 GB) or Mac with 32 GB+</td><td><a href="/models/mistral-small-3-1/">Mistral Small 3.1</a>, <a href="/models/gemma-3-27b/">Gemma 3 27B</a>, <a href="/models/phi-4/">Phi-4</a></td></tr>
<tr><td>Single 80 GB data-centre GPU</td><td><a href="/models/gpt-oss-120b/">gpt-oss-120b</a>, <a href="/models/llama-4-scout/">Llama 4 Scout</a> (quantised)</td></tr>
<tr><td>Multi-GPU server</td><td><a href="/models/deepseek-r1/">DeepSeek-R1</a>, <a href="/models/kimi-k2/">Kimi K2</a>, <a href="/models/qwen3-235b-a22b/">Qwen3-235B</a></td></tr>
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
<p>Complex reasoning, long agentic tasks and tricky code favour top frontier models such as <a href="/models/claude-opus-5-5/">Claude Opus 5.5</a> or <a href="/models/claude-fable-5-2/">Claude Fable 5.2</a>. Simple classification or extraction runs fine on small, cheap models like <a href="/models/claude-haiku-5-5/">Claude Haiku 5.5</a> or a local open-weight model.</p>
<h2>2. What's your budget at scale?</h2>
<p>API prices are quoted per million tokens, and output tokens usually cost several times more than input. Multiply by your expected volume. At high volume, self-hosting an open-weight model can be cheaper.</p>
<h2>3. How much text must it read at once?</h2>
<p>The <b>context window</b> limits how much the model can take in at a time. Current Claude models and Gemini 3 Pro accept about 1M tokens; <a href="/models/llama-4-scout/">Llama 4 Scout</a> advertises 10M.</p>
<h2>4. Can your data leave your servers?</h2>
<p>If not, pick an open-weight or open-source model and run it in your own infrastructure.</p>
<h2>5. What does the licence allow?</h2>
<p>Apache 2.0 and MIT are the most permissive. Custom licences (Llama, Gemma) add conditions. Proprietary APIs have terms of service instead.</p>
<h2>6. How fast must it respond?</h2>
<p>Smaller models and mixture-of-experts designs respond faster. Reasoning ("thinking") models are slower but more accurate on hard problems.</p>
<h2>Quick picks</h2>
<div class="table-wrap"><table><thead><tr><th>Use case</th><th>Closed pick</th><th>Open pick</th></tr></thead><tbody>
<tr><td>Coding agent</td><td><a href="/models/claude-opus-5-5/">Claude Opus 5.5</a></td><td><a href="/models/kimi-k2/">Kimi K2</a>, <a href="/models/glm-4-5/">GLM-4.5</a></td></tr>
<tr><td>Everyday assistant</td><td><a href="/models/claude-sonnet-5-5/">Claude Sonnet 5.5</a>, <a href="/models/gpt-5/">GPT-5</a></td><td><a href="/models/qwen3-235b-a22b/">Qwen3-235B</a></td></tr>
<tr><td>Video / audio input</td><td><a href="/models/gemini-3-pro/">Gemini 3 Pro</a></td><td><a href="/models/gemma-3-27b/">Gemma 3</a> (images)</td></tr>
<tr><td>On a laptop, offline</td><td>n/a</td><td><a href="/models/gpt-oss-20b/">gpt-oss-20b</a>, <a href="/models/smollm3-3b/">SmolLM3</a></td></tr>
<tr><td>High-volume, cheap</td><td><a href="/models/claude-haiku-5-5/">Claude Haiku 5.5</a></td><td><a href="/models/mistral-small-3-1/">Mistral Small 3.1</a></td></tr>
<tr><td>Research / auditability</td><td>n/a</td><td><a href="/models/olmo-2-32b/">OLMo 2 32B</a></td></tr>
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
fs.writeFileSync(path.join(OUT, "favicon.svg"),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#0b0d12"/><path d="M14 18l18 30 18-30" fill="none" stroke="#7c9cff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg>`);
const modelsJs = `window.MODELS=${JSON.stringify(MODELS)};`;

// ── Home ──
const count = (t) => MODELS.filter((m) => m.type === t).length;
write("index.html", layout({
  title: SITE.name,
  description: SITE.description,
  pathname: "/",
  jsonld: [{ "@context": "https://schema.org", "@type": "WebSite", name: SITE.name, url: SITE.url, description: SITE.description }],
  body: `
<section class="hero"><div class="wrap">
  <p class="eyebrow">AI model guide · updated ${fmtDate(SITE.updated)}</p>
  <h1>Every major AI model,<br>explained in plain English.</h1>
  <p class="lede">Frontier, open-weight or open-source? Compare specs, licences, context windows and prices, and find the right model for your project in minutes.</p>
  <div class="cta"><a class="btn primary" href="/models/">Browse all models</a><a class="btn" href="/guides/frontier-vs-open-weight-vs-open-source/">What do the labels mean?</a></div>
  <div class="stats"><div><b>${MODELS.length}</b><span>models tracked</span></div><div><b>${new Set(MODELS.map((m) => m.developer)).size}</b><span>developers</span></div><div><b>3</b><span>categories</span></div></div>
</div></section>
<div class="wrap">
<section class="block"><h2>Three kinds of AI model</h2>
<div class="grid three">${Object.entries(TYPES).map(([k, t]) => `<a class="card type-card" data-type="${k}" href="/${t.slug}/">${badge(k)}<h3>${t.long}</h3><p>${t.blurb}</p><ul>${t.points.map((p) => `<li>${p}</li>`).join("")}</ul><p style="margin-top:14px;color:var(--accent)">${count(k)} models →</p></a>`).join("")}</div>
</section>
${Object.entries(TYPES).map(([k, t]) => `<section class="block"><div class="section-head"><h2>${t.long}</h2><a href="/${t.slug}/">See all ${t.label.toLowerCase()} →</a></div>
<div class="grid three">${byReleased.filter((m) => m.type === k).slice(0, 3).map(modelCard).join("")}</div></section>`).join("")}
<section class="block"><h2>Guides</h2><div class="grid three">${GUIDES.map((g) => `<a class="card" href="/guides/${g.slug}/"><span class="eyebrow">Guide</span><h3>${esc(g.short)}</h3><p>${esc(g.description)}</p></a>`).join("")}</div></section>
</div>`,
}));

// ── Directory ──
write("models/index.html", layout({
  title: "All AI Models: Directory and Specs",
  description: `Searchable directory of ${MODELS.length} AI models: frontier, open-weight and open-source. Filter by type and developer; sort by context window or release date.`,
  pathname: "/models/",
  current: "/models/",
  scripts: modelsJs,
  jsonld: [breadcrumbLd([["Home", "/"], ["Models", "/models/"]]), {
    "@context": "https://schema.org", "@type": "ItemList", name: "AI models",
    itemListElement: MODELS.map((m, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITE.url}/models/${m.slug}/`, name: m.name })),
  }],
  body: `<div class="wrap" style="padding-top:40px">
<h1>AI model directory</h1>
<p class="lede">Search and filter every model we track. Click a column to sort, or a model to read its full profile.</p>
<div class="toolbar">
  <input id="q" type="search" placeholder="Search models, developers, licences, use cases…" aria-label="Search models">
  <div class="seg" role="group" aria-label="Filter by type"><button data-type="all">All</button><button data-type="frontier">Frontier</button><button data-type="open-weight">Open-weight</button><button data-type="open-source">Open-source</button></div>
  <select id="dev" aria-label="Filter by developer"><option value="">All developers</option></select>
</div>
<p class="muted small" id="count"></p>
<div class="table-wrap"><table>
<thead><tr><th data-sort="name">Model</th><th data-sort="developer">Developer</th><th data-sort="type">Type</th><th>Parameters</th><th data-sort="context">Context</th><th data-sort="license">Licence</th><th data-sort="released">Released</th></tr></thead>
<tbody id="model-rows">${byReleased.map((m) => `<tr><td><a href="/models/${m.slug}/">${esc(m.name)}</a></td><td>${esc(m.developer)}</td><td>${badge(m.type)}</td><td>${esc(m.params)}</td><td>${esc(m.context)}</td><td>${esc(m.license)}</td><td>${esc(m.released || "—")}</td></tr>`).join("")}</tbody>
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
<p class="note" style="margin-top:30px">Not sure how this differs from the other categories? Read <a href="/guides/frontier-vs-open-weight-vs-open-source/">frontier vs open-weight vs open-source</a>.</p>
</div>`,
  }));
}

// ── Model pages ──
for (const m of MODELS) {
  const t = TYPES[m.type];
  const runAns = m.type === "frontier"
    ? `No. ${m.name} is a closed model, so its weights are not released. You can use it through ${(m.access || []).join(", ")}.`
    : `Yes. ${m.name}'s weights can be downloaded. ${m.runLocal || ""}`.trim();
  const openAns = m.type === "open-source"
    ? `Yes. ${m.name} is fully open: ${(m.openArtifacts || []).join(", ").toLowerCase()} are public under the ${m.license} licence.`
    : m.type === "open-weight"
      ? `${m.name} is open-weight, not fully open-source. Its weights are downloadable under the ${m.license} licence, but the full training data is not published.`
      : `No. ${m.name} is a proprietary model from ${m.developer}.`;
  const qa = [
    [`Is ${m.name} open source?`, openAns],
    [`What is the context window of ${m.name}?`, `${m.name} supports a context window of ${m.context}${m.maxOutput ? `, with up to ${m.maxOutput} of output` : ""}.`],
    [`Can I run ${m.name} locally?`, runAns],
    [`Who made ${m.name}?`, `${m.name} was developed by ${m.developer}${m.released ? ` and released in ${fmtDate(m.released)}` : ""}.`],
  ];
  if (m.pricing) qa.push([`How much does ${m.name} cost?`, `${m.name} is priced at ${m.pricing} through the developer's API.`]);
  const related = MODELS.filter((x) => x.slug !== m.slug && (x.developer === m.developer || x.type === m.type))
    .sort((a, b) => (b.developer === m.developer) - (a.developer === m.developer)).slice(0, 3);
  const spec = [
    ["Developer", m.developer], ["Type", badge(m.type)], ["Released", fmtDate(m.released)], ["Parameters", m.params],
    ["Architecture", m.architecture], ["Context window", m.context], ["Max output", m.maxOutput],
    ["Licence", m.license], ["API price", m.pricing],
  ].filter(([, v]) => v);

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
        author: { "@type": "Organization", name: m.developer }, ...(m.released ? { datePublished: m.released } : {}),
        license: m.license, description: m.summary, url: `${SITE.url}/models/${m.slug}/`,
      },
    ],
    body: `<div class="wrap">
<p class="crumbs"><a href="/">Home</a> / <a href="/models/">Models</a> / ${esc(m.name)}</p>
<div class="model-head"><div class="meta">${badge(m.type)}<span class="muted">${esc(m.developer)}${m.released ? ` · ${fmtDate(m.released)}` : ""}</span></div>
<h1>${esc(m.name)}</h1><p class="lede">${esc(m.summary)}</p></div>
<div class="layout"><article>
<h2>What it's good for</h2><p>${(m.bestFor || []).map((b) => `<span class="chip">${esc(b)}</span>`).join("")}</p>
<h2>How to use it</h2><p>${(m.access || []).map((a) => `<span class="chip">${esc(a)}</span>`).join("")}</p>
${m.runLocal ? `<p><b>Running it yourself:</b> ${esc(m.runLocal)}</p>` : `<p class="muted">${esc(m.name)} is closed: it's available only through the services above, not as a download.</p>`}
${m.openArtifacts ? `<h2>What's released</h2><p>${m.openArtifacts.map((a) => `<span class="chip">✓ ${esc(a)}</span>`).join("")}</p>` : ""}
<h2>What "${t.label}" means</h2><p>${t.blurb} <a href="/guides/frontier-vs-open-weight-vs-open-source/">Learn more →</a></p>
<h2>Inputs and outputs</h2><p>${(m.modalities || []).map((a) => `<span class="chip">${esc(a)}</span>`).join("")}</p>
<h2>FAQ</h2>${faqHtml(qa)}
<p class="note" style="margin-top:26px">Source: <a href="${esc(m.sourceUrl)}" rel="nofollow noopener" target="_blank">${esc(m.developer)}</a>. Last checked ${fmtDate(m.verified)}. Specs can change: confirm with the developer before relying on them.</p>
<h2>Related models</h2><div class="grid three">${related.map(modelCard).join("")}</div>
<p style="margin-top:24px"><a class="btn" href="/compare/?m=${m.slug}${related[0] ? "," + related[0].slug : ""}">Compare ${esc(m.name)} with others →</a></p>
</article>
<aside class="specs">${spec.map(([k, v]) => `<div><span>${k}</span><span>${k === "Type" ? v : esc(v)}</span></div>`).join("")}</aside>
</div></div>`,
  }));
}

// ── Compare ──
write("compare/index.html", layout({
  title: "Compare AI Models Side by Side",
  description: "Compare up to three AI models side by side: parameters, context window, licence, price, openness and whether you can run them yourself.",
  pathname: "/compare/",
  current: "/compare/",
  scripts: modelsJs,
  jsonld: [breadcrumbLd([["Home", "/"], ["Compare", "/compare/"]])],
  body: `<div class="wrap" style="padding-top:40px"><h1>Compare AI models</h1>
<p class="lede">Pick up to three models. The link updates as you go, so you can share the comparison.</p>
<div class="compare-pickers"><select aria-label="Model 1"></select><select aria-label="Model 2"></select><select aria-label="Model 3"></select></div>
<div id="compare-out"></div></div>`,
}));

// ── Guides index + pages ──
write("guides/index.html", layout({
  title: "AI Model Guides",
  description: "Plain-English guides to AI models: open vs closed, running models locally, and choosing the right model.",
  pathname: "/guides/",
  current: "/guides/",
  body: `<div class="wrap" style="padding-top:40px"><h1>Guides</h1><p class="lede">Short, practical explainers. No jargon without a definition.</p>
<div class="grid three" style="margin-top:28px">${GUIDES.map((g) => `<a class="card" href="/guides/${g.slug}/"><span class="eyebrow">Guide</span><h3>${esc(g.short)}</h3><p>${esc(g.description)}</p></a>`).join("")}</div></div>`,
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
<article class="article"><p class="eyebrow">Guide · updated ${fmtDate(SITE.updated)}</p><h1>${esc(g.title)}</h1>${g.body()}
<h2>FAQ</h2>${faqHtml(g.faq)}</article></div>`,
  }));
}

// ── About ──
write("about/index.html", layout({
  title: "About",
  description: "About Vibe Thinking: an independent, plain-English guide to frontier, open-weight and open-source AI models.",
  pathname: "/about/",
  current: "/about/",
  body: `<div class="wrap"><article class="article" style="padding-top:40px"><h1>About Vibe Thinking</h1>
<p>Vibe Thinking is an independent guide to AI models. We explain what each model is, who made it, how open it really is, and what it's good for, without the hype.</p>
<h2>How we collect data</h2><p>Every spec comes from the developer's own announcement, model card or documentation, and each model page links to its source with the date we last checked it. Where a developer hasn't published a figure (parameter counts for most closed models, for example), we say so rather than guess.</p>
<h2>How we classify models</h2><p><b>Frontier</b>: closed, top-capability models served only through an API or app. <b>Open-weight</b>: downloadable weights, training data not released. <b>Open-source</b>: weights, data and code all public under an open licence. <a href="/guides/frontier-vs-open-weight-vs-open-source/">Read the full explanation.</a></p>
<h2>Spotted an error?</h2><p>Tell us on the <a href="/support/">support page</a> and we'll fix it.</p>
<h2>Acquisition</h2><p>The vibethinking.me domain and this site are available for acquisition. <button class="linklike" type="button" data-open-offer>Make an offer</button>.</p>
</article></div>`,
}));

// ── Support ──
write("support/index.html", layout({
  title: "Support",
  description: "Contact Vibe Thinking: report a mistake, suggest a model to add, or ask a question.",
  pathname: "/support/",
  current: "/support/",
  jsonld: [breadcrumbLd([["Home", "/"], ["Support", "/support/"]])],
  body: `<div class="wrap"><div class="article" style="padding-top:40px">
<h1>Support</h1>
<p class="lede">Found a wrong spec, want a model added, or have a question? Send us a message and we'll reply by email.</p>
<div class="card form-card">${contactForm("support")}</div>
<p class="muted small" style="margin-top:18px">Interested in buying the site instead? <button class="linklike" type="button" data-open-offer>Make an offer</button>.</p>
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
fs.writeFileSync(path.join(OUT, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${SITE.url}/sitemap.xml\n`);

console.log(`Built ${pages.length} pages + sitemap.xml + robots.txt → dist/`);

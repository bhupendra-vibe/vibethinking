// AI Supremacy Across Countries: builds one HTML page per video frame (slide + build step).
// Run: node video/make.js   then   bash video/render.sh
// Every fact on screen carries its source. Edit SLIDES below to change the script.
const fs = require("fs");
const path = require("path");
const OUT = path.join(__dirname, "frames");
fs.mkdirSync(OUT, { recursive: true });

const FLAGS = {
  IN: `<svg viewBox="0 0 30 20"><rect width="30" height="20" fill="#fff"/><rect width="30" height="6.67" fill="#FF9933"/><rect y="13.33" width="30" height="6.67" fill="#138808"/><circle cx="15" cy="10" r="2.6" fill="none" stroke="#000080" stroke-width=".6"/></svg>`,
  UK: `<svg viewBox="0 0 60 30"><clipPath id="t"><path d="M30,15 h30 v15 z v15 h-30 z h-30 v-15 z v-15 h30 z"/></clipPath><path d="M0,0 v30 h60 v-30 z" fill="#012169"/><path d="M0,0 L60,30 M60,0 L0,30" stroke="#fff" stroke-width="6"/><path d="M0,0 L60,30 M60,0 L0,30" clip-path="url(#t)" stroke="#C8102E" stroke-width="4"/><path d="M30,0 v30 M0,15 h60" stroke="#fff" stroke-width="10"/><path d="M30,0 v30 M0,15 h60" stroke="#C8102E" stroke-width="6"/></svg>`,
  FR: `<svg viewBox="0 0 3 2"><rect width="1" height="2" fill="#002395"/><rect x="1" width="1" height="2" fill="#fff"/><rect x="2" width="1" height="2" fill="#ED2939"/></svg>`,
  CN: `<svg viewBox="0 0 30 20"><rect width="30" height="20" fill="#EE1C25"/><polygon fill="#FFFF00" points="5,2 6.2,5.6 10,5.6 6.9,7.8 8.1,11.4 5,9.2 1.9,11.4 3.1,7.8 0,5.6 3.8,5.6"/></svg>`,
  US: `<svg viewBox="0 0 38 20"><rect width="38" height="20" fill="#B22234"/>${[1, 3, 5, 7, 9, 11].map((i) => `<rect y="${(i * 20) / 13}" width="38" height="${20 / 13}" fill="#fff"/>`).join("")}<rect width="15.2" height="10.77" fill="#3C3B6E"/></svg>`,
};

const STANFORD = "Stanford AI Index 2026";
const SLIDES = [
  { id: "hook", steps: [2.6, 2.8], html: (k) => `
    <div class="center">
      <h1 class="huge">Who's winning<br><span class="grad">the AI race?</span></h1>
      <p class="sub ${k < 1 ? "hide" : ""}">5 countries · 20 AI models · <b>one clear leader</b></p>
    </div>` },
  { id: "title", steps: [3.2], html: () => `
    <div class="center">
      <p class="kicker">vibethinking.me presents</p>
      <h1 class="mega">AI SUPREMACY</h1>
      <p class="sub big">across countries · <b>2026</b></p>
    </div>` },
  { id: "method", steps: [5.5], html: () => `
    <div class="split">
      <div>
        <p class="kicker">How we rank</p>
        <h2>Ranked by AI models in real use, the ones we track.</h2>
        <p class="body">Then checked against public data from the <b>${STANFORD}</b> and official sources.</p>
        <p class="body muted">Fewest models first. The leader comes last.</p>
      </div>
      <img class="shot" src="../site-countries.png">
    </div>` },
  country({ code: "IN", rank: 5, name: "India", models: 1, list: "Sarvam (105B and 30B) · open-weight",
    facts: [
      ["38,000+", "GPUs in the government's shared IndiaAI compute pool", "Govt. of India (PIB), 2026"],
      ["22", "scheduled Indian languages covered by Sarvam, trained from scratch in India", "Sarvam AI, 2026"],
    ] }),
  country({ code: "UK", rank: 4, name: "United Kingdom", models: 2, list: "Gemini 4 · Gemma 3 · by Google DeepMind",
    facts: [
      ["London", "home of DeepMind, half of Google DeepMind, the lab behind Gemini", "Google DeepMind"],
      ["1 of 4", "frontier AI families (Gemini) is built partly in Britain", "vibethinking.me"],
    ] }),
  country({ code: "FR", rank: 3, name: "France", models: 3, list: "Mistral Medium 3 · Mistral Small 3.1 · SmolLM3 (Hugging Face)",
    facts: [
      ["€3 billion", "raised by Mistral AI at a ~$24B valuation, a record for a private European company", "Reuters via Euronews, Sep 2026"],
      ["$20.9B", "private AI investment in ALL of Europe in 2025", STANFORD],
    ] }),
  country({ code: "CN", rank: 2, name: "China", models: 5, list: "DeepSeek R1 & V3 · Qwen3 · Kimi K2 · GLM-4.5: every one open-weight",
    facts: [
      ["35", "notable AI models released in 2025", STANFORD],
      ["54%", "of the world's industrial robot installs (2024)", STANFORD],
      ["85", "AI supercomputers, the most of any country (2025)", STANFORD],
    ] }),
  country({ code: "US", rank: 1, name: "United States", models: 12, list: "All four frontier labs: Anthropic · Google · OpenAI · xAI, plus Meta, Microsoft, Amazon",
    facts: [
      ["59", "notable AI models released in 2025", STANFORD],
      ["$285.9B", "private AI investment in 2025: 23× China's $12.4B*", STANFORD],
      ["5,427", "data centres, more than 10× any other country", STANFORD],
    ],
    foot: "*Stanford notes China's figure likely understates state-backed funding." }),
  { id: "twist", steps: [2.4, 3.2, 3.6], html: (k) => `
    <div class="center">
      <h1 class="huge">So it's over?</h1>
      <div class="${k < 1 ? "hide" : ""}">
        <p class="sub">The gap between the best US and best Chinese model:</p>
        <p class="giant grad">2.7%</p>
        <p class="body muted">Arena score 1,503 vs 1,464 · March 2026 · ${STANFORD}</p>
      </div>
      <p class="sub ${k < 2 ? "hide" : ""}">Stanford: the gap has <b>“effectively closed.”</b></p>
    </div>` },
  { id: "cta", steps: [5], html: () => `
    <div class="split">
      <div>
        <p class="kicker">Explore every model, free</p>
        <h2 class="grad big2">vibethinking.me</h2>
        <p class="body">Plain-English guide to 20 AI models: who makes them, where, and how open they are.</p>
        <p class="body"><b>Which country surprised you?</b> Tell us in the comments.</p>
      </div>
      <img class="shot" src="../site-home.png">
    </div>` },
  { id: "sources", steps: [4], html: () => `
    <div class="sources">
      <p class="kicker">Sources</p>
      <ul>
        <li>Stanford HAI, <b>AI Index Report 2026</b>: hai.stanford.edu/ai-index/2026-ai-index-report</li>
        <li>Government of India, PIB: IndiaAI Mission compute (2026)</li>
        <li>Sarvam AI: sarvam.ai/blogs/sarvam-30b-105b</li>
        <li>Euronews / Reuters: Mistral AI €3bn funding round (8 Sep 2026)</li>
        <li>Model counts: vibethinking.me/countries (models in real use that we track, Dec 2026)</li>
      </ul>
      <p class="body muted">Model counts reflect our curated list, not every model a country has built. For information only.</p>
    </div>` },
];

function country(c) {
  const steps = [2.6, ...c.facts.map(() => 2.6)];
  steps[steps.length - 1] += 1.2;
  return {
    id: `c-${c.code}`, steps, html: (k) => `
    <div class="country">
      <div class="head">
        <div class="rank">#${c.rank}</div>
        <div class="flag">${FLAGS[c.code]}</div>
        <div><h1 class="cname">${c.name}</h1>
        <p class="tracked"><b>${c.models}</b> model${c.models > 1 ? "s" : ""} tracked · <span class="muted">${c.list}</span></p></div>
      </div>
      <div class="facts">${c.facts.map((f, i) => `
        <div class="fact ${k > i ? "" : "hide"}"><div class="num">${f[0]}</div><div class="txt">${f[1]}</div><div class="src">Source: ${f[2]}</div></div>`).join("")}
      </div>
      ${c.foot ? `<p class="foot ${k >= c.facts.length ? "" : "hide"}">${c.foot}</p>` : ""}
    </div>` };
}

const CSS = `
*{box-sizing:border-box;margin:0}
html,body{width:1920px;height:1080px;overflow:hidden;background:#0b0c10;color:#eef0f6;font-family:"Segoe UI",system-ui,sans-serif}
body{background:radial-gradient(1200px 600px at 10% -10%,rgba(124,156,255,.22),transparent 60%),radial-gradient(900px 520px at 100% 110%,rgba(180,140,255,.18),transparent 60%),#0b0c10;padding:90px 120px}
.grad{background:linear-gradient(90deg,#7c9cff,#b48cff 55%,#ff9d5c);-webkit-background-clip:text;background-clip:text;color:transparent}
.hide{visibility:hidden}
.muted{color:#9aa3b8}
.center{height:100%;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;gap:34px}
h1,h2{font-family:Georgia,"Times New Roman",serif;font-weight:700;letter-spacing:-1px}
.huge{font-size:130px;line-height:1.05}
.mega{font-size:210px;letter-spacing:6px;background:linear-gradient(90deg,#7c9cff,#b48cff 50%,#ff9d5c);-webkit-background-clip:text;color:transparent}
.giant{font-size:300px;font-weight:800;font-family:Georgia,serif;line-height:1}
.sub{font-size:52px;color:#cfd5e4}.sub.big{font-size:64px}
.kicker{font-size:30px;letter-spacing:6px;text-transform:uppercase;color:#ff9d5c;font-weight:700}
.body{font-size:40px;line-height:1.45;color:#cfd5e4}
.split{height:100%;display:grid;grid-template-columns:1fr 1fr;gap:80px;align-items:center}
.split h2{font-size:76px;line-height:1.1;margin:24px 0 34px}
.split .body{margin-top:22px}
.big2{font-size:110px!important}
.shot{width:100%;border-radius:22px;border:2px solid #2a2f3d;box-shadow:0 40px 120px rgba(0,0,0,.6)}
.country{height:100%;display:flex;flex-direction:column;justify-content:center;gap:60px}
.head{display:flex;align-items:center;gap:46px}
.rank{font-size:190px;font-weight:900;font-family:Georgia,serif;color:#ff9d5c;line-height:1}
.flag svg{width:230px;height:153px;border-radius:12px;display:block;box-shadow:0 20px 60px rgba(0,0,0,.5)}
.cname{font-size:120px;line-height:1}
.tracked{font-size:38px;margin-top:18px;max-width:1150px;line-height:1.35}
.tracked b{color:#7c9cff;font-size:46px}
.facts{display:flex;gap:36px}
.fact{flex:1;background:rgba(22,25,34,.92);border:2px solid #2a2f3d;border-radius:26px;padding:40px 44px}
.num{font-size:88px;font-weight:800;font-family:Georgia,serif;background:linear-gradient(90deg,#7c9cff,#b48cff);-webkit-background-clip:text;color:transparent;line-height:1.1}
.txt{font-size:34px;line-height:1.35;margin-top:14px;color:#e3e7f1}
.src{font-size:24px;color:#8a93a8;margin-top:20px}
.foot{font-size:26px;color:#8a93a8;margin-top:-30px}
.sources{height:100%;display:flex;flex-direction:column;justify-content:center;gap:34px}
.sources ul{font-size:36px;line-height:1.7;padding-left:40px;color:#cfd5e4}
.brand{position:fixed;right:60px;bottom:44px;font-family:Georgia,serif;font-size:30px;color:#cfd5e4;opacity:.85}
.brand span{color:#7c9cff}
`;

const list = [];
let n = 0;
for (const s of SLIDES) {
  s.steps.forEach((dur, k) => {
    n++;
    const name = `${String(n).padStart(3, "0")}_${s.id}_${k}`;
    fs.writeFileSync(path.join(OUT, name + ".html"), `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>${s.html(k)}${s.id === "title" ? "" : `<div class="brand">Vibe<span>Thinking</span>.me</div>`}</body></html>`);
    list.push(`${name} ${dur} ${k === 0 ? "new" : "step"}`);
  });
}
fs.writeFileSync(path.join(OUT, "list.txt"), list.join("\n") + "\n");
console.log(`${list.length} frames, ${list.reduce((a, l) => a + +l.split(" ")[1], 0).toFixed(1)}s total`);

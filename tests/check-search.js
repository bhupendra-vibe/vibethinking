// Asks the live site search every question in search-questions.js and checks
// the answers. Writes tests/search-report.md. Usage:
//   node tests/check-search.js            (all questions)
//   node tests/check-search.js price      (one category)
// Each new question uses the search's free monthly allowance; answers are
// cached for a day, so a re-run within 24 hours mostly reads the cache.
const fs = require("fs");
const path = require("path");
const TESTS = require("./search-questions.js");
const SITE = process.env.SITE || "https://vibethinking.me";
const only = process.argv[2];
const tests = only ? TESTS.filter((t) => t.cat === only) : TESTS;
const CONCURRENCY = 4;

async function ask(q) {
  const t0 = Date.now();
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const r = await fetch(`${SITE}/api/search?q=${encodeURIComponent(q)}`, { signal: AbortSignal.timeout(45000) });
      const d = await r.json();
      if (d && d.answer) return { answer: d.answer, sources: (d.sources || []).map((s) => s.url.replace(SITE, "")), ms: Date.now() - t0, cached: r.headers.get("x-cache") === "HIT" };
    } catch {}
  }
  return { answer: null, sources: [], ms: Date.now() - t0 };
}

function check(t, a) {
  if (!a.answer) return ["no answer"];
  const low = a.answer.toLowerCase().replace(/[‘’]/g, "'");
  const problems = [];
  (t.must || []).forEach((group) => { if (!group.some((w) => low.includes(w.toLowerCase()))) problems.push(`missing one of: ${group.join(" / ")}`); });
  (t.not || []).forEach((w) => { if (low.includes(w.toLowerCase())) problems.push(`should not say: "${w}"`); });
  return problems;
}

(async () => {
  const results = new Array(tests.length);
  let next = 0, done = 0;
  async function worker() {
    while (next < tests.length) {
      const i = next++, t = tests[i];
      const a = await ask(t.q);
      results[i] = { ...t, ...a, problems: check(t, a) };
      done++;
      process.stdout.write(`\r${done}/${tests.length}`);
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  console.log("");
  const pass = results.filter((r) => !r.problems.length);
  const fresh = results.filter((r) => r.answer && !r.cached).map((r) => r.ms).sort((a, b) => a - b);
  const median = fresh.length ? fresh[Math.floor(fresh.length / 2)] : 0;
  const cats = [...new Set(results.map((r) => r.cat))];
  const lines = [
    `# Search test report`, ``,
    `${new Date().toISOString().slice(0, 16).replace("T", " ")} UTC · ${SITE}`, ``,
    `**${pass.length} of ${results.length} passed.** Median time for a new question: ${(median / 1000).toFixed(1)}s.`, ``,
    `| Category | Passed |`, `|---|---|`,
    ...cats.map((c) => { const rs = results.filter((r) => r.cat === c); return `| ${c} | ${rs.filter((r) => !r.problems.length).length} / ${rs.length} |`; }),
    ``, `## Failed`, ``,
    ...results.filter((r) => r.problems.length).flatMap((r) => [`### ${r.q}`, `*${r.cat}* · ${r.problems.join("; ")}`, ``, `> ${r.answer || "(no answer)"}`, ``]),
    `## Passed`, ``,
    ...pass.map((r) => `- **${r.q}**: ${r.answer.replace(/\n+/g, " ")}`),
    ``,
  ];
  fs.writeFileSync(path.join(__dirname, "search-report.md"), lines.join("\n"));
  console.log(`${pass.length}/${results.length} passed · median new-question time ${(median / 1000).toFixed(1)}s · report: tests/search-report.md`);
})();

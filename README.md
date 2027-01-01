# VibeThinking: AI model guide (vibethinking.me)

A fast static site that explains frontier, proprietary, open-weight and open-source AI models. No framework and no dependencies, just Node.

## How it works
- **Code:** GitHub repo `bhupendra-vibe/vibethinking`.
- **Hosting:** Cloudflare Pages. Every push to `main` rebuilds and publishes the site in about a minute (build command `node build.js`, output folder `dist`). Other branches get a preview address, e.g. `feat-x.vibethinking.pages.dev`.
- **Forms:** the Support form and the "For sale" offer form post to `/api/contact`. The Cloudflare Worker in `worker/` handles them and emails the owner through Cloudflare Email Routing. The owner's address is a Cloudflare secret (`TO_ADDRESS`); **no email address is ever stored in this repo.**
- **No database.** All content is in three data files.

## Files
| File | What's in it |
|---|---|
| `data/models.js` | Every model: specs, category, links. **Most edits happen here.** |
| `data/companies.js` | Each company: name, official website, country, short description |
| `data/glossary.js` | Term definitions, used for the hover/tap pop-ups and the Glossary page |
| `build.js` | Turns the data into pages. Guides, page text and site settings (`SITE.updated`) live here |
| `assets/` | Styles and the browser script (search, filters, compare, pop-ups, forms) |
| `worker/` | The form-to-email Cloudflare Worker |

---

## Which models to add (read this first)

The list is short on purpose. The public version of these rules is at `/how-we-choose-models/` (in `build.js`); keep the two in step.

**A model gets listed only if it's in real use**, meaning at least one of:
- available on major platforms (AWS, Azure, Google Cloud, OpenRouter, Ollama…)
- used in real products or by known companies
- independently tested or covered by major tech press

It must also come from a real organisation and have an official announcement or model card.

**Leave out:** models nobody uses yet (however big the launch), one-off fine-tunes of other models, apps and chatbots, and anything whose key facts aren't published.

**Keep it short:**
- Newest version only; retire the old one when a new one arrives (remove its entry from `data/models.js`)
- One entry per family where sizes are similar
- Roughly 30–40 models in total
- Plain English in every summary

**Scope today:** language models (LLMs) only. Voice, image and video come later, under the same rules.

**Borderline?** It's the editor's call. Re-check borderline models every few months.

---

## How to add a model (no coding needed)

You only ever edit `data/models.js` (and `data/companies.js` for a new company). Everything else is automatic: the model page, the directory row, the company page, the country tag, the badges, the glossary pop-ups, the compare tool and the sitemap.

### 1. Copy an existing entry
Open `data/models.js`. Find a model in the **same category** as the new one and copy its whole block, from `{` to `},`. The file is split into sections:

- `FRONTIER`: flagship closed models from Anthropic, Google, OpenAI, xAI
- `PROPRIETARY`: closed models from any other company
- `OPEN-WEIGHT`: downloadable weights, training data not released
- `OPEN-SOURCE`: weights, training data and code all released

Paste it inside the same section.

### 2. Change the fields
```js
{
  slug: "gpt",                       // web address: vibethinking.me/models/gpt/
                                     // lowercase letters, numbers and dashes only; must be unique
  name: "GPT-6 Astra",               // display name
  company: "openai",                 // id from data/companies.js (see the list below)
  type: "frontier",                  // frontier | proprietary | open-weight | open-source
  released: "2026-09",               // year-month (or year-month-day)
  params: "Not disclosed",           // e.g. "235B total (22B active)" or "27B (dense)"
  architecture: "Mixture-of-Experts",// optional
  context: "1M tokens",              // context window
  maxOutput: "128K tokens",          // optional
  modalities: ["Text in", "Image in", "Text out"],
  license: "Proprietary",            // e.g. "Apache 2.0", "MIT", "Llama 4 Community License"
  pricing: "$X / $Y per million input / output tokens", // optional, closed models
  access: ["ChatGPT", "OpenAI API"], // where people can use it
  runLocal: "Runs on a single 80GB GPU.", // open models only: what hardware it needs
  openArtifacts: ["Weights", "Training data", "Training code"], // open-source only
  bestFor: ["Coding", "Agents"],
  tiers: [                           // optional: the sizes/versions in this family
    { name: "GPT-6.3 Astra", for: "Hardest tasks", detail: "$8 / $40" }, // detail = price (closed) or size + hardware (open)
  ],
  summary: "Two or three plain-English sentences about the model.",
  sourceUrl: "https://...",          // the developer's own announcement or docs page
  verified: "2026-12-21",            // the date you checked the facts
},
```
Leave out any optional field you don't know (delete the whole line). The page hides it.

**One entry per family.** Add a model family once (e.g. "Claude", "GPT", "Llama 4"), not each size. Frontier families are named without a generation number, so their page address never changes. List its sizes or versions under `tiers`; the page shows them as a table. When a family gets a new version, update the existing entry instead of adding a new one. If you ever rename or merge an entry, add its old slug to `REDIRECTS` in `build.js` so old links keep working.

**History.** Each family can have a `history` list of past generations, written oldest first (the page shows them newest first): `{ date: "2026-09", name: "GPT-6", note: "One plain sentence." }`, plus `historySources` (`[label, url]` pairs) showing where the dates came from. When a new generation ships, move its versions into `tiers` and add one line to the end of `history`. Only add dates you can back up with a source.

**Kind of model.** Every model has a *kind* (what it does) as well as a *type* (how open it is). Leaving `kind` out means `"llm"`, which is all the site covers today. When the site expands, add e.g. `kind: "voice",` to an entry. Available kinds: `llm`, `voice`, `speech-to-text`, `text-to-speech`, `image`, `video`. Only LLMs need a `context` field. Once a second kind exists, the directory automatically shows an "All kinds" filter. To add a brand-new kind, add one line to `KINDS` near the top of `build.js`.

**Glossary terms are linked automatically.** If your summary says "open-weight", "context window", "mixture-of-experts", "fine-tune" and so on, the first mention on the page gets the pop-up. No extra work.

### 3. New company? Add it to `data/companies.js`
Copy an existing block and change it:
```js
newlab: {                              // the id you'll use as company: "newlab"
  name: "New Lab", country: "India", code: "IN", hq: "Bengaluru",
  url: "https://www.newlab.ai",        // official website
  about: "One or two sentences about the company.",
},
```
Current ids: `anthropic`, `openai`, `google`, `xai`, `meta`, `amazon`, `microsoft`, `mistral`, `deepseek`, `alibaba`, `moonshot`, `zai`, `sarvam`, `ai2`, `huggingface`, `eleutherai`.

### 4. Save and publish
- **On GitHub (simplest):** open the file on github.com → pencil icon → edit → **Commit changes** to `main`. Cloudflare publishes it in about a minute.
- **On your laptop:** edit in `D:\vibethinking`, run `node build.js` to check it, then commit and push.

### If something's wrong
The build checks every entry. If a field is missing or misspelled, the build stops with a plain-English message like:
```
The site was NOT built. Please fix these in the data files:
- GPT-6 Astra: unknown company "open-ai". Add it to data/companies.js (valid: anthropic, openai, ...)
```
On Cloudflare, a failed build just means the **previous version stays live**. Find the message under Workers & Pages → vibethinking → Deployments → the failed build → logs.

### Using a cheaper AI to draft entries
Paste one existing entry plus the developer's announcement into any AI chat and ask: *"Write a new entry in exactly this format for this model. Only use facts from the announcement; leave out fields it doesn't state."* Check the numbers against the source before you commit.

---

## How to add a glossary term
Add a block to `data/glossary.js`: an `id`, the `term`, the `match` phrases to look for in page text, and a `short` definition. It's linked across the site on the next build.

## Build and preview locally
```
node build.js
python -m http.server 8765 --directory dist
```
Then open http://localhost:8765

## Growing traffic
1. Add the site to **Google Search Console** and **Bing Webmaster Tools**, then submit `https://vibethinking.me/sitemap.xml`.
2. Keep **Cloudflare Web Analytics** on, so you have traffic numbers to show buyers.
3. Add 2–4 new models or guides each week. Fresh pages and long-tail searches ("is X open source", "X context window") bring visitors.
4. Update `verified` on each model when you re-check it, and `SITE.updated` in `build.js`.

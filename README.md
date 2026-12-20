# Vibe Thinking: AI model guide (vibethinking.me)

A fast static site that explains frontier, open-weight and open-source AI models. No framework and no dependencies, just Node.

## Files
- `data/models.js`: **all model data lives here.** Add or edit a model, then rebuild.
- `build.js`: generates every page, the sitemap, robots.txt and the SEO tags. Site settings are at the top (`SITE.updated`). Forms post to `/api/contact`, handled by the Cloudflare Worker in `worker/`, which emails the owner via Cloudflare Email Routing. The owner address is a Cloudflare secret (`TO_ADDRESS`); no email address is ever stored in this repo.
- `assets/`: CSS and the small script behind search, filters and compare.
- `dist/`: the built site. **Upload this folder.**

## Build
```
node build.js
```

## Preview locally
```
python -m http.server 8765 --directory dist
```
Then open http://localhost:8765

## Deploy (free options)
- **Cloudflare Pages** or **Netlify**: drag and drop the `dist` folder, then add the custom domain `vibethinking.me`.
- At GoDaddy: point the domain's DNS to the host (the host shows you the exact records).

## After launch (for traffic)
1. Add the site to **Google Search Console** and **Bing Webmaster Tools**, then submit `https://vibethinking.me/sitemap.xml`.
2. Add analytics (Plausible, or GA4) so you can show traffic numbers to buyers.
3. Add 2–4 new models or guides each week. Fresh pages and long-tail searches ("is X open source", "X context window") are what bring visitors.
4. Update `verified` on each model when you re-check it, and `SITE.updated` in `build.js`.

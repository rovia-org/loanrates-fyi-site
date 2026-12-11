# loanrates.fyi

Static website for loanrates.fyi, deployed on Vercel.

- `site/` is what Vercel serves (set in `vercel.json`). Pages: `/`, `/rates`, `/calculators`, `/learn`, `/stories`, `/borrow`.
- `source/Main.dc.html` is the design the site is built from, with the Rovia design system files in `source/ds/rovia/`.
- `tools/` rebuilds `site/` from the design: `npm i preact@10` in `tools/`, then
  `node tools/build.mjs source/Main.dc.html source/ds/rovia site-new` and copy `site-new/` over `site/` (keep `vercel.json` at the repo root).

Notes
- The interest form does not store submissions yet.
- `X-Robots-Tag: noindex` is set in `vercel.json` so search engines skip this preview. Remove it at launch.
- TWK Lausanne is Rovia's licensed woff2 set (weights 300 to 700 shipped).

Live rates
- `data/rates.json` holds every lender rate on the Rates page, with its source page and the date it was last confirmed. `tools/build.mjs` builds it into the site (`window.__lrRates`), leaving out rows not confirmed for 14 days.
- `api/rates.mjs` is a Vercel function: it re-reads each lender's own rate page (see `tools/rates/sources.mjs`) and the FRED averages, merges them over `data/rates.json`, and Vercel's CDN caches the answer for 3 hours. The page loads it after first paint and re-renders. `/api/rates?report=1` shows, for each lender row, whether it was read or why not.
- A row that can't be read or fails a check (out of range, moved too far, layout changed) keeps its last good value and date. Nothing is filled in.
- `.github/workflows/refresh-rates.yml` would also commit fresh data 4 times a day, but GitHub Actions is turned off for the rovia-org organization, so it does not run. `node tools/rates/fetch.mjs data` does the same by hand.
- To add a lender: add an entry in `tools/rates/sources.mjs`, and a small sample page to `tools/rates/test.mjs`.

Share images (Open Graph)
- `tools/og.mjs` renders every share image (1200x630 JPEG) into `source/og/` from the template in `tools/og-card.mjs`: one per kind of page, plus one each for guides, lessons, calculators and state mortgage pages. Readable text stays in the centre so Slack, WhatsApp and iMessage square thumbnails keep it.
- `tools/og-pages.mjs` (run at the end of `build.mjs`) points every page at its image, with og/twitter tags, alt text, the same image in structured data, and image entries in the sitemap.
- After changing titles or data: build, `node tools/og.mjs`, build again.

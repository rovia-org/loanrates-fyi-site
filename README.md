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
- `data/rates.json` holds every lender rate on the Rates page, with its source page and the date it was last confirmed. `tools/build.mjs` puts it into the site as `window.__lrRates` and leaves out rows not confirmed for 14 days.
- `.github/workflows/refresh-rates.yml` runs `tools/rates/fetch.mjs` four times a day: it reads each lender's own rate page (see `tools/rates/sources.mjs`) and the FRED averages, rebuilds `site/` and pushes to main. Run it by hand from the Actions tab ("Refresh rates", Run workflow).
- `data/rates-report.json` says, for each lender row, whether the last run read it, kept the previous value, or why it failed. A row that fails a check (out of range, moved too far in a day, layout changed) keeps its last good value; nothing is filled in.
- To add a lender: add an entry in `tools/rates/sources.mjs`, and a small sample page to `tools/rates/test.mjs`.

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

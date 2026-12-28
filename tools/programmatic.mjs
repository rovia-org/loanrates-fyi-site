// Programmatic SEO pages, all outside the homepage:
//   /auto-loans, /auto-loans/<state>, /auto-loans/<state>/credit-score-<band>
//   /mortgage-rates, /mortgage-rates/<state>, /mortgage-rates/<state>/<county>
//   /mortgage-lenders, /mortgage-lenders/<lender>, /mortgage-lenders/<lender>/<state>
// Every figure comes from a dated public source:
//   auto: Experian tiers + Fed G.19 + NY Fed state debt (source/report/data.json), lender rates (data/rates.json),
//         membership rules (source/programmatic/lenders-auto.json)
//   mortgage: HMDA 2025 loan-level data, summarised in source/programmatic/hmda-2025.json (tools/hmda-aggregate.js)
// Called from build.mjs after site/ is written. Run alone with: node tools/programmatic.mjs
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://loanrates.fyi';
const SRC = path.join(root, 'source/programmatic');

export const STATES = { AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California', CO: 'Colorado', CT: 'Connecticut', DE: 'Delaware', DC: 'District of Columbia', FL: 'Florida', GA: 'Georgia', HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois', IN: 'Indiana', IA: 'Iowa', KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland', MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota', MS: 'Mississippi', MO: 'Missouri', MT: 'Montana', NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey', NM: 'New Mexico', NY: 'New York', NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania', RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VT: 'Vermont', VA: 'Virginia', WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming' };
const FIPS = { '01': 'AL', '02': 'AK', '04': 'AZ', '05': 'AR', '06': 'CA', '08': 'CO', '09': 'CT', '10': 'DE', '11': 'DC', '12': 'FL', '13': 'GA', '15': 'HI', '16': 'ID', '17': 'IL', '18': 'IN', '19': 'IA', '20': 'KS', '21': 'KY', '22': 'LA', '23': 'ME', '24': 'MD', '25': 'MA', '26': 'MI', '27': 'MN', '28': 'MS', '29': 'MO', '30': 'MT', '31': 'NE', '32': 'NV', '33': 'NH', '34': 'NJ', '35': 'NM', '36': 'NY', '37': 'NC', '38': 'ND', '39': 'OH', '40': 'OK', '41': 'OR', '42': 'PA', '44': 'RI', '45': 'SC', '46': 'SD', '47': 'TN', '48': 'TX', '49': 'UT', '50': 'VT', '51': 'VA', '53': 'WA', '54': 'WV', '55': 'WI', '56': 'WY' };
const slug = (s) => s.toLowerCase().replace(/&/g, ' and ').replace(/['’.]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const stSlug = (st) => slug(STATES[st]);
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const usd = (n) => '$' + Math.round(n).toLocaleString('en-US');
const usdK = (n) => n >= 1e6 ? '$' + (n / 1e6).toFixed(2).replace(/0$/, '') + 'M' : '$' + Math.round(n / 1000) + 'k';
const pct = (n, d) => (d === undefined ? (+n.toFixed(3)).toString() : n.toFixed(d)) + '%';
const num = (n) => Math.round(n).toLocaleString('en-US');
const pmt = (r, n, p) => { const i = r / 1200; return i ? p * i / (1 - Math.pow(1 + i, -n)) : p / n; };
const ord = (n) => n + (['th', 'st', 'nd', 'rd'][(n % 100 - 20) % 10] || ['th', 'st', 'nd', 'rd'][n % 100] || 'th');
const fmtDate = (iso) => new Date(iso + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

// ---------- links from data pages to the guides and charts ----------
// Data pages are most of what Google crawls, so each set links the plain-English guides that answer a visitor's
// next question. Labels stay under 40 characters: chips do not wrap inside themselves on phones.
const READ = {
  income: ['Income needed to buy a home', '/blog/income-needed-to-buy-a-home-by-state'],
  incomeCard: ['Income needed, in one chart', '/infographics/income-needed-to-buy-a-home'],
  cash: ['Cash needed to buy a home', '/blog/cash-needed-to-buy-a-home-by-state'],
  cashCard: ['Cash needed, in one chart', '/infographics/cash-needed-to-buy-a-home'],
  two: ['What $2,000 a month buys', '/blog/what-2000-a-month-buys-by-state'],
  tax: ['Property tax by state', '/blog/property-tax-by-state'],
  prices: ['Home prices in 2026, by state', '/blog/home-prices-by-state-2026'],
  close: ['Closing costs by state', '/blog/mortgage-closing-costs-by-state-2025'],
  down: ['Down payments by state', '/blog/down-payments-by-state-2025'],
  pay: ['Your payment at every rate', '/blog/mortgage-payment-at-every-rate'],
  payCard: ['Mortgage payment cheat sheet', '/infographics/mortgage-payment-cheat-sheet'],
  extra: ['What extra payments save', '/blog/extra-mortgage-payments'],
  score: ['What your credit score costs', '/blog/what-your-credit-score-costs-on-a-mortgage'],
  kinds: ['Regular, FHA, VA or USDA?', '/blog/which-home-loan-do-people-use'],
  denied: ['FHA or regular: who gets turned down', '/blog/fha-vs-regular-mortgage-who-gets-turned-down'],
  low: ['Lenders with the lowest rates', '/blog/which-mortgage-lenders-had-the-lowest-rates-2025'],
  lowCard: ['Lenders compared, in one chart', '/infographics/mortgage-lenders-compared'],
  refi: ['When refinancing pays', '/blog/refinancing-your-mortgage'],
  keep: ['Keep a 3% mortgage and still borrow', '/blog/borrow-against-home-with-a-low-rate-mortgage'],
  newUsed: ['New or used car loan?', '/blog/new-or-used-car-loan'],
  longer: ['Car loans are bigger and longer', '/blog/car-loans-bigger-and-longer'],
  car30: ['What a $30,000 car really costs', '/blog/what-a-30000-car-really-costs-by-state'],
  car30Card: ['A $30,000 car, in one chart', '/infographics/real-cost-of-a-30000-car'],
  debt: ['What people owe, by state', '/blog/what-people-owe-besides-the-mortgage-by-state'],
};
const readChips = (...keys) => keys.map((k) => `<a class="chip" href="${READ[k][1]}">${READ[k][0]}</a>`).join('');
const readNext = (...keys) => sec('Read next', `<div class="chips wrap">${readChips(...keys)}</div>`);

// ---------- shared page shell ----------

// ---------- shared look ----------
// Layout rules: one 1120px grid, one idea per section, at most three numbers in view at once,
// long lists start short ("Show all"), detail sits behind tabs or a tap. Phones first.
const CSS = `
main.wrap{padding-bottom:24px}
.crumbs{font-size:13px;color:#8A847A;padding-top:24px;display:flex;flex-wrap:wrap;gap:6px}.crumbs a{color:#8A847A}.crumbs a:hover{color:#9D7A33}
.hero{padding:28px 0 8px}.hero h1{max-width:900px}.hero .dek{max-width:640px}
section{padding:56px 0 0}
.sh{margin-bottom:6px}.lede{margin:4px 0 22px;max-width:640px}
.kpis{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-top:28px}
.kpi{background:#fff;border:1px solid #E6EAF0;border-radius:18px;padding:18px 20px}
.kpi b{display:block;font-size:28px;font-weight:600;letter-spacing:-.03em;line-height:1.1}
.kpi span{display:block;font-size:14px;color:#5C6879;margin-top:6px;line-height:1.4}
.kpi.main{grid-column:span 3;display:flex;align-items:flex-end;gap:20px;flex-wrap:wrap;padding:24px}
.kpi.main b{font-size:56px}.kpi.main span{font-size:16px;max-width:360px;margin:0 0 8px}
.chips{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none;padding:2px 0 4px;margin:0 -2px}.chips::-webkit-scrollbar{display:none}.chips.wrap{flex-wrap:wrap;overflow:visible}
.chip{flex:none;border:1px solid #DCE4EF;background:#fff;border-radius:999px;padding:9px 15px;font:inherit;font-size:14px;color:#26334B;cursor:pointer;white-space:nowrap}
.chip small{color:#8A847A;margin-left:6px}
.chip[aria-pressed="true"]{background:#26334B;border-color:#26334B;color:#fff}.chip[aria-pressed="true"] small{color:#C9D1DE}
.chip:hover{border-color:#D7C397}
.tier{margin-top:16px;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
.tier .kpi b{font-size:34px}
.go{display:inline-flex;align-items:center;gap:6px;font-weight:500;font-size:15px;color:#9D7A33;margin-top:14px}.go:after{content:'→'}
.mapwrap{display:grid;grid-template-columns:minmax(0,1.55fr) minmax(0,1fr);gap:20px;align-items:start}
a.tile{text-decoration:none}
.mapcard h3{font-size:30px;margin:2px 0 10px}.mapcard .btn-gold{margin-top:16px;font-size:15px;padding:10px 20px}
.search{position:relative;max-width:420px;margin-bottom:16px}
.search input,.filter{font:inherit;font-size:16px;width:100%;padding:12px 16px 12px 42px;border:1px solid #DCE4EF;border-radius:999px;background:#fff url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='18' height='18' fill='none' stroke='%238A847A' stroke-width='2'%3E%3Ccircle cx='8' cy='8' r='6'/%3E%3Cpath d='m13 13 4 4'/%3E%3C/svg%3E") no-repeat 16px center;color:#26334B}
.search input:focus,.filter:focus{outline:2px solid #E5D5AE;border-color:#D7C397}
.sugg{position:absolute;left:0;right:0;top:calc(100% + 6px);background:#fff;border:1px solid #E6EAF0;border-radius:16px;box-shadow:0 12px 32px rgba(38,51,75,.08);z-index:5;overflow:hidden}
.sugg a,.sugg span{display:block;padding:12px 18px;font-size:16px;border-top:1px solid #F0EDE5}.sugg a:first-child{border-top:0}.sugg a:hover{background:#FBF7EC}.sugg span{color:#8A847A}
.filter{max-width:340px;margin-bottom:12px;font-size:15px;padding:10px 14px 10px 40px}
table.t th.sort{cursor:pointer;user-select:none;white-space:nowrap}table.t th.sort:after{content:'↕';opacity:.35;margin-left:4px;font-size:11px}
table.t th[aria-sort="ascending"]:after{content:'↑';opacity:1}table.t th[aria-sort="descending"]:after{content:'↓';opacity:1}
table.t td small{display:block;font-size:12px;color:#8A847A;font-weight:400;margin-top:2px}
table.t td a{font-weight:500}
.more{display:block;width:100%;margin-top:14px;border:1px solid #E6EAF0;background:#FAF9F6;border-radius:999px;padding:11px;font:inherit;font-size:14px;font-weight:500;color:#26334B;cursor:pointer}.more:hover{border-color:#D7C397}
.rows{display:flex;flex-direction:column}
.row{display:flex;justify-content:space-between;align-items:center;gap:16px;padding:14px 0;border-top:1px solid #F0EDE5}.row:first-child{border-top:0}
.row .n{font-size:16px;font-weight:500}.row .m{font-size:13px;color:#8A847A;margin-top:3px}
.row .r{font-size:22px;font-weight:600;letter-spacing:-.02em;white-space:nowrap}.row .rr{text-align:right}.row .rr .m{white-space:nowrap}
a.row:hover .n{color:#9D7A33}
.rng{position:relative;height:56px;margin:26px 6px 8px}
.rng .bar{position:absolute;left:0;right:0;top:22px;height:10px;border-radius:5px;background:#F1ECDF}
.rng .mid{position:absolute;top:22px;height:10px;border-radius:5px;background:#C8AB64}
.rng .tick{position:absolute;top:14px;width:2px;height:26px;background:#26334B;border-radius:1px}
.rng .lbl{position:absolute;top:44px;transform:translateX(-50%);font-size:12px;color:#8A847A;white-space:nowrap}
.rng .lbl.top{top:-6px;color:#26334B;font-weight:600}
.rng .rc-you{position:absolute;top:10px;width:18px;height:34px;margin-left:-9px;border-radius:9px;background:#26334B;border:3px solid #fff;box-shadow:0 2px 6px rgba(38,51,75,.3);transition:left .2s}
.rc{display:flex;gap:16px;align-items:center;flex-wrap:wrap;margin-top:26px;padding-top:18px;border-top:1px solid #F0EDE5}
.rc label{font-size:14px;color:#5C6879;display:flex;align-items:center;gap:10px}
.rc input,.ac input{font:inherit;font-size:18px;font-weight:600;width:110px;padding:10px 14px;border:1px solid #DCE4EF;border-radius:12px;color:#26334B;background:#fff}
.rc-out{font-size:16px;color:#26334B;flex:1;min-width:220px;line-height:1.45}
.ac{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
.ac label{font-size:13px;color:#5C6879;display:flex;flex-direction:column;gap:6px}.ac input{width:100%}
.ac-out{display:flex;gap:28px;flex-wrap:wrap;margin-top:20px;padding-top:18px;border-top:1px solid #F0EDE5}
.ac-out div{font-size:13px;color:#5C6879;max-width:200px}.ac-out b{display:block;font-size:26px;color:#26334B;font-weight:600;letter-spacing:-.02em}
.ac-out b.bad{color:#A5512B}.ac-out b.good{color:#3D7A55}
.tabsrow{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none;margin-bottom:14px}.tabsrow::-webkit-scrollbar{display:none}
.faq details{border-top:1px solid #F0EDE5;padding:16px 0}.faq details:first-child{border-top:0;padding-top:4px}.faq summary{cursor:pointer;font-weight:500;font-size:17px;list-style:none;display:flex;justify-content:space-between;gap:16px}.faq summary::-webkit-details-marker{display:none}.faq summary:after{content:'+';color:#9D7A33;font-size:20px;line-height:1}.faq details[open] summary:after{content:'–'}.faq p{font-size:16px;line-height:1.6;color:#5C6879;margin:10px 0 0}
details.srcs{margin-top:56px;border-top:1px solid #ECEAE3;padding-top:18px}details.srcs summary{cursor:pointer;font-size:14px;color:#5C6879;list-style:none}details.srcs summary::-webkit-details-marker{display:none}details.srcs summary:after{content:' +';color:#9D7A33}details.srcs[open] summary:after{content:' –'}details.srcs p{font-size:14px;line-height:1.6;color:#5C6879;max-width:760px}
.note{margin-top:12px}
.cols{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:16px}
.foot-links{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:18px;margin-bottom:24px}.foot-links b{display:block;color:#26334B;font-weight:600;margin-bottom:6px}.foot-links a{display:block;color:#5C6879;line-height:1.9}
.callout{margin-top:64px}
@media (max-width:900px){.mapwrap,.cols{grid-template-columns:minmax(0,1fr)}.kpis,.tier{grid-template-columns:repeat(2,minmax(0,1fr))}.kpi.main{grid-column:span 2}.tier .kpi:first-child{grid-column:span 2}}
@media (max-width:560px){section{padding-top:44px}.kpi.main b{font-size:44px}.kpi b{font-size:24px}.tier .kpi b{font-size:28px}.ac{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.ac label:first-child{grid-column:span 2}.ac-out{gap:18px}.ac-out b{font-size:22px}.hide-s{display:none}.foot-links{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.row .r{font-size:19px}.faq summary{font-size:16px}.rc-out{font-size:15px}}
`;

function shell(p, head, body) {
  const ld = JSON.stringify({ '@context': 'https://schema.org', '@graph': p.ld }).replace(/</g, '\\u003c');
  return `<!doctype html>
<html lang="en-US">
<head>
${head}
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(p.title)}</title>
<meta name="description" content="${esc(p.desc)}">
<link rel="canonical" href="${SITE}${p.path}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="loanrates.fyi">
<meta property="og:title" content="${esc(p.title)}">
<meta property="og:description" content="${esc(p.desc)}">
<meta property="og:url" content="${SITE}${p.path}">
<meta property="og:image" content="${SITE}/og/${p.og || 'rates'}.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#FAF9F6">
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<link rel="preload" href="/ds/brand/fonts/TWKLausanne-400.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/ds/brand/colors_and_type.css">
<link rel="stylesheet" href="/css/data-pages.css?v=${VER}">
<script type="application/ld+json">${ld}</script>
</head>
<body>
${body}
<header class="hd"><div class="wrap">
 <a href="/" class="logo" aria-label="loanrates.fyi home"><img src="/ds/brand/assets/loanrates-logo.svg" alt="loanrates.fyi" width="187" height="36" style="display:block;height:36px;width:auto"></a>
 <nav class="mn" aria-label="Main"><a href="/rates">Rates</a><a href="/calculators">Calculators</a><a href="/learn">Learn</a><a href="/blog">Blog</a><a href="/stories">Stories</a></nav>
 <a href="${p.cta}" class="btn-gold">Check my rate</a>
</div></header>
<main class="wrap">
<nav class="crumbs" aria-label="Breadcrumb">${p.crumbs.map(([n, u], i) => i < p.crumbs.length - 1 ? `<a href="${u}">${esc(n)}</a><span>/</span>` : `<span>${esc(n)}</span>`).join('')}</nav>
${p.main}
</main>
<footer><div class="wrap">
<div class="foot-links">
 <div><b>Rates by state</b><a href="/auto-loans">Car loans</a><a href="/mortgage-rates">Mortgages</a><a href="/mortgage-lenders">Mortgage lenders</a></div>
 <div><b>Data</b><a href="/rates">Today's lender rates</a><a href="/report">Borrowing cost report</a><a href="/calculators">Calculators</a></div>
 <div><b>Learn</b><a href="/blog">Guides</a><a href="/blog#portfolio">Borrowing against your portfolio</a><a href="/learn">Borrowing 101</a><a href="/stories">Borrower stories</a></div>
 <div><b>About</b><a href="/about">About us</a><a href="/methodology">How we get our numbers</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a></div>
</div>
loanrates.fyi is built on public data and on rates borrowers shared with us in 2026. It is for information only and is not guaranteed to be accurate, so check your own rate with any lender or platform named here before you decide. loanrates.fyi is not a lender and does not make loans, no lender pays to be listed or ranked, and nothing here is financial, tax or legal advice. If you ask us to, we may contact you about ways to lower your rate. Built in the community's interest, for borrowers.</div></footer>
<script src="/js/data-pages.js?v=${VER}" defer></script>
</body>
</html>
`;
}
let VER = '1';
const crumbsLd = (crumbs) => ({ '@type': 'BreadcrumbList', itemListElement: crumbs.map(([name, u], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + u })) });
const pageLd = (p) => ({ '@type': 'WebPage', '@id': SITE + p.path, url: SITE + p.path, name: p.title, description: p.desc, inLanguage: 'en-US', dateModified: p.mod, isPartOf: { '@type': 'WebSite', name: 'loanrates.fyi', url: SITE + '/' } });
const faqLd = (faq) => ({ '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a.replace(/<[^>]+>/g, '') } })) });

// ---------- components ----------
const hero = (eyebrow, h1, dek, extra = '') => `<div class="hero"><div class="eyebrow">${eyebrow}</div><h1>${h1}</h1>${dek ? `<p class="dek">${dek}</p>` : ''}${extra}</div>`;
const sec = (title, inner, lede, id) => `<section${id ? ` id="${id}"` : ''}><div class="sh"><h2 class="serif">${title}</h2><div class="rule"></div></div>${lede ? `<p class="lede">${lede}</p>` : ''}${inner}</section>`;
const callout = (h, p, href, btn) => `<div class="callout"><div><h2 class="serif">${h}</h2><p>${p}</p></div><a href="${href}" class="btn-gold">${btn}</a></div>`;
const kpis = (main, rest) => `<div class="kpis">${main ? `<div class="kpi main"><b>${main[0]}</b><span>${main[1]}</span></div>` : ''}${rest.map(([n, l]) => `<div class="kpi"><b>${n}</b><span>${l}</span></div>`).join('')}</div>`;
const faqBlock = (faq) => sec('Questions', `<div class="card faq">${faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${a}</p></details>`).join('')}</div>`);
const sources = (arr, method = '') => `<details class="srcs"><summary>Sources and method</summary>${method ? `<p>${method}</p>` : ''}<ol class="src">${arr.map(([t, u]) => `<li>${u ? `<a href="${u}" target="_blank" rel="noopener">${esc(t)}</a>` : esc(t)}</li>`).join('')}</ol></details>`;
// A table: cols = [[label, {num, hideS, nosort}]], rows = [[cell html, sortValue]]
function table(cols, rows, { id, sort = true, collapse, note = '' } = {}) {
  return `<table class="t"${id ? ` id="${id}"` : ''}${sort ? ' data-sort' : ''}${collapse ? ` data-collapse="${collapse}"` : ''}><thead><tr>${cols.map(([l, o = {}]) => `<th${o.hideS ? ' class="hide-s"' : ''}${o.nosort ? ' data-nosort' : ''}>${l}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr${r.cls ? ` class="${r.cls}"` : ''}>${r.map((c, i) => { const [h, v] = Array.isArray(c) ? c : [c]; const o = (cols[i] && cols[i][1]) || {}; return `<td${o.hideS ? ' class="hide-s"' : ''}${v != null ? ` data-v="${v}"` : ''}>${h}</td>`; }).join('')}</tr>`).join('')}</tbody></table>${note ? `<p class="note">${note}</p>` : ''}`;
}
const stateSearch = (hrefFor, placeholder) => `<div class="search" data-states='${esc(JSON.stringify(Object.keys(STATES).map((st) => [STATES[st], st, hrefFor(st)])))}'><input type="search" placeholder="${placeholder}" aria-label="${placeholder}" autocomplete="off"><div class="sugg" hidden></div></div>`;
// US tile map. meas: [{k, label, lo, hi, rev}], vals(st) -> {k: [value, short]}, card(st) -> {k, name, rows, cta}
const GRID = { AK: [0, 0], ME: [0, 11], WI: [1, 6], VT: [1, 10], NH: [1, 11], WA: [2, 1], ID: [2, 2], MT: [2, 3], ND: [2, 4], MN: [2, 5], IL: [2, 6], MI: [2, 7], NY: [2, 9], MA: [2, 10], OR: [3, 1], NV: [3, 2], WY: [3, 3], SD: [3, 4], IA: [3, 5], IN: [3, 6], OH: [3, 7], PA: [3, 8], NJ: [3, 9], CT: [3, 10], RI: [3, 11], CA: [4, 1], UT: [4, 2], CO: [4, 3], NE: [4, 4], MO: [4, 5], KY: [4, 6], WV: [4, 7], VA: [4, 8], MD: [4, 9], DE: [4, 10], AZ: [5, 2], NM: [5, 3], KS: [5, 4], AR: [5, 5], TN: [5, 6], NC: [5, 7], SC: [5, 8], DC: [5, 9], OK: [6, 4], LA: [6, 5], MS: [6, 6], AL: [6, 7], GA: [6, 8], HI: [7, 0], TX: [7, 4], FL: [7, 9] };
function tileMap({ meas, vals, card, href, start, note }) {
  const tiles = Object.keys(GRID).map((st) => {
    const v = vals(st), g = GRID[st];
    const attrs = meas.map((m) => v[m.k] ? ` data-${m.k}="${v[m.k][0]}" data-${m.k}s="${esc(v[m.k][1])}"` : '').join('');
    return `<a class="tile" href="${href(st)}" style="grid-row:${g[0] + 1};grid-column:${g[1] + 1};background:#F3EBD6" aria-label="${STATES[st]}"${attrs} data-card='${esc(JSON.stringify(card(st)))}'${st === start ? ' data-start' : ''}>${st}<small>${v[meas[0].k] ? esc(v[meas[0].k][1]) : ''}</small></a>`;
  }).join('');
  return `<div data-map data-meas='${esc(JSON.stringify(meas))}'>${meas.length > 1 ? `<div class="tabsrow">${meas.map((m, i) => `<button type="button" class="chip" data-m="${m.k}" aria-pressed="${i === 0}">${m.label}</button>`).join('')}</div>` : ''}<div class="mapwrap"><div><div class="map">${tiles}</div><div class="legend"></div>${note ? `<p class="note">${note}</p>` : ''}</div><div class="card mapcard" hidden></div></div></div>`;
}
// Where a rate sits among borrowers: pts = [[percentile, rate], ...]
function rateRange(pts, where, { us, today } = {}) {
  const have = pts.filter((p) => p[1] != null), rates = have.map((p) => p[1]);
  const lo = Math.floor((Math.min(...rates, us || 99) - 0.4) * 4) / 4, hi = Math.ceil((Math.max(...rates, us || 0) + 0.4) * 4) / 4;
  const x = (r) => ((r - lo) / (hi - lo) * 100).toFixed(2);
  const p25 = have.find((p) => p[0] === 25)[1], p50 = have.find((p) => p[0] === 50)[1], p75 = have.find((p) => p[0] === 75)[1];
  const ends = [have[0], have[have.length - 1]];
  return `<div class="card" data-q='${JSON.stringify(have)}' data-lo="${lo}" data-hi="${hi}" data-where="${esc(where)}">
<div class="eyebrow">Where does your rate fall?</div>
<div class="rng"><div class="bar"></div><div class="mid" style="left:${x(p25)}%;width:${(x(p75) - x(p25)).toFixed(2)}%"></div><div class="tick" style="left:${x(p50)}%"></div><div class="lbl top" style="left:${x(p50)}%">Typical ${pct(p50)}</div>
<div class="lbl" style="left:${x(p25)}%">${pct(p25)}</div><div class="lbl" style="left:${x(p75)}%">${pct(p75)}</div><div class="rc-you" hidden></div></div>
<p class="note" style="margin-top:22px">Half of ${esc(where)} paid between ${pct(p25)} and ${pct(p75)} (the gold band). The line marks the typical rate: half paid less.${ends[0][0] === 10 ? ` One in ten paid ${pct(ends[0][1])} or less; one in ten paid ${pct(ends[1][1])} or more.` : ''}${us ? ` Typical across the US: ${pct(us)}.` : ''}${today ? ` ${today}` : ''}</p>
<div class="rc"><label>Your rate <input type="number" inputmode="decimal" step="0.001" placeholder="e.g. ${pct(p75).replace('%', '')}" aria-label="Your mortgage rate"></label><div class="rc-out" data-empty="Type your rate to see how it compares.">Type your rate to see how it compares.</div></div>
</div>`;
}

const pages = [];
// First candidate that fits the limit (titles 60, descriptions 155); else the last, cut at a word.
const fit = (max, ...c) => { for (const x of c) if (x.length <= max) return x; const l = c[c.length - 1]; return l.slice(0, max - 1).replace(/\s+\S*$/, '') + '…'; };
const T = (...c) => fit(60, ...c), DS = (...c) => fit(155, ...c);
function emit(out, head, body, p) {
  // Mortgage pages are views of a public dataset (HMDA): describe it as a Dataset too.
  if (/^\/mortgage-(rates|lenders)/.test(p.path) && p.ld && !p.ld.some((x) => x['@type'] === 'Dataset')) p.ld.push({
    '@type': 'Dataset', '@id': SITE + p.path + '#data', name: p.title, description: p.desc, url: SITE + p.path,
    creator: { '@type': 'Organization', name: 'loanrates.fyi', url: SITE + '/' },
    isBasedOn: 'https://ffiec.cfpb.gov/data-browser/', temporalCoverage: '2025', spatialCoverage: { '@type': 'Place', name: 'United States' },
    variableMeasured: ['Typical (median) interest rate', 'Middle half of interest rates', 'Total loan costs', 'Loan amount', 'Number of home loans'], dateModified: p.mod });
  const file = path.join(out, p.path.slice(1) + '.html');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, shell(p, head, body));
  pages.push(p);
}

// ---------- AUTO ----------
const TIERS = [
  { key: 'credit-score-781-850', lo: 781, hi: 850, fico: '780+', short: 'Super prime' },
  { key: 'credit-score-661-780', lo: 661, hi: 780, fico: '720–779', short: 'Prime' },
  { key: 'credit-score-601-660', lo: 601, hi: 660, fico: '620–659', short: 'Near prime' },
  { key: 'credit-score-501-600', lo: 501, hi: 600, fico: 'Under 620', short: 'Subprime' },
  { key: 'credit-score-300-500', lo: 300, hi: 500, fico: 'Under 620', short: 'Deep subprime' },
];
const TIP = {
  0: 'You are already in the best tier. What you pay now depends on where you borrow, the term and the car’s age. Carmakers’ finance arms often run promotional rates on new cars, which pulls this tier’s average down, so get a credit union quote and compare it with the dealer’s offer.',
  1: 'Prime is a wide band. Lenders price in smaller steps inside it, so a borrower at 760 usually sees a better offer than one at 670. Paying card balances below 30% of their limits before you apply is the quickest lever.',
  2: 'Near prime is where the jump in price is steepest. Two things move borrowers up fastest: bringing any late account current, and paying revolving balances down before the lender pulls your credit.',
  3: 'Subprime loans cost two to three times what prime borrowers pay. A larger down payment, a shorter term, a cheaper car or a co-signer with stronger credit all lower the rate or the amount at risk.',
  4: 'At this tier any loan is expensive. Credit unions are often more flexible than dealer-arranged financing, and buying a cheaper car with cash while you rebuild credit can save thousands.',
};

function buildAuto(out, head, body) {
  const R = JSON.parse(fs.readFileSync(path.join(root, 'source/report/data.json'), 'utf8'));
  const A = R.auto;
  const rates = JSON.parse(fs.readFileSync(path.join(root, 'data/rates.json'), 'utf8'));
  const ELIG = JSON.parse(fs.readFileSync(path.join(SRC, 'lenders-auto.json'), 'utf8'));
  const CTAX = JSON.parse(fs.readFileSync(path.join(SRC, 'state-car-tax.json'), 'utf8'));
  const today = new Date().toISOString().slice(0, 10);
  const fresh = (r) => (Date.parse(today) - Date.parse(r.checked)) / 864e5 <= 14;
  const autoRows = rates.rows.filter((r) => r.cat === 'Auto' && typeof r.value === 'number' && fresh(r));
  const Q = A.src.split(', ').pop();
  const tiers = A.tiers.map((t, i) => ({ ...TIERS[i], name: t[0], band: t[1].replace(' to ', '–'), nw: t[2], used: t[3] }));
  tiers.forEach((t) => {
    t.newPay = pmt(t.nw, A.newTerm, A.newLoan); t.newInt = t.newPay * A.newTerm - A.newLoan;
    t.usedPay = pmt(t.used, A.usedTerm, A.usedLoan); t.usedInt = t.usedPay * A.usedTerm - A.usedLoan;
  });
  const S = R.states;
  const rankAuto = Object.keys(S).sort((a, b) => S[b].auto - S[a].auto);
  const lendersFor = (st) => autoRows.filter((r) => { const e = ELIG[r.key.split('/')[0]]; return e && (e.all || (e.states || []).includes(st)); })
    .map((r) => ({ ...r, el: ELIG[r.key.split('/')[0]] })).sort((a, b) => a.value - b.value);
  const local = (st) => [...new Set(lendersFor(st).filter((r) => !r.el.all).map((r) => r.lender))];
  const SRCS = [[A.src, A.url], [A.bankSrc, A.bankUrl], [R.stateSrc.debt[0], R.stateSrc.debt[1]], ['loanrates.fyi lender feed: each credit union’s own published rates, with the date checked', '/rates'], ...Object.values(ELIG).filter((e) => e.url).map((e) => [`${e.name}: who can join`, e.url])];
  const METHOD = `Average APRs by VantageScore tier come from Experian (${Q}). Payments are our calculation on the average new-car loan (${usd(A.newLoan)} over ${A.newTerm} months) and used-car loan (${usd(A.usedLoan)} over ${A.usedTerm} months). Lenders do not price car loans by state; what differs by state is which credit unions you can join and how much car debt people carry.`;
  const mod = R.published;
  const tierData = (st) => tiers.map((t) => ({ nw: pct(t.nw, 2), used: pct(t.used, 2), pay: usd(t.newPay) + '<small style="font-size:15px;font-weight:500;color:#8A847A">/mo</small>', name: `${t.name} · ${t.band}`, href: `/auto-loans/${t.key}` }));
  // Tier switcher: chips + three numbers; chips are links for crawlers, JS switches in place.
  const tierSwitch = (st, sel = 1, linkText) => `<div class="card" data-tiers='${esc(JSON.stringify(tierData(st)))}'>
<div class="eyebrow">Your credit score</div>
<div class="chips" style="margin-top:12px">${tiers.map((t, i) => `<a class="chip" href="/auto-loans/${t.key}" data-t="${i}" aria-pressed="${i === sel}">${t.band}<small>${t.short}</small></a>`).join('')}</div>
<div class="tier"><div class="kpi"><b data-f="nw">${pct(tiers[sel].nw, 2)}</b><span>Average new-car APR</span></div><div class="kpi"><b data-f="used">${pct(tiers[sel].used, 2)}</b><span>Average used-car APR</span></div><div class="kpi"><b data-f="pay">${usd(tiers[sel].newPay)}<small style="font-size:15px;font-weight:500;color:#8A847A">/mo</small></b><span>On a typical ${usd(A.newLoan)} new-car loan</span></div></div>
${linkText ? `<a class="go" data-link href="${tierData(st)[sel].href}">${linkText}</a>` : ''}
<p class="note">Experian averages for ${Q}, by VantageScore tier.</p></div>`;
  const cuRows = (st, ls, n = 3) => ls.length ? `<div class="card"><div class="rows" data-collapse="${n}">${ls.map((r) => `<div class="row" data-rk="${esc(r.lender + '|' + r.loan)}"><div><div class="n"><a href="${r.url}" target="_blank" rel="noopener">${esc(r.lender)}</a></div><div class="m">${esc(r.loan)} · ${r.el.all ? 'open nationwide, with conditions' : r.el.partial && r.el.partial.includes(st) ? 'parts of ' + STATES[st] : 'open to ' + STATES[st]}</div></div><div class="rr"><div class="r">${pct(r.value, 2)}</div><div class="m">from · <span class="d">${fmtDate(r.checked)}</span></div></div></div>`).join('')}</div><p class="note">Lowest published APR, for each credit union’s best credit tier, checked on the date shown.</p></div>`
    : `<div class="card"><p class="prose" style="margin:0">None of the credit unions in our rate feed takes members from ${STATES[st]} by where they live. Navy Federal and First Tech are open nationwide to people who meet their conditions.</p></div>`;
const tierTable = (sel) => `<div class="card tw">${table([['Credit score'], ['New car APR', { num: 1 }], ['Used car APR', { num: 1 }], ['New car payment', { num: 1, hideS: 1 }], ['Total interest', { num: 1 }]], tiers.map((t, i) => { const r = [[`<a href="/auto-loans/${t.key}">${t.band}</a><small>${t.short}</small>`, t.lo], [pct(t.nw, 2), t.nw], [pct(t.used, 2), t.used], [usd(t.newPay), t.newPay], [usd(t.newInt), t.newInt]]; if (i === sel) r.cls = 'hl'; return r; }), { sort: false })}<p class="note">Experian averages by VantageScore tier, ${Q}. Payment and interest are our calculation on the average new-car loan (${usd(A.newLoan)}, ${A.newTerm} months).</p></div>`;
  const tierTips = `<div class="card faq">${tiers.map((t, i) => `<details${i === 1 ? ' open' : ''}><summary>${t.band} · ${t.name}</summary><p>${TIP[i]}${i > 0 ? ` Moving up to ${tiers[i - 1].band} saves about ${usd(t.newInt - tiers[i - 1].newInt)} of interest on the typical new-car loan.` : ''}</p></details>`).join('')}</div>`;
  const autoMap = (start) => tileMap({
    meas: [{ k: 'debt', label: 'Car debt per person', lo: 'Less', hi: 'More' }, { k: 'cu', label: 'Lowest credit union rate', lo: 'Lower', hi: 'Higher' }],
    vals: (st) => { const ls = lendersFor(st); return { cu: ls.length ? [ls[0].value, pct(ls[0].value, 2)] : null, debt: [S[st].auto, '$' + (S[st].auto / 1000).toFixed(1) + 'k'] }; },
    href: (st) => '/auto-loans/' + stSlug(st), start,
    card: (st) => { const ls = lendersFor(st); return { k: 'Car loans', name: STATES[st], cta: 'See ' + STATES[st], rows: [['Car debt per person', usd(S[st].auto)], ['Rank for car debt', ord(rankAuto.indexOf(st) + 1) + ' of 51'], ['Lowest credit union rate', ls.length ? pct(ls[0].value, 2) : '—'], ['Credit unions you can join', new Set(ls.map((r) => r.lender)).size]] }; },
    note: `Tap a state to see it, tap again to open it. Car debt: New York Fed, per person with a credit file. Credit union rate: lowest published APR from a credit union you can join there (best credit tier).`,
  });

  // Hub
  {
    const crumbs = [['Home', '/'], ['Car loan rates', '/auto-loans']];
    const faq = [
      ['What is the average car loan rate right now?', `Prime borrowers (661 to 780) averaged ${pct(tiers[1].nw, 2)} on new cars and ${pct(tiers[1].used, 2)} on used cars in ${Q}, according to Experian. Banks charged ${pct(A.bank, 2)} on 60-month new-car loans (Federal Reserve, ${A.bankSrc.split(', ').pop()}).`],
      ['How much does credit score change a car loan?', `On the average new-car loan of ${usd(A.newLoan)} over ${A.newTerm} months, a super-prime borrower pays about ${usd(tiers[0].newInt)} in interest and a deep-subprime borrower about ${usd(tiers[4].newInt)}, a gap of ${usd(tiers[4].newInt - tiers[0].newInt)}.`],
      ['Are car loan rates different by state?', 'Lenders price mainly on credit score, loan term, the car’s age and where you borrow, not on your state. What differs by state is which credit unions you can join and how much car debt people carry.'],
    ];
    const p = { path: '/auto-loans', crumbs, mod, cta: '/check/auto-loan',
      title: T(`Car loan rates by credit score and state (${R.edition})`, `Car loan rates by credit score and state`),
      desc: DS(`Average car loan APRs by credit score, from ${pct(tiers[0].nw, 2)} to ${pct(tiers[4].nw, 2)} for new cars, what they cost on a typical loan, and the credit unions you can join in each state.`),
      main: hero(`${R.edition} · Car loans`, 'Car loan rates by credit score and state', 'Your credit score sets most of your rate. Pick yours, then find the credit unions you can join where you live.', `<div style="margin-top:28px">${tierSwitch(null, 1)}</div>`)
        + sec('Find your state', stateSearch((st) => '/auto-loans/' + stSlug(st), 'Search your state') + autoMap('TX'))
        + callout('Is your car loan rate a good one?', 'Add your loan and see how it compares with borrowers like you. Free, about a minute.', '/check/auto-loan', 'Check my car loan')
        + faqBlock(faq) + sources(SRCS, METHOD),
    };
    p.ld = [pageLd(p), crumbsLd(crumbs), faqLd(faq)];
    emit(out, head, body, p);
  }

  // State car tax: one rate per state with its own official source (source/programmatic/state-car-tax.json).
  // The example tax is plain arithmetic on a $30,000 car; the financing cost uses the prime-tier new-car APR over 60 months.
  const taxFor = (st) => {
    const t = CTAX.states[st]; if (!t) return null;
    const PRICE = 30000;
    let amt = t.rate != null ? PRICE * t.rate / 100 : null;
    if (st === 'SC') amt = Math.min(amt, 500);
    if (st === 'IA') amt += 10;
    if (st === 'VA') amt = Math.max(amt, 75);
    const label = t.kind === 'sales' ? 'State sales tax on a car' : t.kind === 'excise' ? (st === 'DE' ? 'Document fee on a car' : st === 'OR' ? 'Privilege tax on a new car' : 'Tax on a car, in place of sales tax') : t.kind === 'varies' ? 'Excise tax when you title a car' : 'State sales tax on a car';
    const big = t.rate != null ? pct(t.rate) : t.kind === 'varies' ? 'Varies' : 'None';
    const fin = amt ? pmt(tiers[1].nw, 60, amt) * 60 - amt : 0;
    const lines = [t.note || (t.kind === 'sales' ? `${pct(t.rate)} state rate. Cities and counties can add their own sales tax on top.` : '')];
    if (amt) lines.push(`On a $30,000 car that is about <b>${usd(amt)}</b>${t.kind === 'sales' ? ' before any local tax' : ''}. Roll it into a 60-month loan at the prime-borrower average of ${pct(tiers[1].nw, 2)} and it costs about ${usd(fin)} more in interest, so pay it up front if you can.`);
    const html = `<div class="card"><div class="row" style="padding-top:0"><div><div class="n">${label}</div><div class="m">Checked ${CTAX.checked.slice(0, 7) === '2026-12' ? 'December 2026' : CTAX.checked} · ${esc(t.src[0].split(',')[0])}</div></div><div class="r">${big}</div></div>${lines.map((l) => `<p class="lede" style="margin:12px 0 0">${l}</p>`).join('')}</div>`;
    const faqA = t.rate != null ? `${t.note || `${pct(t.rate)} at the state level, before any city or county tax.`}${amt ? ` That is about ${usd(amt)} on a $30,000 car.` : ''}` : t.note;
    const lede = t.kind === 'none' ? 'No state tax on the price, which keeps the amount you borrow down. Fees still apply when you title and register the car.' : 'Tax is due when you buy or title the car, and many buyers add it to the loan without noticing.';
    return { html, faqA, src: t.src, amt, lede };
  };

  for (const st of Object.keys(STATES)) {
    const name = STATES[st], ss = stSlug(st), cta = `/check/auto-loan?st=${st}`;
    const ls = lendersFor(st), rank = rankAuto.indexOf(st) + 1, debt = S[st].auto, best = ls[0], tx = taxFor(st);
    const debtCard = `<div class="card"><div class="row" style="padding-top:0"><div><div class="n">Car debt per person</div><div class="m">${rank === 51 ? "lowest of 51" : rank > 26 ? ord(52 - rank) + " lowest of 51" : ord(rank) + " highest of 51"} · New York Fed</div></div><div class="r">${usd(debt)}</div></div>
<div class="rng" style="height:44px;margin-top:10px"><div class="bar"></div>${(() => { const mn = S[rankAuto[50]].auto, mx = S[rankAuto[0]].auto, x = (v) => ((v - mn) / (mx - mn) * 100).toFixed(1); return `<div class="tick" style="left:${x(debt)}%;background:#C8AB64;width:4px;margin-left:-2px"></div><div class="lbl" style="left:0;transform:none">${usd(mn)} ${STATES[rankAuto[50]]}</div><div class="lbl" style="left:auto;right:0;transform:none">${STATES[rankAuto[0]]} ${usd(mx)}</div>`; })()}</div></div>`;
    // State hub
    {
      const crumbs = [['Home', '/'], ['Car loan rates', '/auto-loans'], [name, '/auto-loans/' + ss]];
      const faq = [
        [`What is a good car loan rate in ${name}?`, `One at or below the average for your credit tier. In ${Q}, prime borrowers (661 to 780) averaged ${pct(tiers[1].nw, 2)} on new cars and super-prime borrowers ${pct(tiers[0].nw, 2)}.${best ? ` The lowest published rate we track from a credit union open to ${name} residents is ${pct(best.value, 2)} (${best.lender}).` : ''}`],
        [`How much car debt do people in ${name} have?`, `${usd(debt)} per person with a credit file, ${rank === 51 ? "lowest of 51" : rank > 26 ? ord(52 - rank) + " lowest of 51" : ord(rank) + " highest of 51"} (New York Fed).`],
        ...(tx ? [[`How much is the tax on a car in ${name}?`, tx.faqA]] : []),
        [`Which credit unions offer car loans in ${name}?`, ls.length ? `In our rate feed: ${[...new Set(ls.map((r) => r.lender))].join(', ')}. Membership rules are on each credit union’s site.` : `None of the credit unions in our feed takes members by living in ${name}; Navy Federal and First Tech are open nationwide to people who meet their conditions.`],
      ];
      const p = { path: '/auto-loans/' + ss, crumbs, mod, cta,
        title: T(`Car loan rates in ${name} by credit score (${R.edition})`, `${name} car loan rates by credit score (${R.edition})`, `${name} car loan rates by credit score`),
        desc: DS(`${name} car loan rates by credit score, from ${pct(tiers[0].nw, 2)} to ${pct(tiers[4].nw, 2)} for new cars, credit unions open to ${name} residents${best ? ` from ${pct(best.value, 2)}` : ''}, and car tax.`, `${name} car loan rates by credit score, ${pct(tiers[0].nw, 2)} to ${pct(tiers[4].nw, 2)} for new cars, local credit unions${best ? ` from ${pct(best.value, 2)}` : ''} and car tax.`),
        main: hero(`${R.edition} · ${name}`, `Car loan rates in ${name}`, `Pick your credit score to see what borrowers like you pay, then compare the credit unions you can join in ${name}.`, `<div style="margin-top:28px">${tierSwitch(st, 1, 'More on this credit score')}</div>`)
          + sec(`Credit unions you can join`, cuRows(st, ls), best ? `Best published rate open to ${name} residents: <b>${pct(best.value, 2)}</b>. Banks averaged ${pct(A.bank, 2)} on 60-month new-car loans.` : '')
          + sec('Rates by credit score', tierTable(1), `Lenders don’t publish car loan rates by state, so these are national averages for each credit tier. Your score moves your rate far more than your state does.`)
          + sec('How to move up a tier', tierTips)
          + (tx ? sec(`Car tax in ${name}`, tx.html, tx.lede) : '')
          + sec(`Buying a $30,000 car in ${name}`, (() => { const price = 30000, tax = tx && tx.amt ? tx.amt : 0, fin = price + tax; const rows = tiers.map((t, i) => { const m = pmt(t.nw, 60, fin), m72 = pmt(t.nw, 72, fin); return [[`<a href="/auto-loans/${t.key}">${t.band}</a><small>${t.short}</small>`, t.lo], [pct(t.nw, 2), t.nw], [usd(m), m], [usd(m * 60 - fin), m * 60 - fin], [usd(m72 * 72 - fin), m72 * 72 - fin]]; }); return `<div class="card tw">${table([['Credit score'], ['New car APR', { num: 1 }], ['60-month payment', { num: 1 }], ['Interest, 60 months', { num: 1, hideS: 1 }], ['Interest, 72 months', { num: 1, hideS: 1 }]], rows, { sort: false })}<p class="note">Financing ${usd(fin)}: a $30,000 car${tax ? ` plus about ${usd(tax)} of ${name} tax` : ''}, nothing down, at each tier’s national average new-car APR (Experian, ${Q}). Dealer fees, registration and any local tax are extra.</p></div>`; })(), `What the same car costs by credit score${tx && tx.amt ? ', with the state tax rolled into the loan' : ''}. The gap between the top and bottom rows is the price of a weaker score.`)
          + sec(`Car debt in ${name}`, debtCard)
          + callout(`Paying too much on your car?`, `See how your rate compares with ${name} borrowers. Free, about a minute.`, cta, 'Check my car loan')
          + faqBlock(faq)
          + sec('Another state', stateSearch((x) => '/auto-loans/' + stSlug(x), 'Search a state'))
          + sec('Learn more', `<div class="chips wrap"><a class="chip" href="/blog/auto-loans">Auto loans: the complete guide</a>${readChips('car30', 'car30Card', 'newUsed', 'longer', 'debt')}<a class="chip" href="/learn/how-to-get-the-best-auto-loan-rate-dealer-vs-credit-union">Dealer vs. credit union</a><a class="chip" href="/mortgage-rates/${ss}">${name} mortgage rates</a><a class="chip" href="/methodology">How we get our numbers</a></div>`)
          + sources(tx ? [...SRCS, tx.src] : SRCS, METHOD) };
      p.ld = [pageLd(p), crumbsLd(crumbs), faqLd(faq)];
      emit(out, head, body, p);
    }
  }
  // National credit-tier pages (/auto-loans/credit-score-<lo>-<hi>). Experian publishes these averages
  // nationally only, so there is one page per tier, not one per state and tier (those addresses redirect to the state page).
  const nation = autoRows.filter((r) => { const e = ELIG[r.key.split('/')[0]]; return e && e.all; }).map((r) => ({ ...r, el: ELIG[r.key.split('/')[0]] })).sort((a, b) => a.value - b.value);
  tiers.forEach((t, i) => {
    const up = i > 0 ? tiers[i - 1] : null;
    const cta2 = `/check/auto-loan?fico=${encodeURIComponent(t.fico)}`;
    const crumbs = [['Home', '/'], ['Car loan rates', '/auto-loans'], [`Credit ${t.band}`, `/auto-loans/${t.key}`]];
    const faq = [
      [`What car loan rate can I get with a ${t.lo === 300 ? '500' : t.lo + 19} credit score?`, `Borrowers in the ${t.name.toLowerCase()} tier (${t.band}) averaged ${pct(t.nw, 2)} APR on new cars and ${pct(t.used, 2)} on used cars in ${Q} (Experian). Your own offer depends on the lender, the term and the car.`],
      [`What would my payment be on a new car?`, `At ${pct(t.nw, 2)} on the average new-car loan (${usd(A.newLoan)}, ${A.newTerm} months), about ${usd(t.newPay)} a month and ${usd(t.newInt)} in total interest. On the average used-car loan (${usd(A.usedLoan)}, ${A.usedTerm} months) at ${pct(t.used, 2)}: ${usd(t.usedPay)} a month.`],
      up ? [`How much would a better credit score save?`, `Moving up to ${up.name.toLowerCase()} (${up.band}) cuts the average new-car APR from ${pct(t.nw, 2)} to ${pct(up.nw, 2)}: ${usd(t.newPay - up.newPay)} a month, or ${usd(t.newInt - up.newInt)} over the loan.`]
        : [`Can I get lower than the average with top credit?`, `Yes.${nation[0] ? ` ${nation[0].lender} publishes rates from ${pct(nation[0].value, 2)} for its best tier, and` : ''} carmakers’ promotions can go lower still on new cars. The average for your tier was ${pct(t.nw, 2)}.`],
      [`Do car loan rates for a ${t.band} score differ by state?`, `Not in any published data: Experian reports these averages nationally, and lenders price mainly on credit, term and the car. What differs by state is which credit unions you can join; pick your state below.`],
    ];
    const maxN = tiers[4].nw;
    const ladder = `<div class="card"><div class="bars">${tiers.map((x, j) => `<div class="bar"><span${j === i ? ' style="font-weight:600"' : ''}><a href="/auto-loans/${x.key}">${x.band}</a></span><div class="t"><i${j === i ? ' class="g"' : ''} style="width:${(x.nw / maxN * 100).toFixed(1)}%"></i></div><b${j === i ? '' : ' style="font-weight:400;color:#5C6879"'}>${pct(x.nw, 2)}</b></div>`).join('')}</div><p class="note">${up ? `One tier up saves <b>${usd(t.newInt - up.newInt)}</b> on the typical new-car loan (${usd(t.newPay - up.newPay)} a month).` : `The best-priced tier: ${usd(tiers[1].newInt - t.newInt)} less interest than prime on the typical new-car loan.`} Average new-car APR by credit score, Experian ${Q}.</p></div>`;
    const check = `<div class="card ac" data-avg="${t.nw}" data-n="${A.newTerm}" style="display:block"><div class="eyebrow" style="margin-bottom:14px">Compare your loan with the ${t.band} average (${pct(t.nw, 2)})</div><div class="ac"><label>Your APR (%)<input name="apr" type="number" inputmode="decimal" step="0.01" value="${(t.nw + (i < 2 ? 1.5 : 2.5)).toFixed(2)}"></label><label>Loan amount ($)<input name="amt" type="number" inputmode="decimal" value="${A.newLoan}"></label><label>Months<input name="n" type="number" inputmode="numeric" value="${A.newTerm}"></label></div><div class="ac-out"></div></div>`;
    const p = { path: `/auto-loans/${t.key}`, crumbs, mod, cta: cta2,
      title: T(`Car loan rates for a ${t.band} credit score (${R.edition})`, `Car loan rates for a ${t.band} credit score`),
      desc: DS(`${t.name} borrowers (${t.band}) average ${pct(t.nw, 2)} APR on new cars and ${pct(t.used, 2)} used. Payments, what a better score saves, and credit unions by state.`),
      main: hero(`${R.edition} · ${t.name}`, `Car loan rates with a ${t.band} credit score`, `Borrowers with your score paid an average <b>${pct(t.nw, 2)}</b> on new cars and <b>${pct(t.used, 2)}</b> on used cars in ${Q}.`,
        kpis(null, [[pct(t.nw, 2), 'Average new-car APR'], [pct(t.used, 2), 'Average used-car APR'], [usd(t.newPay) + '<small style="font-size:15px;font-weight:500;color:#8A847A">/mo</small>', `Typical new-car payment (${usd(A.newLoan)}, ${A.newTerm} months)`]]))
        + sec('Is your rate a good one?', check)
        + sec('How your score compares', ladder, TIP[i])
        + sec('All credit tiers', tierTable(i))
        + sec('Credit unions open nationwide', cuRows(null, nation), i === 0 ? 'Published “from” rates are for each credit union’s best tier, which is the tier you would most likely get.' : `Published “from” rates are for each credit union’s best tier; at ${t.band} expect to pay more.`)
        + sec('Credit unions in your state', stateSearch((x) => '/auto-loans/' + stSlug(x), 'Search your state'), 'Many credit unions only take members from one state. Pick yours to see the ones you can join.')
        + callout('Is your rate right for your score?', 'See how it compares with borrowers in your range. Free, about a minute.', cta2, 'Check my car loan')
        + faqBlock(faq)
        + sec('Learn more', `<div class="chips wrap"><a class="chip" href="/blog/auto-loans">Auto loans: the complete guide</a>${readChips('newUsed', 'longer', 'car30')}<a class="chip" href="/blog/credit-scores-for-borrowers">Credit scores for borrowers</a><a class="chip" href="/learn/how-to-get-the-best-auto-loan-rate-dealer-vs-credit-union">Dealer vs. credit union</a><a class="chip" href="/methodology">How we get our numbers</a></div>`)
        + sources(SRCS, METHOD) };
    p.ld = [pageLd(p), crumbsLd(crumbs), faqLd(faq)];
    emit(out, head, body, p);
  });
}

// ---------- MORTGAGE (HMDA) ----------
const LTV = { a: '40% or more', b: '20% to 39%', c: '10% to 19%', d: 'Under 10%' };
const BRANDS = { 'LOANDEPOT.COM': 'loanDepot.com', 'PRIMELENDING': 'PrimeLending', 'CROSSCOUNTRY': 'CrossCountry', 'PENNYMAC': 'PennyMac', 'NEWREZ': 'Newrez', 'JPMORGAN': 'JPMorgan', 'USAA': 'USAA', 'HOMESIDE': 'HomeSide', 'GUARANTEED': 'Guaranteed', 'NEXA': 'NEXA', 'UWM': 'UWM', 'BANCORPSOUTH': 'BancorpSouth', 'HOMESTREET': 'HomeStreet', 'MCLEAN': 'McLean' };
const KEEP = new Set(['LLC', 'LLC.', 'L.L.C.', 'N.A.', 'NA', 'FSB', 'F.S.B.', 'USA', 'U.S.', 'FCU', 'CU', 'II', 'III', 'LP', 'L.P.', 'SSB', 'S.B.', 'SB', 'DHI', 'V.I.P.', 'NFM', 'PNC', 'TD', 'BMO', 'TIAA', 'NBKC', 'AmeriSave', 'CMG', 'NVR', 'PHH', 'RBC', 'BOK', 'UMB', 'MSA', 'GMFS', 'AMCAP', 'FBC', 'HSBC', 'BBVA', 'ESL', 'BECU', 'SECU', 'NASA', 'TTCU', 'DCU', 'ORNL', 'APL', 'RCB', 'CBC', 'AFCU', 'MUFG', 'ABN', 'NBH', 'LBS', 'CIBM', 'MIT', 'ENT', 'TBK', 'PMAC', 'SWBC', 'MCFCU']);
function titleCase(s) {
  return s.split(/\s+/).map((w) => {
    const tail = /[,]$/.test(w) ? ',' : ''; const core = w.replace(/,$/, ''); const u = core.toUpperCase();
    if (BRANDS[u]) return BRANDS[u] + tail;
    if (core !== u) return w; // already mixed case: keep the lender's own spelling
    if (KEEP.has(u) || (u.length <= 3 && !/^(THE|AND|OF|FOR|INC|LTD|CO|ONE|FIRST|BANK|HOME|BAY|OAK|ELM|SUN)$/.test(u) && !/^\d/.test(u) && u !== 'A')) return u + tail;
    if (/^(OF|AND|THE|FOR|A)$/.test(u)) return u.toLowerCase() + tail;
    if (u === 'INC.' || u === 'INC') return 'Inc.' + tail;
    if (u === 'LTD.' || u === 'LTD') return 'Ltd.' + tail;
    return core.split('-').map((x) => x.charAt(0) + x.slice(1).toLowerCase()).join('-') + tail;
  }).join(' ').replace(/^./, (c) => c.toUpperCase()).replace(/\bMc(\w)/g, (x, c) => 'Mc' + c.toUpperCase()).replace(/loandepot\.com/i, 'loanDepot.com').replace(/\bLlc\b/g, 'LLC');
}
// Lenders owned by home builders often buy rates down as a sales incentive, so their medians are not like-for-like.
const BUILDER = /lennar|dhi mortgage|pulte|taylor morrison|\bnvr\b|toll brothers|m\/i financial|shea mortgage|inspire home loans|tri pointe|highland homeloans|k\.? ?hovnanian|beazer|ashton woods|david weekley|perry home|century communities|meritage|dream finders|brookfield residential|landsea|mattamy|stanley martin|eastwood|weekley/i;
const simpleTitle = (s) => s.toLowerCase().replace(/(^|[\s\-\/(])([a-z])/g, (m, a, b) => a + b.toUpperCase()).replace(/\bMc([a-z])/g, (x, c) => 'Mc' + c.toUpperCase()).replace(/\bOf\b/g, 'of').replace(/\bAnd\b/g, 'and');
// Expand the compact export written by the browser-side aggregator (see tools/hmda-aggregate.js).
function loadHmda() {
  const f = path.join(SRC, 'hmda-2025-export.json');
  if (!fs.existsSync(f)) return null;
  const X = JSON.parse(fs.readFileSync(f, 'utf8'));
  const meta = JSON.parse(fs.readFileSync(path.join(SRC, 'hmda-2025-meta.json'), 'utf8'));
  const r = (v) => (v ? v / 1000 : null);
  const H = { ...meta, names: {}, counties: X.cn, states: {} };
  const leis = X.names.map(([lei, name]) => { H.names[lei] = name; return lei; });
  for (const [st, d] of Object.entries(X.S)) {
    const counties = {}, lenders = {};
    if (st !== 'DC') for (const c of d.c) {
      const [code, n, all, t1, t2, t3, t4, a, b, cc, amt, pv, ltv, cost, inc, fha, va, la, lb, lc, ld] = c;
      const byLtv = {}; [['a', la], ['b', lb], ['c', lc], ['d', ld]].forEach(([k, v]) => { if (v) byLtv[k] = [v / 1000, null]; });
      counties[code] = { n, all, types: [0, t1, t2, t3, t4], rate: [null, r(a), r(b), r(cc), null], amt: amt * 1000, pv: pv * 1000, ltv: ltv / 10, cost: cost * 100, inc, fha: r(fha), va: r(va), byLtv, jumbo: null };
    }
    for (const [i, n, a, b, c, cost, amt] of d.l) lenders[leis[i]] = { n, rate: [null, r(a), r(b), r(c), null], cost: cost * 100, amt: amt * 1000 };
    H.states[st] = { state: d.s, counties, lenders };
  }
  return H;
}
function countyName(raw) {
  if (/PLANNINGREGION$/.test(raw)) {
    const m = { CAPITOL: 'Capitol', GREATERBRIDGEPORT: 'Greater Bridgeport', LOWERCONNECTICUTRIVERVALLEY: 'Lower Connecticut River Valley', NAUGATUCKVALLEY: 'Naugatuck Valley', NORTHEASTERNCONNECTICUT: 'Northeastern Connecticut', NORTHWESTHILLS: 'Northwest Hills', SOUTHCENTRALCONNECTICUT: 'South Central Connecticut', SOUTHEASTERNCONNECTICUT: 'Southeastern Connecticut', WESTERNCONNECTICUT: 'Western Connecticut' };
    const k = raw.replace(/PLANNINGREGION$/, '');
    return (m[k] || titleCase(k)) + ' Planning Region';
  }
  return simpleTitle(raw).replace(/\bDe Kalb\b/, 'DeKalb').replace(/\bSt /g, 'St. ').replace(/\bSte /g, 'Ste. ');
}

// Plain words, used everywhere a number needs a label:
//   "typical rate" = median rate (half of buyers paid less), "most buyers paid" = middle half (25th to 75th percentile)
const mortRedirects = [];
function buildMortgage(out, head, body) {
  const H = loadHmda();
  if (!H) { console.log('mortgage pages: no HMDA data, skipped'); return; }
  const R = JSON.parse(fs.readFileSync(path.join(root, 'source/report/data.json'), 'utf8'));
  const P = R.pmms, Y = H.year, mod = [H.built, P.checked].filter(Boolean).sort().pop(), N = H.national;
  const HSRC = [`HMDA ${Y} public loan-level data (FFIEC/CFPB), home-purchase loans closed in ${Y} (${H.snapshot.replace(/^snapshot dataset, /, '')})`, 'https://ffiec.cfpb.gov/data-browser/'];
  const SRCS = [HSRC, [P.src, P.url]];
  const NAMES = H.names, CN = H.counties;
  const MIN_C = 100, MIN_L = 50, MIN_LP = 100;
  const SUFFIX = /,?\s+(LLC\.?|L\.L\.C\.|Inc\.?|N\.A\.|NA|FSB|F\.S\.B\.|L\.P\.|LP|Ltd\.?|Corporation|Corp\.?|Company|Co\.?|National Association|A FSB|DBA .*)$/i;
  const fullName = (lei) => titleCase(NAMES[lei] || lei);
  let lname = (lei) => { let n = fullName(lei); for (let i = 0; i < 3; i++) { const m = n.replace(SUFFIX, ''); if (m === n || m.length < 3) break; n = m; } return n.replace(/,$/, ''); };
  const lname0 = lname;
  const LSLUG = {};
  { const used = {}; for (const lei of Object.keys(NAMES)) { let s = slug(lname(lei)); if (used[s]) s += '-' + lei.slice(0, 4).toLowerCase(); used[s] = 1; LSLUG[lei] = s; } }
  const isB = (lei) => BUILDER.test(NAMES[lei] || '');
  const METHOD = `Every mortgage figure is from real loans: lenders report each home loan they make under the Home Mortgage Disclosure Act, and regulators publish them with personal details removed. We use 30-year fixed-rate conventional loans for a home the buyer lives in, closed in ${Y}. “Typical rate” is the median: half of buyers paid less. “Most buyers paid” is the middle half of buyers (25th to 75th percentile). Lenders and counties with fewer than ${MIN_C} of these loans are left out. Lenders owned by home builders are marked, because builders often pay to buy rates down on new homes they sell.`;
  const range = (r) => Math.abs(r[1] - r[3]) < 0.0005 ? pct(r[1]) : `${pct(r[1])} to ${pct(r[3])}`;
  const pts = (r) => [[10, r[0]], [25, r[1]], [50, r[2]], [75, r[3]], [90, r[4]]];
  const WEEK = P.src.replace('Freddie Mac PMMS, ', '');
  // "Mortgage rates today" box at the top of each state, county and lender page. The numbers are the latest Freddie Mac
  // weekly averages at build time; data-pages.js swaps in newer ones from /api/rates (data-now, data-amt).
  const RATES = JSON.parse(fs.readFileSync(path.join(root, 'data/rates.json'), 'utf8')).rows;
  const nowBox = (amt, where, note) => `<div class="card now" data-now${amt ? ` data-amt="${amt}"` : ''}><div class="eyebrow">Mortgage rates today · US average</div>
<div class="tier"><div class="kpi"><b data-f="m30">${pct(P.m30, 2)}</b><span>30-year fixed</span></div><div class="kpi"><b data-f="m15">${pct(P.m15, 2)}</b><span>15-year fixed</span></div>${amt ? `<div class="kpi"><b><span data-f="pay" style="display:inline;font:inherit;color:inherit">${usd(pmt(P.m30, 360, amt))}</span><small style="font-size:15px;font-weight:500;color:#8A847A">/mo</small></b><span>30-year payment on ${where}</span></div>` : ''}</div>
<p class="note">Freddie Mac national averages, <span data-f="wk">${WEEK}</span>. ${note}</p></div>`;
  const stKeys = Object.keys(STATES).filter((st) => H.states[st] && H.states[st].state.rate);
  // Names borrowers know. HMDA lists some lenders under a legal name nobody searches for (source/programmatic/lender-names.json).
  // Page addresses keep the legal name, so no URL changes.
  const BRAND = {};
  { const B = JSON.parse(fs.readFileSync(path.join(SRC, 'lender-names.json'), 'utf8')); for (const [lei, n] of Object.entries(NAMES)) if (B[n] && (!B[n].lei || B[n].lei === lei)) BRAND[lei] = { name: B[n].name || lname(lei), aka: B[n].aka || '' }; }
  const aka = (lei) => { const b = BRAND[lei]; if (!b) return ''; const legal = lname0(lei) !== b.name ? `Listed in the federal data as ${esc(fullName(lei).replace(/\.$/, ''))}.` : ''; return [b.aka && esc(b.aka), legal].filter(Boolean).map((x) => ' ' + x).join(''); };
  const LEND = {};
  for (const st of stKeys) for (const [lei, s] of Object.entries(H.states[st].lenders)) if (s.rate && s.n >= MIN_LP) (LEND[lei] = LEND[lei] || []).push([st, s]);
  for (const k in LEND) LEND[k].sort((a, b) => b[1].n - a[1].n);
  // Different lenders that share a name get their biggest state added, e.g. "Fidelity Bank (Georgia)".
  const baseName = lname;
  const DUP = {}; for (const lei of Object.keys(LEND)) { const n = baseName(lei); (DUP[n] = DUP[n] || []).push(lei); }
  const lname2 = (lei) => { if (BRAND[lei]) return BRAND[lei].name; const n = baseName(lei); return DUP[n] && DUP[n].length > 1 && LEND[lei] ? `${n} (${STATES[LEND[lei][0][0]]})` : n; };
  // A lender in one state only gets one page (/mortgage-lenders/<lender>); its /<lender>/<state> address redirects there.
  const lhref = (lei, st) => LEND[lei] && LEND[lei].length === 1 ? `/mortgage-lenders/${LSLUG[lei]}` : `/mortgage-lenders/${LSLUG[lei]}/${stSlug(st)}`;
  mortRedirects.length = 0;
  lname = lname2;

  // Lender table: plain columns, short on phones, sortable, first rows only.
  const lenderTable = (rows, st, { id, collapse = 6 } = {}) => `<div class="card tw">${table(
    [['Lender'], ['Typical rate'], ['Most buyers paid', { hideS: 1 }], ['Closing costs', { hideS: 1 }]],
    rows.map(([lei, s]) => [[`${st && s.n >= MIN_LP && LEND[lei] ? `<a href="${lhref(lei, st)}">${esc(lname(lei))}</a>` : esc(lname(lei))}<small>${num(s.n)} home loans${isB(lei) ? ' · builder-owned' : ''}</small>`], [`<b>${pct(s.rate[2])}</b>`, s.rate[2]], [range(s.rate), s.rate[1]], [s.cost != null ? usd(s.cost) : '—', s.cost]]),
    { id, collapse, note: `Typical rate: half of each lender’s buyers paid less. 30-year fixed home loans closed in ${Y}.${rows.some(([l]) => isB(l)) ? ' Builder-owned lenders often pay to buy rates down on new homes, so their rates mostly reflect new-home deals.' : ''}` })}</div>`;
  // Down payment / loan types / typical buyer behind tabs.
  const moreTabs = (s, where, cmp) => {
    const k = Object.keys(LTV).filter((x) => s.byLtv && s.byLtv[x]);
    const t = s.types, tn = t[1] + t[2] + t[3] + t[4];
    const panes = [];
    if (k.length >= 2) { const vs = k.map((x) => s.byLtv[x][0]), mx = Math.max(...vs), mn = Math.min(...vs) - 0.25; panes.push(['Down payment', `<div class="bars">${k.map((x) => `<div class="bar"><span>${LTV[x]} down</span><div class="t"><i style="width:${(20 + 80 * (s.byLtv[x][0] - mn) / (mx - mn || 1)).toFixed(1)}%"></i></div><b>${pct(s.byLtv[x][0])}</b></div>`).join('')}</div><p class="note">Typical rate by how much buyers put down. Bigger down payments usually get better rates.</p>`]); }
    if (tn) panes.push(['Loan types', `<div class="bars">${[['Conventional', t[1]], ['FHA', t[2]], ['VA', t[3]], ['USDA', t[4]]].map(([n, v]) => `<div class="bar"><span>${n}</span><div class="t"><i style="width:${(v / tn * 100).toFixed(1)}%"></i></div><b>${Math.round(v / tn * 100)}%</b></div>`).join('')}</div><p class="note">How ${esc(where)} buyers financed their homes.${s.fha ? ` Typical FHA rate ${pct(s.fha)}.` : ''}${s.va ? ` Typical VA rate ${pct(s.va)}.` : ''}</p>`]);
    const kv = (a, b) => `<div class="kv"><span>${a}</span><b>${b}</b></div>`;
    panes.push(['Typical buyer', (s.inc ? kv('Household income', usd(s.inc * 1000)) : '') + kv('Home price', usd(s.pv)) + kv('Loan amount', usd(s.amt)) + (s.ltv ? kv('Down payment', pct(100 - s.ltv, 0)) : '') + (s.cost != null ? kv('Closing costs', usd(s.cost)) : '') + (cmp || '') + `<p class="note">Middle values (medians) for 30-year fixed conventional loans.</p>`]);
    return `<div data-tabs><div class="tabsrow">${panes.map(([n], i) => `<button type="button" class="chip" data-tab aria-pressed="${i === 0}">${n}</button>`).join('')}</div><div class="card">${panes.map(([, h], i) => `<div data-pane${i ? ' hidden' : ''}>${h}</div>`).join('')}</div></div>`;
  };

  // ---- Dollar sections built only from each place's own HMDA numbers (no invented figures) ----
  const kv2 = (a, b) => `<div class="kv"><span>${a}</span><b>${b}</b></div>`;
  const rankTxt = (i, n) => i === 1 ? `lowest of ${n}` : i === n ? `highest of ${n}` : i <= n / 2 ? `${ord(i)} lowest of ${n}` : `${ord(n - i + 1)} highest of ${n}`;
  // Monthly payment, interest, cash to close and income needed on the place's typical loan.
  const costSec = (x, where) => {
    const pay = pmt(x.rate[2], 360, x.amt), int30 = pay * 360 - x.amt, down = x.pv - x.amt, close = x.cost != null ? x.cost : null;
    const today = pmt(P.m30, 360, x.amt), dt = today - pay, incM = x.inc ? x.inc * 1000 / 12 : null;
    const rows = [-0.5, -0.25, 0, 0.25, 0.5].map((o) => { const r = x.rate[2] + o, m = pmt(r, 360, x.amt), d = m - pay; const row = [[`${pct(r)}${o === 0 ? ' <small>typical here</small>' : ''}`, r], [usd(m), m], [usd(m * 360 - x.amt), m * 360 - x.amt], [o === 0 ? '—' : `${d > 0 ? '+' : '−'}${usd(Math.abs(d))}/mo`, d]]; if (o === 0) row.cls = 'hl'; return row; });
    const card = `<div class="card">${kv2('Monthly payment (principal and interest)', usd(pay))}${kv2('Interest over 30 years', usd(int30))}${kv2('Down payment', `${usd(down)}${x.ltv ? ` (${pct(100 - x.ltv, 0)})` : ''}`)}${close != null ? kv2('Closing costs', usd(close)) : ''}${close != null ? kv2('Cash needed to close', usd(down + close)) : ''}${incM ? kv2('Payment as a share of typical income', pct(pay / incM * 100, 0)) : ''}${kv2('Income to keep this payment at 28%', usd(pay / 0.28 * 12) + ' a year')}
<p class="note">On the typical ${esc(where)} loan: ${usd(x.amt)} on a ${usd(x.pv)} home at ${pct(x.rate[2])}, 30-year fixed. Property tax, insurance and any mortgage insurance come on top.</p></div>`;
    const tbl = `<div class="card tw" style="margin-top:14px">${table([['Rate'], ['Monthly payment', { num: 1 }], ['Interest over 30 years', { num: 1, hideS: 1 }], ['vs. typical', { num: 1 }]], rows, { sort: false })}<p class="note">Same ${usd(x.amt)} loan. Each quarter point moves the payment by about ${usd(pmt(x.rate[2] + 0.25, 360, x.amt) - pay)} a month here.</p></div>`;
    const pmi = x.ltv && x.ltv > 80 ? `<p class="lede" style="margin:14px 0 0">The typical buyer here put down ${pct(100 - x.ltv, 0)}, under 20%, so on a conventional loan they pay private mortgage insurance until the balance falls to 80% of the home’s value. Reaching 20% down on this home would take about ${usd(x.pv * 0.2 - down)} more.</p>` : '';
    const lede = `At the national average of ${pct(P.m30, 2)} (${WEEK}) the same loan would cost ${usd(today)} a month, ${Math.abs(dt) < 1 ? 'about the same' : `${usd(Math.abs(dt))} ${dt > 0 ? 'more' : 'less'}`}.`;
    return { html: card + tbl + pmi, lede, pay, int30, down, close, incNeed: pay / 0.28 * 12 };
  };
  // Rank of a place among its peers on rate, home price and closing costs.
  const rankSec = (x, peers, label, extra = '') => {
    const n = peers.length, rk = (f) => { const v = peers.map(f).filter((a) => a != null).sort((a, b) => a - b); const me = f(x); return me == null ? null : [v.indexOf(me) + 1, v.length]; };
    const r = rk((y) => y.rate[2]), pr = rk((y) => y.pv), c = rk((y) => y.cost);
    return `<div class="card">${r ? kv2('Typical rate', `${pct(x.rate[2])} · ${rankTxt(...r)}`) : ''}${pr ? kv2('Typical home price', `${usd(x.pv)} · ${rankTxt(...pr)}`) : ''}${c && x.cost != null ? kv2('Typical closing costs', `${usd(x.cost)} · ${rankTxt(...c)}`) : ''}${x.inc ? kv2('Typical household income', usd(x.inc * 1000)) : ''}${kv2('Home loans in the data', num(x.n))}${extra}<p class="note">Ranked against ${n} ${label}. Ties share a rank.</p></div>`;
  };

  // Lender pages: the lender's own published rates when we track them, otherwise the national average.
  const main30 = (r) => /^30-yr fixed(, conventional)?$/.test(r.loan) ? 1 : 0; // the loan most buyers take goes first
  const pubBox = (lei, ln) => {
    const src = (BRAND[lei] && BRAND[lei].name) || lname0(lei), rows = RATES.filter((r) => r.cat === 'Mortgage' && r.lender === src && (Date.now() - Date.parse(r.checked)) / 864e5 <= 14).sort((a, b) => main30(b) - main30(a));
    if (!rows.length) return nowBox(0, '', `We don’t track ${esc(ln)}’s own daily rates, so ask it for a quote and compare it with these averages and with what its buyers paid below.`);
    return `<div class="card now"><div class="eyebrow">${esc(ln)} mortgage rates · its own published rates</div><div class="rows">${rows.map((r) => `<div class="row" data-mk="${esc(r.lender + '|' + r.loan)}"><div><div class="n"><a href="${r.url}" target="_blank" rel="noopener">${esc(r.loan)}</a></div><div class="m">${esc(r.basis)} · ${esc(r.fees)}</div></div><div class="rr"><div class="r">${r.rate}</div><div class="m">APR <span class="a">${r.apr}</span> · <span class="d">${fmtDate(r.checked)}</span></div></div></div>`).join('')}</div><p class="note">Rates ${esc(ln)} publishes for well-qualified borrowers, read from its own page on the date shown. For comparison, the US 30-year average was ${pct(P.m30, 2)} in the ${WEEK} (Freddie Mac).</p></div>`;
  };

  // What each lender does beyond the 30-year purchase loan: refinance, FHA, VA, jumbo, 15-year and home equity rates, approval
  // odds, points and down payments (tools/hmda-lender-detail.js). Groups under MIN_L loans are left out.
  const LD = JSON.parse(fs.readFileSync(path.join(SRC, 'hmda-2025-lender-detail.json'), 'utf8'));
  const KIND = { p30: ['Buying, 30-year fixed'], r30: ['Refinance, 30-year fixed'], c30: ['Cash-out refinance'], f15: ['15-year fixed'], fha: ['FHA loan, buying'], va: ['VA loan, buying'], vr: ['VA refinance'], jum: ['Jumbo loan, buying'], hel: ['Home equity line (HELOC)'], hl: ['Home equity loan'] };
  const WHY = { 1: 'too much debt for their income', 2: 'job history', 3: 'credit history', 4: 'the home’s value or condition', 5: 'not enough cash for the down payment or closing', 6: 'information the lender couldn’t verify', 7: 'an unfinished application', 8: 'mortgage insurance turned down' };
  const LMETHOD = ` The loan types, refinance, approval and down payment figures cover all of this lender’s loans in the US, from the same public records (retrieved ${LD.retrieved}); types with fewer than ${MIN_L} loans are left out. Approved means the loan was made, or approved and not taken up.`;
  const lenderMore = (lei, ln, bnote = '') => {
    const D = LD.l[lei], U = LD.us; if (!D) return { html: '', faq: [], kinds: [] };
    const g = (k, X = D) => (X.g[k] && X.g[k][0] >= MIN_L ? { n: X.g[k][0], lo: X.g[k][1] / 1000, r: X.g[k][2] / 1000, hi: X.g[k][3] / 1000, amt: X.g[k][4] * 1000, cost: X.g[k][5] == null ? null : X.g[k][5] * 100 } : null);
    // Home equity rates under 3.5% are teaser or special-purpose loans, not a rate to compare on.
    const kinds = Object.keys(KIND).filter((k) => g(k) && !(k[0] === 'h' && g(k).r < 3.5)), n = esc(ln), faq = [];
    const span = (x) => (Math.abs(x.hi - x.lo) < 0.0005 ? pct(x.r) : `${pct(x.lo)} to ${pct(x.hi)}`);
    const word = (d) => (Math.abs(d) < 0.0005 ? 'the same as' : `${pct(Math.abs(d))} ${d > 0 ? 'above' : 'below'}`);
    const col = (d) => (Math.abs(d) < 0.0005 ? 'Same' : `<span style="color:${d > 0 ? '#A5512B' : '#3D7A55'}">${d > 0 ? '+' : '−'}${pct(Math.abs(d))}</span>`);
    let html = '';
    if (kinds.length > 1) {
      const rows = kinds.map((k) => { const x = g(k), u = g(k, U), d = x.r - u.r; return [[`${KIND[k][0]}<small>${num(x.n)} loans</small>`], [`<b>${pct(x.r)}</b>`, x.r], [pct(u.r), u.r], [col(d), d], [span(x)]]; });
      html += sec(`${n} rates by type of loan`, `<div class="card tw">${table([['Loan'], ['Its typical rate'], ['US typical'], ['Versus US', { hideS: 1 }], ['Most people paid', { hideS: 1 }]], rows, { sort: false, note: `Typical = half of borrowers paid less. Loans closed in ${Y}, for homes the borrower lives in, so these are not today’s quotes.${g('hel') ? ' Home equity lines are the starting rate, which can be a short introductory offer.' : ''}${bnote}` })}</div>`, `What its borrowers paid in ${Y} on each kind of home loan, next to all US lenders.`, 'loan-types');
    }
    const R = g('r30'), C = g('c30');
    if (R) {
      const u = g('r30', U), d = R.r - u.r, pay = pmt(R.r, 360, R.amt), drop = pmt(R.r + 1, 360, R.amt) - pay, months = R.cost ? Math.ceil(R.cost / drop) : null;
      html += sec(`Refinancing with ${n}`, `<div class="card">${kv2('Typical refinance rate', pct(R.r))}${kv2('Most people paid', span(R))}${C ? kv2('With cash out', pct(C.r)) : ''}${kv2('Typical loan', usd(R.amt))}${kv2('Monthly payment on it', usd(pay))}${R.cost != null ? kv2('Typical closing costs', `${usd(R.cost)}${u.cost != null ? ` (US: ${usd(u.cost)})` : ''}`) : ''}<p class="note">30-year fixed conventional refinances closed in ${Y}. Payment is principal and interest.</p></div>${months ? `<p class="lede" style="margin:14px 0 0">Is it worth it? On this loan, cutting your rate by a full 1% (say 7% to 6%) saves about ${usd(drop)} a month, so ${usd(R.cost)} in costs takes about ${months} month${months > 1 ? 's' : ''} to earn back. <a href="/calculators/refinance">Try your own numbers</a>.</p>` : ''}`, `Half of the people who refinanced with ${n} in ${Y} got ${pct(R.r)} or less, ${word(d)} the US typical refinance rate of ${pct(u.r)}.`, 'refinance');
      faq.push([`What are ${ln} refinance rates?`, `In ${Y}, half of the people who refinanced into a 30-year fixed loan with ${n} got ${pct(R.r)} or less${C ? `; with cash out it was ${pct(C.r)}` : ''}. The US typical refinance rate was ${pct(u.r)}. Rates move every day, so ask for a quote and compare it with at least two others.`]);
    }
    const V = g('va'), F = g('fha'), J = g('jum');
    if (V) faq.push([`What are ${ln} VA loan rates?`, `Half of its VA home buyers paid ${pct(V.r)} or less in ${Y}, against ${pct(g('va', U).r)} across the US.${bnote}`]);
    if (F) faq.push([`What are ${ln} FHA loan rates?`, `Half of its FHA home buyers paid ${pct(F.r)} or less in ${Y}, against ${pct(g('fha', U).r)} across the US. FHA borrowers also pay mortgage insurance, which is not part of the rate.${bnote}`]);
    if (J) faq.push([`What are ${ln} jumbo loan rates?`, `Half of its jumbo buyers paid ${pct(J.r)} or less in ${Y}, against ${pct(g('jum', U).r)} across the US. Its typical jumbo loan was ${usd(J.amt)}.`]);
    const odds = ([a, d]) => (a + d >= 100 ? a / (a + d) * 100 : null), of100 = (v) => (v > 99.5 ? 'More than 99' : `About ${Math.round(v)}`);
    const A = odds(D.ap), AR = odds(D.ar), UA = odds(U.ap), UR = odds(U.ar);
    if (A != null) {
      const no = D.ap[1], why = Object.entries(D.dr).filter(([k]) => WHY[k]).sort((a, b) => b[1] - a[1]).slice(0, 3), show = no >= 30 && why.length;
      html += sec(`Getting approved by ${n}`, `<div class="card">${kv2('Applying to buy a home', `${of100(A)} in 100 approved`)}${kv2('Across the US', `${Math.round(UA)} in 100`)}${AR != null ? kv2('Applying to refinance', `${of100(AR)} in 100 approved`) + kv2('Across the US', `${Math.round(UR)} in 100`) : ''}<p class="note">People who got a yes or a no in ${Y}. Withdrawn and unfinished applications are not counted, and lenders see different kinds of borrowers.</p></div>${show ? `<p class="lede" style="margin:14px 0 0">When it said no to a home buyer, the most common reason${why.length > 1 ? 's were' : ' was'} ${why.map(([k]) => WHY[k]).join(why.length > 2 ? '; ' : ' and ')}.</p>` : ''}`, `How many applicants got a yes in ${Y}, next to all US lenders.`, 'approval');
      faq.push([`Is it hard to get a mortgage from ${ln}?`, `${of100(A)} of every 100 people who applied to buy a home and got a decision from ${ln} in ${Y} were approved. Across all US lenders it was ${Math.round(UA)}.${show ? ` The most common reason for a no was ${WHY[why[0][0]]}.` : ''}`]);
    }
    const B = g('p30');
    if (B && B.n >= 100 && D.dp != null) {
      const LT = ['40% or more', '20% to 40%', '10% to 20%', 'Under 10%'], ps = D.pt[0] / B.n * 100, us = U.pt[0] / U.g.p30[0] * 100, lt = LT.map((l, i) => [l, D.lt[i]]).filter((x) => x[1] != null);
      html += sec(`Down payments and fees`, `<div class="card">${kv2('Typical down payment', pct(D.dp / 10, 0))}${kv2('Paid points for a lower rate', `${ps < 1 ? 'Fewer than 1' : Math.round(ps)} in 100 buyers (US: ${Math.round(us)})`)}${D.pt[1] ? kv2('Typical cost of those points', usd(D.pt[1] * 100)) : ''}${lt.length > 1 ? `<div class="eyebrow" style="margin:22px 0 8px">Typical rate by down payment</div>${lt.map(([l, r]) => kv2(l, pct(r / 1000))).join('')}` : ''}<p class="note">${n} buyers with a 30-year fixed conventional loan in ${Y}. A low rate that needs points costs more up front, so compare both.</p></div>`, `What its buyers put down, and what they paid to get a lower rate.`, 'down-payment');
    }
    return { html, faq, kinds, refi: !!R };
  };

  // Hub
  {
    const crumbs = [['Home', '/'], ['Mortgage rates', '/mortgage-rates']];
    const rows = stKeys.map((st) => [st, H.states[st].state]).sort((a, b) => a[1].rate[2] - b[1].rate[2]);
    const faq = [
      [`What mortgage rate did buyers actually get in ${Y}?`, `Half of US buyers with a 30-year fixed conventional loan paid ${pct(N.rate[2])} or less in ${Y}; most paid between ${range(N.rate)} (${num(N.n)} home loans, HMDA).`],
      ['Which state had the lowest mortgage rates?', `By typical rate on ${Y} home purchases: ${rows.slice(0, 3).map(([st, s]) => `${STATES[st]} (${pct(s.rate[2])})`).join(', ')}. Highest: ${rows.slice(-3).reverse().map(([st, s]) => `${STATES[st]} (${pct(s.rate[2])})`).join(', ')}.`],
      ['Where do these numbers come from?', 'Lenders must report every home loan they make under the Home Mortgage Disclosure Act (HMDA), including its rate. Regulators publish the loans each year with personal details removed, so they show what people really paid, not advertised rates.'],
    ];
    const map = tileMap({
      meas: [{ k: 'r', label: 'Typical rate', lo: 'Lower', hi: 'Higher' }, { k: 'p', label: 'Home price', lo: 'Lower', hi: 'Higher' }, { k: 'c', label: 'Closing costs', lo: 'Lower', hi: 'Higher' }],
      vals: (st) => { const s = H.states[st].state; return { r: [s.rate[2], pct(s.rate[2], 2)], p: [s.pv, '$' + Math.round(s.pv / 1000) + 'k'], c: s.cost != null ? [s.cost, '$' + (s.cost / 1000).toFixed(1) + 'k'] : null }; },
      href: (st) => '/mortgage-rates/' + stSlug(st), start: 'TX',
      card: (st) => { const s = H.states[st].state; return { k: `${Y} home buyers`, name: STATES[st], cta: 'See ' + STATES[st], rows: [['Typical rate', pct(s.rate[2])], ['Most buyers paid', range(s.rate)], ['Typical home price', usd(s.pv)], ['Typical closing costs', s.cost != null ? usd(s.cost) : '—']] }; },
      note: `Tap a state. Typical = half of ${Y} buyers paid less.`,
    });
    const p = { path: '/mortgage-rates', crumbs, mod, cta: '/check/mortgage',
      title: `Mortgage rates by state: today’s average and real rates paid`,
      desc: DS(`Real mortgage rates from ${num(N.n)} home loans: the typical rate buyers paid, the range most paid, and lenders in every state and 1,300+ counties.`),
      main: hero(`${Y} home loans · Mortgages`, 'What home buyers actually paid for a mortgage', `Not advertised rates: the rates on ${num(N.n)} real 30-year fixed home loans closed in ${Y}, reported by lenders to regulators.`,
        `<div style="margin-top:28px">${nowBox(0, '', 'Lenders don’t publish an official daily rate for each state, so below is what buyers in every state really paid.')}</div><div style="margin-top:14px">${rateRange(pts(N.rate), `US buyers in ${Y}`)}</div>`)
        + sec('Pick your state', stateSearch((st) => '/mortgage-rates/' + stSlug(st), 'Search your state') + map)
        + sec('All states', `<div class="card tw">${table([['State'], ['Typical rate'], ['Home price', { hideS: 1 }], ['Closing costs']], rows.map(([st, s]) => [[`<a href="/mortgage-rates/${stSlug(st)}">${STATES[st]}</a>`], [`<b>${pct(s.rate[2])}</b>`, s.rate[2]], [usdK(s.pv), s.pv], [s.cost != null ? usd(s.cost) : '—', s.cost]]), { collapse: 8, note: `Typical = half of buyers paid less. Tap a column to sort.` })}</div>`)
        + sec('Compare lenders', `<a class="card row" href="/mortgage-lenders" style="padding:20px 22px"><div><div class="n">What each lender’s buyers paid</div><div class="m">${Object.keys(LEND).length} lenders, state by state</div></div><span class="go" style="margin:0">Compare</span></a>`)
        + callout('Is your mortgage rate a good one?', 'Add your loan and see how it compares with borrowers like you. Free, about a minute.', '/check/mortgage', 'Check my mortgage')
        + faqBlock(faq) + readNext('income', 'cash', 'two', 'prices', 'tax', 'pay', 'payCard', 'extra') + sources(SRCS, METHOD) };
    p.ld = [pageLd(p), crumbsLd(crumbs), faqLd(faq), { '@type': 'Dataset', name: `Mortgage rates paid by state, ${Y} (HMDA)`, description: p.desc, url: SITE + p.path, creator: { '@type': 'Organization', name: 'loanrates.fyi' }, isBasedOn: HSRC[1], temporalCoverage: String(Y), spatialCoverage: 'United States' }];
    emit(out, head, body, p);
  }

  for (const st of stKeys) {
    const D = H.states[st], s = D.state, name = STATES[st], ss = stSlug(st), cta = `/check/mortgage?st=${st}`;
    const lenders = Object.entries(D.lenders).filter(([, x]) => x.rate && x.n >= MIN_L).sort((a, b) => b[1].n - a[1].n);
    const cheapest = lenders.filter(([l]) => !isB(l)).sort((a, b) => a[1].rate[2] - b[1].rate[2])[0];
    const counties = Object.entries(D.counties).filter(([c, x]) => x.rate && x.n >= MIN_C && CN[c]).sort((a, b) => b[1].n - a[1].n);
    const diffUS = s.rate[2] - N.rate[2];
    const loan = s.amt, payLo = pmt(s.rate[1], 360, loan), payHi = pmt(s.rate[3], 360, loan);
    const crumbs = [['Home', '/'], ['Mortgage rates', '/mortgage-rates'], [name, '/mortgage-rates/' + ss]];
    const sc = costSec(s, name);
    const faq = [
      [`What is the typical mortgage payment in ${name}?`, `About ${usd(sc.pay)} a month in principal and interest on the typical ${usd(s.amt)} loan at ${pct(s.rate[2])}, before property tax and insurance. About ${usd(sc.incNeed)} a year of income keeps that at 28% of gross pay.`],
      [`What is the average mortgage rate in ${name}?`, `Half of ${name} home buyers paid ${pct(s.rate[2])} or less on 30-year fixed loans closed in ${Y} (${num(s.n)} loans, HMDA), ${Math.abs(diffUS) < 0.0005 ? 'the same as' : pct(Math.abs(diffUS)) + (diffUS > 0 ? ' above' : ' below')} the US. Freddie Mac’s national average was ${pct(P.m30, 2)} in the ${WEEK}.`],
      [`How much do rates vary between ${name} buyers?`, `Most paid between ${range(s.rate)}. On the typical ${name} loan of ${usd(loan)}, that is ${usd(payLo)} versus ${usd(payHi)} a month, or ${usd((payHi - payLo) * 360)} over 30 years.`],
      [`Which lenders make the most home loans in ${name}?`, lenders.length ? `${lenders.slice(0, 5).map(([l, x]) => `${lname(l)} (typical rate ${pct(x.rate[2])})`).join('; ')}.` : 'No lender made enough loans to compare.'],
    ];
    const p = { path: '/mortgage-rates/' + ss, crumbs, mod, cta,
      title: T(`${name} mortgage rates today and what buyers really paid`, `${name} mortgage rates today and what buyers paid`, `${name} mortgage rates today`),
      desc: DS(`US average: ${pct(P.m30, 2)} (${WEEK}). Half of ${name} buyers paid ${pct(s.rate[2])} or less in ${Y}. Compare ${lenders.length ? `${Math.min(15, lenders.length)} lenders` : 'costs'} and ${counties.length} counties.`, `Half of ${name} buyers paid ${pct(s.rate[2])} or less on a 30-year fixed mortgage in ${Y}; most paid ${range(s.rate)}.`),
      main: hero(`${Y} home loans · ${name}`, `${name} mortgage rates`, `Half of ${name} buyers paid <b>${pct(s.rate[2])}</b> or less on a 30-year fixed loan in ${Y}${Math.abs(diffUS) < 0.0005 ? ', the same as the US' : `, ${pct(Math.abs(diffUS))} ${diffUS > 0 ? 'above' : 'below'} the US`}. Shopping well is worth ${usd((payHi - payLo) * 12)} a year on a typical loan.`,
        `<div style="margin-top:28px">${nowBox(s.amt, `the typical ${name} loan of ${usd(s.amt)}`, `There is no official daily rate for ${name}. In ${Y}, its buyers paid ${Math.abs(diffUS) < 0.0005 ? 'the same as' : `${pct(Math.abs(diffUS))} ${diffUS > 0 ? 'more than' : 'less than'}`} the US overall.`)}</div><div style="margin-top:14px">${rateRange(pts(s.rate), `${name} buyers`, { us: N.rate[2] })}</div>`)
        + sec(`Lenders in ${name}`, lenders.length ? lenderTable(lenders.slice(0, 15), st, { collapse: 5 }) : '<div class="card"><p class="prose" style="margin:0">Not enough loans per lender to compare.</p></div>', lenders.length ? `The biggest home lenders in ${name}, and the typical rate their buyers paid.${cheapest ? ` Lowest of these: <b>${esc(lname(cheapest[0]))}</b> at ${pct(cheapest[1].rate[2])}.` : ''}` : '')
        + sec(`What buying in ${name} costs`, sc.html, sc.lede)
        + sec(`How ${name} compares`, rankSec(s, stKeys.map((k) => H.states[k].state), 'states', `<div class="kv"><span>Versus the US typical rate</span><b>${pct(N.rate[2])}</b></div>`))
        + sec(`About ${name} buyers`, moreTabs(s, name))
        + (counties.length ? sec(`${name} counties`, `<div class="card"><input class="filter" type="search" placeholder="Search ${counties.length} counties" data-filter="cty-${st}" aria-label="Search counties"><div class="rows" id="cty-${st}" data-collapse="6">${counties.map(([c, x]) => `<a class="row" href="/mortgage-rates/${ss}/${slug(countyName(CN[c]))}"><div><div class="n">${esc(countyName(CN[c]))}</div><div class="m">Typical home ${usdK(x.pv)}</div></div><div class="rr"><div class="r">${pct(x.rate[2])}</div><div class="m">typical rate</div></div></a>`).join('')}</div></div>`, `Largest first.`, 'counties') : '')
        + callout(`Did you get a good rate?`, `See how your mortgage compares with ${name} buyers. Free, about a minute.`, cta, 'Check my mortgage')
        + faqBlock(faq)
        + readNext('income', 'incomeCard', 'cash', 'cashCard', 'two', 'tax', 'prices', 'close', 'down', 'pay')
        + sec('More', `<div class="chips wrap"><a class="chip" href="/auto-loans/${ss}">${name} car loans</a><a class="chip" href="/mortgage-rates">All states</a><a class="chip" href="/calculators/refinance">Refinance calculator</a><a class="chip" href="/rates">Today’s lender rates</a></div>`)
        + sources(SRCS, METHOD) };
    p.ld = [pageLd(p), crumbsLd(crumbs), faqLd(faq)];
    emit(out, head, body, p);

    for (const [c, x] of counties) {
      const cname = countyName(CN[c]), cs = slug(cname), d = x.rate[2] - s.rate[2];
      const cl = pmt(x.rate[1], 360, x.amt), ch = pmt(x.rate[3], 360, x.amt);
      const crumbs = [['Home', '/'], ['Mortgage rates', '/mortgage-rates'], [name, '/mortgage-rates/' + ss], [cname, `/mortgage-rates/${ss}/${cs}`]];
      const faq = [
        [`What mortgage rate did buyers get in ${cname}, ${name}?`, `Half paid ${pct(x.rate[2])} or less on 30-year fixed loans closed in ${Y} (${num(x.n)} loans, HMDA); most paid ${range(x.rate)}. ${name} as a whole: ${pct(s.rate[2])}.`],
        [`What does a typical home cost in ${cname}?`, `${usd(x.pv)} on these loans, with a typical loan of ${usd(x.amt)}.`],
        [`How much could a better rate save in ${cname}?`, `On the typical loan of ${usd(x.amt)}, paying ${pct(x.rate[1])} instead of ${pct(x.rate[3])} saves ${usd(ch - cl)} a month, ${usd((ch - cl) * 360)} over 30 years.`],
      ];
      const cc = costSec(x, cname);
      faq.push([`What is the monthly mortgage payment on a typical home in ${cname}?`, `About ${usd(cc.pay)} a month in principal and interest on the typical ${usd(x.amt)} loan at ${pct(x.rate[2])}, before property tax and insurance.${cc.close != null ? ` Buyers also needed about ${usd(cc.down + cc.close)} in cash for the down payment and closing costs.` : ''}`],
        [`What income do you need to buy in ${cname}?`, `About ${usd(cc.incNeed)} a year keeps the principal and interest on the typical loan at 28% of gross income, a common lender guideline. Taxes, insurance and other debts raise that.`]);
      const kv = (a, b) => `<div class="kv"><span>${a}</span><b>${b}</b></div>`;
      const cmp = `<div class="eyebrow" style="margin-top:18px">Compared with ${name}</div>` + kv('Typical rate', `${pct(x.rate[2])} vs ${pct(s.rate[2])}`) + kv('Home price', `${usdK(x.pv)} vs ${usdK(s.pv)}`);
      // Other counties: the 4 biggest plus up to 8 of similar size (just above and below this one by number of
      // loans), so every county page is linked from several siblings, not only from its state page.
      const ci = counties.findIndex(([k]) => k === c), big = counties.slice(0, 4).filter(([k]) => k !== c);
      const sim = []; for (let o = 1; sim.length < 8 && (ci - o >= 0 || ci + o < counties.length); o++) for (const j of [ci - o, ci + o]) if (j >= 0 && j < counties.length && sim.length < 8 && !big.some(([k]) => k === counties[j][0])) sim.push(counties[j]);
      const near = [...big, ...sim.sort((a, b) => b[1].n - a[1].n)];
      const cp = { path: `/mortgage-rates/${ss}/${cs}`, crumbs, mod, cta,
        title: T(`${cname}, ${st} mortgage rates: what buyers really paid`, `${cname}, ${st} mortgage rates: what buyers paid`, `${cname}, ${st} mortgage rates`),
        desc: DS(`Half of buyers in ${cname}, ${name} paid ${pct(x.rate[2])} or less on a 30-year fixed mortgage in ${Y}; most paid ${range(x.rate)}. Home prices and closing costs.`, `Half of buyers in ${cname}, ${st} paid ${pct(x.rate[2])} or less on a 30-year fixed mortgage in ${Y}; most paid ${range(x.rate)}.`),
        main: hero(`${Y} home loans · ${name}`, `Mortgage rates in ${esc(cname)}, ${name}`, `Half of buyers here paid <b>${pct(x.rate[2])}</b> or less on a 30-year fixed loan in ${Y}${Math.abs(d) < 0.0005 ? ', the same as the state' : `, ${pct(Math.abs(d))} ${d > 0 ? 'above' : 'below'} ${name} overall`}.`,
          `<div style="margin-top:28px">${rateRange([[25, x.rate[1]], [50, x.rate[2]], [75, x.rate[3]]], `${cname} buyers`, {})}</div><div style="margin-top:14px">${nowBox(x.amt, `the typical loan here, ${usd(x.amt)}`, `There is no official daily rate for ${esc(cname)}; the rates above are what its buyers paid in ${Y}.`)}</div>`)
          + sec('What buying here costs', cc.html, cc.lede)
          + sec(`How ${esc(cname)} compares`, rankSec(x, counties.map(([, y]) => y), `${name} counties with ${MIN_C}+ loans`, kv('Versus all of ' + name, `${Math.abs(d) < 0.0005 ? 'same rate' : `${pct(Math.abs(d))} ${d > 0 ? 'higher' : 'lower'}`}`) + kv('Versus the US typical rate', `${pct(N.rate[2])}`)))
          + sec('About buyers here', moreTabs(x, cname, cmp))
          + (lenders.length ? sec(`Biggest lenders in ${name}`, lenderTable(lenders.slice(0, 10), st, { collapse: 4 }), `Statewide; most also lend in ${esc(cname)}.`) : '')
          + callout('Did you get a good rate?', `See how your mortgage compares. Free, about a minute.`, cta, 'Check my mortgage')
          + faqBlock(faq)
          + readNext('income', 'cash', 'two', 'tax', 'payCard', 'score')
          + (near.length ? sec(`Other counties in ${name}`, `<div class="chips" style="flex-wrap:wrap">${near.map(([k]) => `<a class="chip" href="/mortgage-rates/${ss}/${slug(countyName(CN[k]))}">${esc(countyName(CN[k]))}</a>`).join('')}<a class="chip" href="/mortgage-rates/${ss}#counties">All ${counties.length} ${name} counties</a><a class="chip" href="/auto-loans/${ss}">${name} car loans</a></div>`) : '')
          + sources(SRCS, METHOD) };
      cp.ld = [pageLd(cp), crumbsLd(crumbs), faqLd(faq)];
      emit(out, head, body, cp);
    }
  }

  // Lenders
  const lenderKeys = Object.keys(LEND).sort((a, b) => LEND[b].reduce((t, [, s]) => t + s.n, 0) - LEND[a].reduce((t, [, s]) => t + s.n, 0));
  {
    const crumbs = [['Home', '/'], ['Mortgage lenders', '/mortgage-lenders']];
    const p = { path: '/mortgage-lenders', crumbs, mod, cta: '/check/mortgage',
      title: `Compare mortgage lender rates: what their buyers really paid`,
      desc: `${lenderKeys.length} US mortgage lenders compared by the rates their buyers actually paid in ${Y}, state by state.`,
      main: hero(`${Y} home loans · Lenders`, 'Mortgage lenders compared', `What each lender’s buyers actually paid on 30-year fixed home loans in ${Y}, compared with other lenders in the same state.`)
        + sec('Find a lender', `<div class="card"><input class="filter" type="search" placeholder="Search ${lenderKeys.length} lenders" data-filter="lenders" aria-label="Search lenders"><div class="rows" id="lenders" data-collapse="12">${lenderKeys.map((l) => `<a class="row" href="/mortgage-lenders/${LSLUG[l]}"><div><div class="n">${esc(lname(l))}</div><div class="m">${LEND[l].length} state${LEND[l].length > 1 ? 's' : ''}${isB(l) ? ' · builder-owned' : ''}</div></div><span class="go" style="margin:0"></span></a>`).join('')}</div></div>`, 'Biggest first. Search by name.')
        + callout('Is your mortgage rate a good one?', 'Add your loan and see how it compares. Free, about a minute.', '/check/mortgage', 'Check my mortgage')
        + readNext('low', 'lowCard', 'score', 'kinds', 'pay', 'refi')
        + sources(SRCS, METHOD) };
    p.ld = [pageLd(p), crumbsLd(crumbs)];
    emit(out, head, body, p);
  }
  for (const lei of lenderKeys) {
    const L = LEND[lei], ln = lname(lei), ls = LSLUG[lei], one = L.length === 1;
    const lt = /mortgage/i.test(ln) ? `${ln} rates` : `${ln} mortgage rates`;
    const vs = L.map(([st, s]) => [st, s, s.rate[2] - H.states[st].state.rate[2]]);
    const below = vs.filter((v) => v[2] < -0.0005).length;
    const more = lenderMore(lei, ln, isB(lei) ? ' This lender is owned by a home builder, and builders often pay to buy rates down on the new homes they sell.' : ''), hasK = (k) => more.kinds.includes(k);
    const also = [more.refi && 'refinance', hasK('fha') && 'FHA', hasK('va') && 'VA', hasK('jum') && 'jumbo'].filter(Boolean), alsoTxt = also.length > 1 ? also.slice(0, -1).join(', ') + ' and ' + also[also.length - 1] : also[0];
    const RT = more.refi ? [`${lt} and refinance rates: what people paid`, `${lt} and refinance rates people paid`, `${lt} and refinance rates`] : [];
    const RD = alsoTxt ? [`${lt} from real ${Y} loans, plus its ${alsoTxt} rates, closing costs and how many applicants it approved, next to all US lenders.`, `${lt} from real ${Y} loans, plus its ${alsoTxt} rates and approval odds, next to all US lenders.`] : [];
    const bnote = isB(lei) ? ' It is owned by a home builder, and builders often pay to buy rates down on the new homes they sell.' : '';
    if (!one) {
      const lo = Math.min(...L.map(([, s]) => s.rate[2])), hi = Math.max(...L.map(([, s]) => s.rate[2]));
      const tot = L.reduce((t, [, s]) => t + s.n, 0), med = (a) => { const v = a.filter((z) => z != null).sort((p, q) => p - q); return v.length ? v[Math.floor((v.length - 1) / 2)] : null; };
      const costMed = med(L.map(([, s]) => s.cost)), amtMed = med(L.map(([, s]) => s.amt));
      const crumbs = [['Home', '/'], ['Mortgage lenders', '/mortgage-lenders'], [ln, '/mortgage-lenders/' + ls]];
      const faq = [
        [`What mortgage rates did ${ln} buyers get in ${Y}?`, Math.abs(hi - lo) < 0.0005 ? `In all ${L.length} states we cover, the typical rate its buyers paid was ${pct(lo)} (30-year fixed, HMDA).` : `Across the ${L.length} states we cover, the typical rate its buyers paid ranged from ${pct(lo)} to ${pct(hi)} (30-year fixed, HMDA).`],
        [`Is ${ln} cheaper than other lenders?`, `Its buyers’ typical rate was below the state’s in ${below} of ${L.length} states. Buyers differ between lenders (credit, down payment, points paid), so compare quotes for your own loan.${bnote}`],
        ...more.faq,
      ];
      const p = { path: '/mortgage-lenders/' + ls, crumbs, mod, cta: '/check/mortgage',
        title: T(...RT, `${lt}: what buyers really paid, by state`, `${lt}: what buyers really paid`, `${lt}: what buyers paid`, `${lt} by state`, lt),
        desc: DS(...RD, `${lt} in ${L.length} states: the typical rate its buyers paid in ${Y}, against all lenders in each state. Lower than the state in ${below} of ${L.length}.`, `${lt} in ${L.length} states: the typical rate its buyers paid in ${Y}, against all lenders in each state.`),
        main: hero(`${Y} home loans · Lender`, esc(lt), `What ${esc(ln)}’s buyers actually paid on 30-year fixed home loans in ${Y}, against every lender in the same state. Lower than the state in <b>${below} of ${L.length}</b> states.${bnote}${aka(lei)}`, `<div style="margin-top:28px">${pubBox(lei, ln)}</div>`)
          + sec('By state', `<div class="card tw">${table([['State'], ['Its typical rate'], ['vs. the state'], ['A month', { num: 1, hideS: 1 }], ['Share', { num: 1, hideS: 1 }]], vs.map(([st, s, d]) => { const S0 = H.states[st].state, m = pmt(s.rate[2], 360, s.amt) - pmt(S0.rate[2], 360, s.amt); return [[`<a href="/mortgage-lenders/${ls}/${stSlug(st)}">${STATES[st]}</a><small>${num(s.n)} loans</small>`], [`<b>${pct(s.rate[2])}</b><small>state ${pct(S0.rate[2])}</small>`, s.rate[2]], [Math.abs(d) < 0.0005 ? 'Same' : `<span style="color:${d > 0 ? '#A5512B' : '#3D7A55'}">${d > 0 ? '+' : '−'}${pct(Math.abs(d))}</span>`, d], [Math.abs(m) < 1 ? '—' : `${m > 0 ? '+' : '−'}${usd(Math.abs(m))}`, m], [pct(s.n / S0.n * 100, 1), s.n / S0.n]]; }), { collapse: 8, note: 'Typical rate = half of buyers paid less. Green: lower than the state. A month: extra (or saved) principal and interest on its typical loan in that state, at its rate versus the state’s. Share: its part of the state’s loans.' })}</div>`)
          + sec('At a glance', `<div class="card">${kv2('30-year fixed home loans', num(tot))}${kv2('States with 100+ loans', String(L.length))}${kv2('Biggest state', `${STATES[L[0][0]]} (${num(L[0][1].n)} loans)`)}${kv2('Lowest typical rate', `${pct(lo)} · ${lo === hi ? 'every state' : vs.filter((v) => Math.abs(v[1].rate[2] - lo) < 0.0005).map((v) => STATES[v[0]]).slice(0, 3).join(', ')}`)}${lo === hi ? '' : kv2('Highest typical rate', `${pct(hi)} · ${vs.filter((v) => Math.abs(v[1].rate[2] - hi) < 0.0005).map((v) => STATES[v[0]]).slice(0, 3).join(', ')}`)}${costMed != null ? kv2('Typical closing costs (middle state)', usd(costMed)) : ''}${kv2('Typical loan (middle state)', usd(amtMed))}<p class="note">From HMDA ${Y}: 30-year fixed conventional loans for homes the buyer lives in.</p></div>`)
          + more.html
          + callout('Got a quote or a loan already?', 'See how it compares with borrowers like you. Free, about a minute.', '/check/mortgage', 'Check my mortgage')
          + faqBlock(faq) + readNext('low', 'lowCard', 'score', 'kinds', 'denied', 'pay', 'refi', 'keep')
          + sources(SRCS, METHOD + LMETHOD + ` Lender: ${esc(fullName(lei))} (LEI ${lei}).`) };
      p.ld = [pageLd(p), crumbsLd(crumbs), faqLd(faq)];
      emit(out, head, body, p);
    }
    for (const [st, s, d] of vs) {
      const name = STATES[st], ss = stSlug(st), S0 = H.states[st].state, cta = `/check/mortgage?st=${st}`;
      const peers = Object.entries(H.states[st].lenders).filter(([, x]) => x.rate && x.n >= MIN_L).sort((a, b) => b[1].n - a[1].n);
      const yr = (pmt(s.rate[2], 360, s.amt) - pmt(S0.rate[2], 360, s.amt)) * 12;
      const here = one ? `/mortgage-lenders/${ls}` : `/mortgage-lenders/${ls}/${ss}`;
      if (one) mortRedirects.push([`/mortgage-lenders/${ls}/${ss}`, here]);
      const crumbs = one ? [['Home', '/'], ['Mortgage lenders', '/mortgage-lenders'], [ln, here]] : [['Home', '/'], ['Mortgage lenders', '/mortgage-lenders'], [ln, '/mortgage-lenders/' + ls], [name, here]];
      const faq = [
        [`What rate did ${ln} give buyers in ${name}?`, `Half of its ${name} buyers paid ${pct(s.rate[2])} or less on 30-year fixed loans closed in ${Y}; most paid ${range(s.rate)}. Across all ${name} lenders: ${pct(S0.rate[2])}.`],
        [`How big is ${ln} in ${name}?`, `It made ${num(s.n)} of the ${num(S0.n)} 30-year fixed home loans in ${name} in ${Y} (${(s.n / S0.n * 100).toFixed(1)}%).`],
        [`What were ${ln}’s closing costs in ${name}?`, s.cost != null ? `Typically ${usd(s.cost)}, against ${usd(S0.cost)} across ${name}.` : 'Not reported.'],
        [`What is the monthly payment on a typical ${ln} loan in ${name}?`, `About ${usd(pmt(s.rate[2], 360, s.amt))} in principal and interest on its typical ${usd(s.amt)} loan at ${pct(s.rate[2])}, against ${usd(pmt(S0.rate[2], 360, s.amt))} at the ${name} typical rate.`],
        ...(one ? more.faq : []),
      ];
      const p = { path: here, crumbs, mod, cta,
        title: one ? T(...RT, `${lt}: what ${name} buyers paid`, `${lt}: what buyers paid`, `${lt} in ${st}`, lt) : T(`${lt} in ${name}: what buyers paid`, `${lt} in ${name}`, `${lt} in ${st} (${Y})`, `${lt} in ${st}`, `${st}: ${lt}`),
        desc: DS(...(one ? RD : []), `Half of ${ln}’s ${name} buyers paid ${pct(s.rate[2])} or less on a 30-year fixed mortgage in ${Y}, against ${pct(S0.rate[2])} for all ${name} lenders. Closing costs compared.`, `Half of ${ln}’s ${name} buyers paid ${pct(s.rate[2])} or less on a 30-year fixed mortgage in ${Y}, against ${pct(S0.rate[2])} for all ${name} lenders.`),
        main: hero(`${Y} home loans · ${name}`, `${esc(lt)} in ${name}`, `${Math.abs(d) < 0.0005 ? 'The same as' : `<b>${pct(Math.abs(d))} ${d > 0 ? 'higher' : 'lower'}</b> than`} the typical ${name} rate${Math.abs(yr) >= 1 ? `, about ${usd(Math.abs(yr))} a year ${d > 0 ? 'more' : 'less'} on a typical loan` : ''}.${bnote}${one ? aka(lei) : ''}`,
          `<div style="margin-top:24px">${pubBox(lei, ln)}</div>` + kpis(null, [[pct(s.rate[2]), `Typical rate, ${esc(ln)}`], [pct(S0.rate[2]), `Typical rate, all ${name} lenders`], [s.cost != null ? usd(s.cost) : '—', `Typical closing costs (state: ${usd(S0.cost)})`]]))
          + sec(`What ${esc(ln)}’s rate means in dollars`, `<div class="card">${kv2(`Monthly payment at ${pct(s.rate[2])}`, usd(pmt(s.rate[2], 360, s.amt)))}${kv2(`At the ${name} typical rate, ${pct(S0.rate[2])}`, usd(pmt(S0.rate[2], 360, s.amt)))}${kv2('Difference over 30 years', Math.abs(yr) < 1 ? 'about the same' : `${usd(Math.abs(yr) * 30)} ${d > 0 ? 'more' : 'less'}`)}${s.cost != null ? kv2('Closing costs versus the state', `${usd(s.cost)} vs ${usd(S0.cost)}`) : ''}<p class="note">Principal and interest on ${esc(ln)}’s typical ${name} loan of ${usd(s.amt)}, 30-year fixed.</p></div>`)
          + (one ? more.html : '')
          + sec(`Where ${esc(ln)} ranks in ${name}`, (() => { const pr = peers.map(([, y]) => y); const inP = pr.includes(s); const all = inP ? pr : [...pr, s]; const byN = [...all].sort((a, b) => b.n - a.n).indexOf(s) + 1; return rankSec(s, all, `biggest ${name} home lenders in our data (each with ${MIN_L}+ loans)`, kv2('Size', `${ord(byN)} biggest of ${all.length} · ${pct(s.n / S0.n * 100, 1)} of ${name} loans`)); })())
          + sec(`Other lenders in ${name}`, lenderTable(peers.slice(0, 15), st, { collapse: 5 }))
          + callout(`Got a quote from ${esc(ln)}?`, 'See how it compares with other buyers. Free, about a minute.', cta, 'Check my mortgage')
          + faqBlock(faq)
          + readNext('low', 'score', 'kinds', 'pay', 'extra', 'refi')
          + sec('More', `<div class="chips wrap">${one ? '' : `<a class="chip" href="/mortgage-lenders/${ls}">${esc(ln)} in all states</a>${alsoTxt ? `<a class="chip" href="/mortgage-lenders/${ls}#loan-types">Its ${alsoTxt} rates</a>` : ''}`}<a class="chip" href="/mortgage-rates/${ss}">${name} mortgage rates</a><a class="chip" href="/mortgage-lenders">All lenders</a></div>`)
          + sources(SRCS, METHOD + LMETHOD + ` Lender: ${esc(fullName(lei))} (LEI ${lei}).`) };
      p.ld = [pageLd(p), crumbsLd(crumbs), faqLd(faq)];
      emit(out, head, body, p);
    }
  }
}

export function buildProgrammatic(out, head = '', body = '') {
  pages.length = 0;
  const reportCss = fs.readFileSync(path.join(root, 'source/report/report.css'), 'utf8');
  const js = fs.readFileSync(path.join(SRC, 'data-pages.js'), 'utf8');
  VER = crypto.createHash('md5').update(reportCss + CSS + js).digest('hex').slice(0, 8);
  fs.mkdirSync(path.join(out, 'css'), { recursive: true });
  fs.mkdirSync(path.join(out, 'js'), { recursive: true });
  fs.writeFileSync(path.join(out, 'css/data-pages.css'), reportCss + CSS);
  fs.writeFileSync(path.join(out, 'js/data-pages.js'), js);
  buildAuto(out, head, body);
  buildMortgage(out, head, body);
  // Keep vercel.json's one-state lender redirects in step with the pages (only rewrites the file when they change).
  if (mortRedirects.length) {
    const vf = path.join(root, 'vercel.json'), v = JSON.parse(fs.readFileSync(vf, 'utf8'));
    const keep = (v.redirects || []).filter((r) => !r.source.startsWith('/mortgage-lenders/'));
    const next = [...keep, ...mortRedirects.map(([source, destination]) => ({ source, destination, permanent: true }))];
    if (JSON.stringify(next) !== JSON.stringify(v.redirects)) { v.redirects = next; fs.writeFileSync(vf, JSON.stringify(v, null, 2) + '\n'); }
  }
  const sm = path.join(out, 'sitemap.xml');
  if (fs.existsSync(sm)) {
    const x = fs.readFileSync(sm, 'utf8');
    const add = pages.filter((p) => !x.includes(`fyi${p.path}<`)).map((p) => `  <url><loc>${SITE}${p.path}</loc><lastmod>${p.mod}</lastmod></url>\n`).join('');
    if (add) fs.writeFileSync(sm, x.replace('</urlset>', add + '</urlset>'));
  }
  console.log('programmatic pages', pages.length);
  return pages;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const idx = fs.readFileSync(path.join(root, 'site/index.html'), 'utf8');
  const head = (idx.match(/<!-- Google Tag Manager -->[\s\S]*?gtag\('config'[^<]*<\/script>/) || [''])[0];
  const body = (idx.match(/<noscript><iframe src="https:\/\/www\.googletagmanager[\s\S]*?<\/noscript>/) || [''])[0];
  buildProgrammatic(path.join(root, 'site'), head, body);
}

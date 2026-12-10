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
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://loanrates.fyi';
const SRC = path.join(root, 'source/programmatic');

const STATES = { AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California', CO: 'Colorado', CT: 'Connecticut', DE: 'Delaware', DC: 'District of Columbia', FL: 'Florida', GA: 'Georgia', HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois', IN: 'Indiana', IA: 'Iowa', KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland', MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota', MS: 'Mississippi', MO: 'Missouri', MT: 'Montana', NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey', NM: 'New Mexico', NY: 'New York', NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania', RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VT: 'Vermont', VA: 'Virginia', WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming' };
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

// ---------- shared page shell ----------
const CSS = `
.crumbs{font-size:13px;color:#8A847A;padding-top:28px;display:flex;flex-wrap:wrap;gap:6px}.crumbs a{color:#8A847A}.crumbs a:hover{color:#9D7A33}
.hero{padding-top:20px}
.pill{display:inline-block;font-size:12px;border:1px solid #E2DCCB;border-radius:999px;padding:3px 10px;color:#5C6879;margin:0 6px 6px 0}
.links{display:flex;flex-wrap:wrap;gap:8px}.links a{border:1px solid #DCE4EF;background:#fff;border-radius:999px;padding:8px 14px;font-size:14px}.links a:hover{border-color:#D7C397}.links a.on{background:#26334B;border-color:#26334B;color:#fff}
.grid3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.grid3 a{display:flex;justify-content:space-between;gap:8px;padding:10px 0;border-top:1px solid #F0EDE5;font-size:15px}.grid3 a span{color:#8A847A;font-size:13px;white-space:nowrap}
tr.hl td{background:#FBF7EC;font-weight:600}
.tw{overflow-x:auto}
table.t td small{display:block;font-size:12px;color:#8A847A;font-weight:400}
.calc{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-bottom:14px}
.calc label{font-size:13px;color:#5C6879;display:flex;flex-direction:column;gap:6px}
.calc input{font:inherit;font-size:16px;padding:10px 12px;border:1px solid #DCE4EF;border-radius:12px;background:#fff;color:#26334B;width:100%}
.out{display:flex;gap:28px;flex-wrap:wrap}.out div{font-size:14px;color:#5C6879}.out b{display:block;font-size:28px;color:#26334B;font-weight:600;letter-spacing:-.02em}
.faq details{border-top:1px solid #F0EDE5;padding:14px 0}.faq summary{cursor:pointer;font-weight:600;font-size:17px;list-style:none}.faq summary::-webkit-details-marker{display:none}.faq summary:after{content:'+';float:right;color:#9D7A33}.faq details[open] summary:after{content:'–'}.faq p{font-size:16px;line-height:1.6;color:#5C6879;margin:10px 0 0}
.prose{font-size:17px;line-height:1.65;color:#3D4A61;max-width:760px}.prose p{margin:0 0 14px}
.kpi{font-size:13px;color:#8A847A}
.foot-links{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:18px;margin-bottom:24px}.foot-links b{display:block;color:#26334B;font-weight:600;margin-bottom:6px}.foot-links a{display:block;color:#5C6879;line-height:1.9}
@media (max-width:900px){.grid3{grid-template-columns:repeat(2,minmax(0,1fr))}.foot-links{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (max-width:560px){.grid3{grid-template-columns:minmax(0,1fr)}.calc{grid-template-columns:minmax(0,1fr)}.out b{font-size:24px}.faq summary{font-size:16px}.prose{font-size:16px}}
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
<link rel="stylesheet" href="/css/data-pages.css">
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
 <div><b>Auto loans</b><a href="/auto-loans">Car loan rates by state</a><a href="/check/auto-loan">Check my car loan</a><a href="/calculators">Calculators</a></div>
 <div><b>Mortgages</b><a href="/mortgage-rates">Mortgage rates by state</a><a href="/mortgage-lenders">Mortgage lenders compared</a><a href="/check/mortgage">Check my mortgage</a></div>
 <div><b>Data</b><a href="/rates">Today's lender rates</a><a href="/report">Borrowing cost report</a><a href="/report/calculator">Borrowing cost calculator</a></div>
 <div><b>Learn</b><a href="/blog">Guides</a><a href="/learn">Borrowing 101</a><a href="/stories">Borrower stories</a></div>
</div>
loanrates.fyi shows published rates and official data for information only. It is not a lender and does not make loans. ${esc(p.foot || '')}</div></footer>
${p.script ? `<script>${p.script}</script>` : ''}
</body>
</html>
`;
}
const crumbsLd = (crumbs) => ({ '@type': 'BreadcrumbList', itemListElement: crumbs.map(([name, u], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + u })) });
const pageLd = (p) => ({ '@type': 'WebPage', '@id': SITE + p.path, url: SITE + p.path, name: p.title, description: p.desc, inLanguage: 'en-US', dateModified: p.mod, isPartOf: { '@type': 'WebSite', name: 'loanrates.fyi', url: SITE + '/' } });
const faqLd = (faq) => ({ '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a.replace(/<[^>]+>/g, '') } })) });
const faqHtml = (faq) => `<div class="card faq">${faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${a}</p></details>`).join('')}</div>`;
const sec = (title, inner, lede) => `<section><div class="sh"><h2 class="serif">${title}</h2><div class="rule"></div></div>${lede ? `<p class="lede">${lede}</p>` : ''}${inner}</section>`;
const callout = (h, p, href, btn) => `<div class="callout"><div><h2 class="serif">${h}</h2><p>${p}</p></div><a href="${href}" class="btn-gold">${btn}</a></div>`;
const statCards = (arr) => `<div class="stats">${arr.map(([n, l, s]) => `<div class="card stat"><div class="n">${n}</div><div class="l">${l}</div>${s ? `<div class="s">${s}</div>` : ''}</div>`).join('')}</div>`;
const srcList = (arr) => `<ol class="src">${arr.map(([t, u]) => `<li>${u ? `<a href="${u}" target="_blank" rel="noopener">${esc(t)}</a>` : esc(t)}</li>`).join('')}</ol>`;

const pages = [];
function emit(out, head, body, p) {
  const file = path.join(out, p.path.slice(1) + '.html');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, shell(p, head, body));
  pages.push(p);
}

// ---------- AUTO ----------
const TIERS = [
  { key: 'credit-score-781-850', lo: 781, hi: 850, fico: '780+' },
  { key: 'credit-score-661-780', lo: 661, hi: 780, fico: '720–779' },
  { key: 'credit-score-601-660', lo: 601, hi: 660, fico: '620–659' },
  { key: 'credit-score-501-600', lo: 501, hi: 600, fico: 'Under 620' },
  { key: 'credit-score-300-500', lo: 300, hi: 500, fico: 'Under 620' },
];
const TIP = {
  0: 'You are already in the best tier. The rate you get now depends mostly on where you borrow, the loan term and the car’s age. Carmakers’ own finance arms often run promotional rates on new cars, which pulls this tier’s average down, so get a credit union quote and compare it with the dealer’s offer.',
  1: 'Prime is a wide band. Lenders price in smaller steps inside it, so a borrower at 760 usually sees a better offer than one at 670. Paying card balances below 30% of their limits before you apply is the quickest lever.',
  2: 'Near prime is where the jump in price is steepest. Two things move borrowers up fastest: bringing any late account current and paying revolving balances down before the lender pulls your credit.',
  3: 'Subprime loans cost two to three times what prime borrowers pay. A larger down payment, a shorter term, a cheaper car or a co-signer with stronger credit all lower the rate or the amount at risk.',
  4: 'At this tier, a loan of any size is expensive. Credit unions are often more flexible than dealer-arranged financing, and paying cash for a cheaper car while rebuilding credit can save thousands.',
};

function buildAuto(out, head, body) {
  const R = JSON.parse(fs.readFileSync(path.join(root, 'source/report/data.json'), 'utf8'));
  const A = R.auto;
  const rates = JSON.parse(fs.readFileSync(path.join(root, 'data/rates.json'), 'utf8'));
  const ELIG = JSON.parse(fs.readFileSync(path.join(SRC, 'lenders-auto.json'), 'utf8'));
  const today = new Date().toISOString().slice(0, 10);
  const fresh = (r) => (Date.parse(today) - Date.parse(r.checked)) / 864e5 <= 14;
  const autoRows = rates.rows.filter((r) => r.cat === 'Auto' && typeof r.value === 'number' && fresh(r));
  const tiers = A.tiers.map((t, i) => ({ ...TIERS[i], name: t[0], band: t[1].replace(' to ', '–'), nw: t[2], used: t[3] }));
  tiers.forEach((t) => {
    t.newPay = pmt(t.nw, A.newTerm, A.newLoan); t.newInt = t.newPay * A.newTerm - A.newLoan;
    t.usedPay = pmt(t.used, A.usedTerm, A.usedLoan); t.usedInt = t.usedPay * A.usedTerm - A.usedLoan;
  });
  const S = R.states;
  const rankAuto = Object.keys(S).sort((a, b) => S[b].auto - S[a].auto);
  const lendersFor = (st) => autoRows.filter((r) => { const e = ELIG[r.key.split('/')[0]]; return e && (e.all || (e.states || []).includes(st)); })
    .map((r) => ({ ...r, el: ELIG[r.key.split('/')[0]] })).sort((a, b) => a.value - b.value);
  const SRCS = [[A.src, A.url], [A.bankSrc, A.bankUrl], [R.stateSrc.debt[0], R.stateSrc.debt[1]], ['loanrates.fyi lender feed: each credit union’s own published rates, checked dates shown', '/rates']];
  const mod = R.published;
  const tierTable = (hl) => `<div class="card tw"><table class="t"><tr><th>Credit tier</th><th>New car APR</th><th>Used car APR</th><th>New: payment</th><th>New: total interest</th></tr>${tiers.map((t, i) => `<tr${i === hl ? ' class="hl"' : ''}><td>${t.name}<small>${t.band}</small></td><td>${pct(t.nw, 2)}</td><td>${pct(t.used, 2)}</td><td>${usd(t.newPay)}/mo</td><td>${usd(t.newInt)}</td></tr>`).join('')}</table><p class="note">Average APRs by VantageScore tier, ${A.src.split(', ').pop()}. Payments are our calculation on the average new-car loan (${usd(A.newLoan)} over ${A.newTerm} months).<sup><a href="${A.url}" target="_blank" rel="noopener">source</a></sup></p></div>`;
  const lenderTable = (st, ls) => ls.length ? `<div class="card tw"><table class="t"><tr><th>Credit union</th><th>Loan</th><th>APR from</th><th>Checked</th></tr>${ls.map((r) => `<tr><td><a href="${r.url}" target="_blank" rel="noopener">${esc(r.lender)}</a><small>${esc(r.el.states && !r.el.all ? (r.el.partial && r.el.partial.includes(st) ? 'Parts of ' + STATES[st] + ' only' : 'Open to ' + STATES[st]) : 'Open nationwide, with conditions')}</small></td><td>${esc(r.loan)}</td><td><b data-rk="${esc(r.lender + '|' + r.loan)}">${pct(r.value, 2)}</b></td><td data-rc="${esc(r.lender + '|' + r.loan)}">${fmtDate(r.checked)}</td></tr>`).join('')}</table><p class="note">“APR from” is each credit union’s lowest published rate, for its best credit tier. Who can join: ${[...new Set(ls.map((r) => r.el))].map((e) => `<a href="${e.url}" target="_blank" rel="noopener">${esc(e.name)}</a>: ${esc(e.who)}`).join(' ')}</p></div>` : `<div class="card"><p class="prose" style="margin:0">None of the credit unions in our lender feed takes members from ${STATES[st]} by where they live. Navy Federal and First Tech are open nationwide to people who meet their conditions (military ties, or joining a partner association).</p></div>`;
  // After load, /api/rates (re-read from each lender's page, cached 3h) replaces the baked rate and date.
  // Rows: [cat, lender, channel, loan, type, rate, apr, fees, basis, src, url, checked].
  const liveScript = `(function(){try{fetch('/api/rates').then(function(r){return r.ok?r.json():null}).then(function(d){if(!d||!d.rows)return;var q=function(a,k){return [].filter.call(document.querySelectorAll('['+a+']'),function(e){return e.getAttribute(a)===k})[0]};d.rows.forEach(function(r){if(r[0]!=='Auto'||!/^\\d+(\\.\\d+)?%$/.test(r[6]))return;var k=r[1]+'|'+r[3],a=q('data-rk',k),c=q('data-rc',k);if(a){a.textContent=r[6];a.setAttribute('data-ok','1');if(c&&r[11])c.textContent=r[11];}});if(d.rows.some(function(r){return r[0]==='Auto'}))[].forEach.call(document.querySelectorAll('[data-rk]:not([data-ok])'),function(e){var t=e.closest('tr');if(t)t.style.display='none'})}).catch(function(){})}catch(e){}})();`;
  const calcScript = (rate, amt, n) => `(function(){var f=function(id){return document.getElementById(id)};function u(){var p=+f('ca').value||0,r=+f('cr').value||0,n=+f('cn').value||1,i=r/1200,m=i?p*i/(1-Math.pow(1+i,-n)):p/n;f('cm').textContent='$'+Math.round(m).toLocaleString('en-US');f('ci').textContent='$'+Math.round(m*n-p).toLocaleString('en-US');}['ca','cr','cn'].forEach(function(id){f(id).addEventListener('input',u)});u();})();`;
  const calc = (rate, amt, n) => `<div class="card"><div class="calc"><label>Loan amount ($)<input id="ca" type="number" inputmode="decimal" value="${amt}"></label><label>APR (%)<input id="cr" type="number" inputmode="decimal" step="0.01" value="${rate}"></label><label>Months<input id="cn" type="number" inputmode="numeric" value="${n}"></label></div><div class="out"><div><b id="cm"></b>Monthly payment</div><div><b id="ci"></b>Total interest</div></div></div>`;

  // Hub
  {
    const crumbs = [['Home', '/'], ['Car loan rates', '/auto-loans']];
    const faq = [
      ['What is the average car loan rate right now?', `New-car loans averaged ${pct(tiers[1].nw, 2)} APR for prime borrowers and ${pct(tiers[0].nw, 2)} for super-prime borrowers in ${A.src.split(', ').pop()}, according to Experian. Commercial banks charged ${pct(A.bank, 2)} on 60-month new-car loans (${A.bankSrc.split(', ').pop()}, Federal Reserve).`],
      ['How much does credit score change a car loan?', `On the average new-car loan of ${usd(A.newLoan)} over ${A.newTerm} months, a super-prime borrower pays about ${usd(tiers[0].newInt)} in interest and a deep-subprime borrower about ${usd(tiers[4].newInt)}, a gap of ${usd(tiers[4].newInt - tiers[0].newInt)}.`],
      ['Are car loan rates different by state?', 'Lenders price mainly on credit score, loan term, the car’s age and where you borrow, not on your state. What does differ by state is which credit unions you can join, how much car debt people carry and local taxes and fees.'],
    ];
    const p = { path: '/auto-loans', crumbs, mod, cta: '/check/auto-loan', og: 'rates',
      title: 'Car loan rates by state and credit score (' + R.edition + ') | loanrates.fyi',
      desc: `Average car loan APRs by credit score (${pct(tiers[0].nw, 2)} to ${pct(tiers[4].nw, 2)} for new cars), what they cost on a typical loan, and credit unions you can join in each state.`,
      main: `<div class="hero"><div class="eyebrow">${R.edition} · Car loans</div><h1>Car loan rates by state and credit score</h1><p class="dek">Your credit score sets most of your car loan rate. Here is what each credit tier pays on average, what that costs on a typical loan, and which credit unions lend in your state.</p>
${statCards([[pct(tiers[0].nw, 2), 'Average new-car APR, credit 781 to 850', 'Experian'], [pct(tiers[2].nw, 2), 'Average new-car APR, credit 601 to 660', 'Experian'], [pct(A.bank, 2), 'Bank average, 60-month new car', 'Federal Reserve G.19'], [usd(tiers[4].newInt - tiers[0].newInt), 'Extra interest at the lowest tier vs the highest, average new-car loan', 'Our calculation']])}</div>
${sec('What each credit tier pays', tierTable(-1))}
${sec('Pick your state', `<div class="card grid3">${Object.keys(STATES).map((st) => `<a href="/auto-loans/${stSlug(st)}">${STATES[st]}<span>${usd(S[st].auto)} car debt/person</span></a>`).join('')}</div>`, 'Each state page shows the credit unions you can join there, local car-debt figures and a page for every credit tier.')}
${callout('Is your car loan rate a good one?', 'Add your loan and see how it compares with borrowers like you. Free, about a minute.', '/check/auto-loan', 'Check my car loan')}
${sec('Questions', faqHtml(faq))}
${sec('Sources', srcList(SRCS))}`,
    };
    p.ld = [pageLd(p), crumbsLd(crumbs), faqLd(faq)];
    emit(out, head, body, p);
  }

  for (const st of Object.keys(STATES)) {
    const name = STATES[st], ss = stSlug(st), cta = `/check/auto-loan?st=${st}`;
    const ls = lendersFor(st), rank = rankAuto.indexOf(st) + 1, debt = S[st].auto;
    const best = ls[0];
    const stateDebt = `<div class="card"><p class="prose" style="margin:0">People in ${name} with a credit file carry <b>${usd(debt)}</b> of car-loan debt on average, ${ord(rank)} highest of the 50 states and DC (highest: ${STATES[rankAuto[0]]}, ${usd(S[rankAuto[0]].auto)}; lowest: ${STATES[rankAuto[50]]}, ${usd(S[rankAuto[50]].auto)}).<sup><a href="${R.stateSrc.debt[1]}" target="_blank" rel="noopener">NY Fed</a></sup></p></div>`;
    // State hub
    {
      const crumbs = [['Home', '/'], ['Car loan rates', '/auto-loans'], [name, '/auto-loans/' + ss]];
      const faq = [
        [`What is a good car loan rate in ${name}?`, `A good rate is one at or below the average for your credit tier. In ${A.src.split(', ').pop()}, prime borrowers (661 to 780) averaged ${pct(tiers[1].nw, 2)} on new cars and ${pct(tiers[1].used, 2)} on used cars; super-prime borrowers averaged ${pct(tiers[0].nw, 2)}.${best ? ` The lowest published rate we track from a credit union open to ${name} residents is ${pct(best.value, 2)} (${best.lender}, ${best.loan.toLowerCase()}).` : ''}`],
        [`How much car debt do people in ${name} have?`, `${usd(debt)} per person with a credit file, ${ord(rank)} highest of 51 (New York Fed, ${R.stateSrc.debt[0].match(/Q\d \d{4}/)[0]}).`],
        [`Which credit unions offer car loans in ${name}?`, ls.length ? `In our lender feed: ${[...new Set(ls.map((r) => r.lender))].join(', ')}. Each has its own membership rules, listed on this page.` : `None of the credit unions in our feed takes members by living in ${name}; Navy Federal and First Tech are open nationwide to people who meet their conditions.`],
      ];
      const p = { path: '/auto-loans/' + ss, crumbs, mod, cta, og: 'rates',
        title: `Car loan rates in ${name} by credit score (${R.edition}) | loanrates.fyi`,
        desc: `${name} car loan rates by credit score: average APRs from ${pct(tiers[0].nw, 2)} to ${pct(tiers[4].nw, 2)}, payments on a typical loan, credit unions open to ${name} residents and local car-debt data.`,
        main: `<div class="hero"><div class="eyebrow">${R.edition} · ${name}</div><h1>Car loan rates in ${name}</h1><p class="dek">What ${name} drivers pay depends mostly on credit score and where they borrow. Pick your credit tier for a full breakdown.</p>
${statCards([[pct(tiers[1].nw, 2), 'Average new-car APR, prime credit (661 to 780)', 'Experian'], [pct(tiers[1].used, 2), 'Average used-car APR, prime credit', 'Experian'], [best ? pct(best.value, 2) : pct(A.bank, 2), best ? `Lowest credit union rate open to ${name}` : 'Bank average, 60-month new car', best ? best.lender : 'Federal Reserve G.19'], [usd(debt), `Car debt per person in ${name}`, `${ord(rank)} highest of 51`]])}</div>
${sec('Your credit score', `<div class="links">${tiers.map((t) => `<a href="/auto-loans/${ss}/${t.key}">${t.band} · ${t.name}</a>`).join('')}</div>`)}
${sec('What each credit tier pays', tierTable(-1))}
${sec(`Credit unions open to ${name} residents`, lenderTable(st, ls), 'Credit unions often price car loans well below the bank average. These are the ones in our lender feed that take members from ' + name + '.')}
${sec(`Car debt in ${name}`, stateDebt)}
${callout(`Paying too much on your car in ${name}?`, 'Add your loan and see how your rate compares. Free, about a minute.', cta, 'Check my car loan')}
${sec('Questions', faqHtml(faq))}
${sec('Other states', `<div class="links">${Object.keys(STATES).filter((x) => x !== st).map((x) => `<a href="/auto-loans/${stSlug(x)}">${STATES[x]}</a>`).join('')}</div>`)}
${sec('Sources', srcList(SRCS))}`,
        script: liveScript };
      p.ld = [pageLd(p), crumbsLd(crumbs), faqLd(faq)];
      emit(out, head, body, p);
    }
    // State x credit tier
    tiers.forEach((t, i) => {
      const up = i > 0 ? tiers[i - 1] : null;
      const cta2 = `/check/auto-loan?st=${st}&fico=${encodeURIComponent(t.fico)}`;
      const crumbs = [['Home', '/'], ['Car loan rates', '/auto-loans'], [name, '/auto-loans/' + ss], [`Credit ${t.band}`, `/auto-loans/${ss}/${t.key}`]];
      const vsBest = best ? `${best.lender} publishes rates from ${pct(best.value, 2)} for its best tier; ` : '';
      const faq = [
        [`What car loan rate can I get in ${name} with a ${t.lo === 300 ? '500' : t.lo + 19} credit score?`, `Borrowers in the ${t.name.toLowerCase()} tier (${t.band}) averaged ${pct(t.nw, 2)} APR on new cars and ${pct(t.used, 2)} on used cars nationally in ${A.src.split(', ').pop()} (Experian). Lenders do not set different rates by state; your exact offer depends on the lender, term and car.`],
        [`What would my payment be on a new car?`, `At ${pct(t.nw, 2)} on the average new-car loan (${usd(A.newLoan)}, ${A.newTerm} months), about ${usd(t.newPay)} a month and ${usd(t.newInt)} in total interest. On the average used-car loan (${usd(A.usedLoan)}, ${A.usedTerm} months) at ${pct(t.used, 2)}: ${usd(t.usedPay)} a month.`],
        up ? [`How much would a better credit score save?`, `Moving up to the ${up.name.toLowerCase()} tier (${up.band}) cuts the average new-car APR from ${pct(t.nw, 2)} to ${pct(up.nw, 2)}: ${usd(t.newPay - up.newPay)} a month, or ${usd(t.newInt - up.newInt)} over the loan.`]
          : [`Can I get lower than the average with top credit?`, `Yes. ${vsBest}manufacturer promotions can go lower still on new cars. The average for your tier was ${pct(t.nw, 2)}.`],
      ];
      const p = { path: `/auto-loans/${ss}/${t.key}`, crumbs, mod, cta: cta2, og: 'rates',
        title: `${name} car loan rates for a ${t.band} credit score (${R.edition}) | loanrates.fyi`,
        desc: `With a ${t.band} credit score (${t.name.toLowerCase()}), car loans average ${pct(t.nw, 2)} APR new and ${pct(t.used, 2)} used. Payment on a typical loan, what moving up a tier saves, and credit unions open to ${name} residents.`,
        main: `<div class="hero"><div class="eyebrow">${R.edition} · ${name} · ${t.name}</div><h1>Car loan rates in ${name} with a ${t.band} credit score</h1><p class="dek">Borrowers in the ${t.name.toLowerCase()} tier paid an average ${pct(t.nw, 2)} on new cars and ${pct(t.used, 2)} on used cars in ${A.src.split(', ').pop()}. Here is what that costs, and how ${name} borrowers can pay less.</p>
${statCards([[pct(t.nw, 2), 'Average new-car APR', 'Experian, ' + A.src.split(', ').pop()], [pct(t.used, 2), 'Average used-car APR', 'Experian'], [usd(t.newPay) + '/mo', `Payment on ${usd(A.newLoan)} over ${A.newTerm} months`, 'Our calculation'], [usd(t.newInt), 'Total interest on that loan', 'Our calculation']])}</div>
${sec('How this tier compares', tierTable(i), up ? `One tier up, the same new-car loan costs ${usd(t.newInt - up.newInt)} less in interest (${usd(t.newPay - up.newPay)} a month). On a used car, ${usd(t.usedInt - up.usedInt)} less.` : `You are in the best-priced tier: ${usd(tiers[1].newInt - t.newInt)} less interest than prime borrowers on the same new-car loan.`)}
${sec('What moves your rate', `<div class="card"><p class="prose" style="margin:0">${TIP[i]}</p></div>`)}
${sec('Work out your payment', calc(t.nw, A.newLoan, A.newTerm), 'Starts at this tier’s average new-car APR. Change any number.')}
${sec(`Credit unions open to ${name} residents`, lenderTable(st, ls), `${i === 0 ? 'Published “from” rates are for each credit union’s best credit tier, which is the tier you would most likely qualify for.' : `Published “from” rates are for each credit union’s best tier; at ${t.band} expect to pay more than that.`} For comparison, banks averaged ${pct(A.bank, 2)} on 60-month new-car loans (${A.bankSrc.split(', ').pop()}).`)}
${sec(`Car debt in ${name}`, stateDebt)}
${callout('Is your rate right for your score?', `Add your loan and see how it compares with ${name} borrowers in your credit range. Free, about a minute.`, cta2, 'Check my car loan')}
${sec('Questions', faqHtml(faq))}
${sec('More for ' + name, `<div class="links">${tiers.map((x) => `<a href="/auto-loans/${ss}/${x.key}"${x === t ? ' class="on"' : ''}>${x.band}</a>`).join('')}<a href="/auto-loans/${ss}">All of ${name}</a><a href="/mortgage-rates/${ss}">${name} mortgage rates</a><a href="/calculators">Calculators</a></div>`)}
${sec('Sources', srcList(SRCS))}`,
        script: liveScript + calcScript() };
      p.ld = [pageLd(p), crumbsLd(crumbs), faqLd(faq)];
      emit(out, head, body, p);
    });
  }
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

function buildMortgage(out, head, body) {
  const H = loadHmda();
  if (!H) { console.log('mortgage pages: no HMDA data, skipped'); return; }
  const R = JSON.parse(fs.readFileSync(path.join(root, 'source/report/data.json'), 'utf8'));
  const P = R.pmms, Y = H.year, mod = H.built;
  const HSRC = [`HMDA ${Y} public loan-level data (FFIEC/CFPB), home-purchase loans originated in ${Y}, snapshot ${H.snapshot}`, 'https://ffiec.cfpb.gov/data-browser/'];
  const SRCS = [HSRC, [P.src, P.url]];
  const NAMES = H.names, CN = H.counties;
  const MIN_C = 100, MIN_L = 50;
  const SUFFIX = /,?\s+(LLC\.?|L\.L\.C\.|Inc\.?|N\.A\.|NA|FSB|F\.S\.B\.|L\.P\.|LP|Ltd\.?|Corporation|Corp\.?|Company|Co\.?|National Association|A FSB|DBA .*)$/i;
  const fullName = (lei) => titleCase(NAMES[lei] || lei);
  const lname = (lei) => { let n = fullName(lei); for (let i = 0; i < 3; i++) { const m = n.replace(SUFFIX, ''); if (m === n || m.length < 3) break; n = m; } return n.replace(/,$/, ''); };
  const MIN_LP = 100; // lender-in-state pages need at least this many loans
  const LSLUG = {};
  { const used = {}; for (const lei of Object.keys(NAMES)) { let s = slug(lname(lei)); if (used[s]) s += '-' + lei.slice(0, 4).toLowerCase(); used[s] = 1; LSLUG[lei] = s; } }
  const what = `Rates below are what borrowers actually paid on 30-year fixed conventional loans for a home they live in, closed in ${Y}, as lenders reported them under the Home Mortgage Disclosure Act.`;
  const range = (r) => `${(+r[1].toFixed(3))}–${pct(r[3])}`;
  const typeMix = (s) => { const t = s.types, n = t[1] + t[2] + t[3] + t[4]; return n ? [['Conventional', t[1]], ['FHA', t[2]], ['VA', t[3]], ['USDA', t[4]]].map(([k, v]) => [k, v, v / n]) : []; };
  const bars = (rows, max, fmt, hl) => `<div class="bars">${rows.map((r, i) => `<div class="bar"><span>${esc(r[0])}</span><div class="t"><i${hl && hl(r, i) ? ' class="g"' : ''} style="width:${Math.max(2, r[1] / max * 100).toFixed(1)}%"></i></div><b>${fmt(r)}</b></div>`).join('')}</div>`;
  const ltvCard = (s) => { const k = Object.keys(LTV).filter((x) => s.byLtv && s.byLtv[x]); if (k.length < 2) return ''; const mx = Math.max(...k.map((x) => s.byLtv[x][0])); return `<div class="card"><div class="eyebrow">Median rate by down payment</div><div style="margin-top:18px">${bars(k.map((x) => [LTV[x], s.byLtv[x][0], s.byLtv[x][1]]), mx, (r) => pct(r[1]))}</div><p class="note">Down payment = 100% minus loan-to-value.${s.byLtv[k[0]][1] ? ' Loans counted: ' + k.map((x) => num(s.byLtv[x][1])).join(', ') + '.' : ''} Groups with fewer than 20 loans left out.</p></div>`; };
  const typeCard = (s) => { const m = typeMix(s); if (!m.length) return ''; return `<div class="card"><div class="eyebrow">Loan types used to buy</div><div style="margin-top:18px">${bars(m.map(([k, v, sh]) => [k, sh, v]), 1, (r) => Math.round(r[1] * 100) + '%')}</div><p class="note">${s.fha ? `FHA median rate ${pct(s.fha)}. ` : ''}${s.va ? `VA median rate ${pct(s.va)}. ` : ''}All home-purchase loans counted: ${num(s.all)}.</p></div>`; };
  const statsFor = (s, where) => statCards([[pct(s.rate[2]), `Median rate paid in ${where}, 30-year fixed, ${Y}`, `${num(s.n)} loans`], [range(s.rate), 'Middle half of borrowers paid', 'Shopping matters'], [usdK(s.pv), 'Median home price', `Median loan ${usdK(s.amt)}`], [s.cost != null ? usd(s.cost) : '—', 'Median closing costs', 'Lender-reported total loan costs']]);
  const lenderTable = (rows, st) => `<div class="card tw"><table class="t"><tr><th>Lender</th><th>Loans</th><th>Median rate</th><th>Middle half</th><th>Closing costs</th></tr>${rows.map(([lei, s]) => `<tr><td>${st && s.n >= MIN_LP ? `<a href="/mortgage-lenders/${LSLUG[lei]}/${stSlug(st)}">${esc(lname(lei))}</a>` : esc(lname(lei))}${BUILDER.test(NAMES[lei] || '') ? '<small>Builder-owned</small>' : ''}</td><td>${num(s.n)}</td><td><b>${pct(s.rate[2])}</b></td><td>${range(s.rate)}</td><td>${s.cost != null ? usd(s.cost) : '—'}</td></tr>`).join('')}</table><p class="note">30-year fixed conventional purchase loans closed in ${Y}, owner-occupied single-family homes. Medians of what each lender's borrowers paid; borrowers' credit and down payments differ between lenders.${rows.some(([l]) => BUILDER.test(NAMES[l] || '')) ? ' “Builder-owned” marks lenders owned by home builders, which often pay to buy the rate down on new homes they sell, so their rates mostly reflect new-home deals.' : ''}</p></div>`;
  const today = `<div class="card"><p class="prose" style="margin:0">These are ${Y} closings. For today’s market, Freddie Mac’s average 30-year fixed rate is <b>${pct(P.m30, 2)}</b> (${P.src.replace('Freddie Mac PMMS, ', '')}).<sup><a href="${P.url}" target="_blank" rel="noopener">Freddie Mac</a></sup> The spread between borrowers in the same place is the useful part: it is roughly what shopping well, and a stronger application, are worth.</p></div>`;
  const N = H.national;

  const stKeys = Object.keys(STATES).filter((st) => H.states[st] && H.states[st].state.rate);
  // Lender index across states
  const LEND = {};
  for (const st of stKeys) for (const [lei, s] of Object.entries(H.states[st].lenders)) if (s.rate && s.n >= MIN_LP) (LEND[lei] = LEND[lei] || []).push([st, s]);

  // Hub
  {
    const crumbs = [['Home', '/'], ['Mortgage rates', '/mortgage-rates']];
    const rows = stKeys.map((st) => [st, H.states[st].state]).sort((a, b) => a[1].rate[2] - b[1].rate[2]);
    const faq = [
      [`What mortgage rate did buyers actually get in ${Y}?`, `The median 30-year fixed conventional purchase rate in the HMDA ${Y} data was ${pct(N.rate[2])}; the middle half of borrowers paid between ${range(N.rate)} (${num(N.n)} loans).`],
      ['Which state had the lowest mortgage rates?', `By median rate on ${Y} purchases: ${rows.slice(0, 3).map(([st, s]) => `${STATES[st]} (${pct(s.rate[2])})`).join(', ')}. Highest: ${rows.slice(-3).reverse().map(([st, s]) => `${STATES[st]} (${pct(s.rate[2])})`).join(', ')}.`],
      ['What is HMDA data?', 'The Home Mortgage Disclosure Act requires most US mortgage lenders to report every application, including the rate on each loan they make. Regulators publish it each year with personal details removed, so it shows what borrowers really paid rather than advertised rates.'],
    ];
    const p = { path: '/mortgage-rates', crumbs, mod, cta: '/check/mortgage', og: 'rates',
      title: `Mortgage rates by state: what buyers actually paid in ${Y} | loanrates.fyi`,
      desc: `Real mortgage rates from ${num(N.n)} home-purchase loans in public HMDA data: the median rate, spread, closing costs and lenders in every state and county.`,
      main: `<div class="hero"><div class="eyebrow">HMDA ${Y} · Mortgages</div><h1>Mortgage rates by state: what buyers actually paid</h1><p class="dek">Advertised rates are a starting point. These are the rates on real loans, reported by lenders to regulators: ${num(N.n)} 30-year fixed home-purchase loans closed in ${Y}.</p>
${statCards([[pct(N.rate[2]), `US median rate, 30-year fixed, ${Y}`, `${num(N.n)} loans`], [range(N.rate), 'Middle half of US borrowers', ''], [pct(P.m30, 2), 'Freddie Mac average today', P.src.replace('Freddie Mac PMMS, ', '')], [usdK(N.pv), 'US median home price, these loans', '']])}</div>
${sec('Every state', `<div class="card tw"><table class="t"><tr><th>State</th><th>Loans</th><th>Median rate</th><th>Middle half</th><th>Median price</th></tr>${rows.map(([st, s]) => `<tr><td><a href="/mortgage-rates/${stSlug(st)}">${STATES[st]}</a></td><td>${num(s.n)}</td><td><b>${pct(s.rate[2])}</b></td><td>${range(s.rate)}</td><td>${usdK(s.pv)}</td></tr>`).join('')}</table><p class="note">${what}</p></div>`, 'Sorted from lowest median rate to highest.')}
${sec('Compare lenders', `<div class="links"><a href="/mortgage-lenders">Mortgage lenders compared by state</a></div>`)}
${callout('Is your mortgage rate a good one?', 'Add your loan and see how it compares with borrowers like you. Free, about a minute.', '/check/mortgage', 'Check my mortgage')}
${sec('Questions', faqHtml(faq))}
${sec('Sources', srcList(SRCS))}` };
    p.ld = [pageLd(p), crumbsLd(crumbs), faqLd(faq), { '@type': 'Dataset', name: `Mortgage rates paid by state, ${Y} (HMDA)`, description: p.desc, url: SITE + p.path, creator: { '@type': 'Organization', name: 'loanrates.fyi' }, isBasedOn: HSRC[1], temporalCoverage: String(Y), spatialCoverage: 'United States' }];
    emit(out, head, body, p);
  }

  for (const st of stKeys) {
    const D = H.states[st], s = D.state, name = STATES[st], ss = stSlug(st), cta = `/check/mortgage?st=${st}`;
    const lenders = Object.entries(D.lenders).filter(([, x]) => x.rate && x.n >= MIN_L).sort((a, b) => b[1].n - a[1].n);
    const top = lenders.slice(0, 15);
    const cheapest = lenders.slice(0, 30).filter(([l]) => !BUILDER.test(NAMES[l] || '')).sort((a, b) => a[1].rate[2] - b[1].rate[2])[0];
    const counties = Object.entries(D.counties).filter(([c, x]) => x.rate && x.n >= MIN_C && CN[c]).sort((a, b) => b[1].n - a[1].n);
    const diffUS = s.rate[2] - N.rate[2];
    const loan = s.amt, payLo = pmt(s.rate[1], 360, loan), payHi = pmt(s.rate[3], 360, loan);
    const crumbs = [['Home', '/'], ['Mortgage rates', '/mortgage-rates'], [name, '/mortgage-rates/' + ss]];
    const faq = [
      [`What is the average mortgage rate in ${name}?`, `Home buyers in ${name} paid a median ${pct(s.rate[2])} on 30-year fixed conventional loans closed in ${Y} (${num(s.n)} loans, HMDA), ${Math.abs(diffUS) < 0.0005 ? 'the same as' : pct(Math.abs(diffUS)) + (diffUS > 0 ? ' above' : ' below')} the US median. Freddie Mac’s national average today is ${pct(P.m30, 2)}.`],
      [`How much do rates vary between ${name} borrowers?`, `The middle half paid between ${range(s.rate)}. On the median ${name} loan of ${usd(loan)}, that is ${usd(payLo)} versus ${usd(payHi)} a month in principal and interest, ${usd((payHi - payLo) * 360)} over 30 years.`],
      [`Which lenders make the most home loans in ${name}?`, top.length ? `By 30-year fixed conventional purchase loans in ${Y}: ${top.slice(0, 5).map(([l, x]) => `${lname(l)} (${num(x.n)} loans, median ${pct(x.rate[2])})`).join('; ')}.` : 'No lender made enough loans to report a reliable median.'],
    ];
    const p = { path: '/mortgage-rates/' + ss, crumbs, mod, cta, og: 'rates',
      title: `${name} mortgage rates: what buyers actually paid in ${Y} | loanrates.fyi`,
      desc: `${name} home buyers paid a median ${pct(s.rate[2])} on 30-year fixed loans in ${Y} (middle half ${range(s.rate)}). Lenders compared, closing costs, down payments and ${counties.length} counties, from HMDA data.`,
      main: `<div class="hero"><div class="eyebrow">HMDA ${Y} · ${name}</div><h1>Mortgage rates in ${name}: what buyers actually paid</h1><p class="dek">${num(s.n)} ${name} home buyers took a 30-year fixed conventional loan in ${Y}. Half paid ${pct(s.rate[2])} or less. ${diffUS > 0.0005 ? `That is ${pct(diffUS)} above the US median.` : diffUS < -0.0005 ? `That is ${pct(-diffUS)} below the US median.` : 'That matches the US median.'}</p>
${statsFor(s, name)}</div>
${sec('Same state, different rates', `<div class="two"><div class="card"><div class="eyebrow">Monthly payment on the median ${name} loan (${usd(loan)})</div><div style="margin-top:18px">${bars([['Lower quarter', payLo, s.rate[1]], ['Median', pmt(s.rate[2], 360, loan), s.rate[2]], ['Upper quarter', payHi, s.rate[3]]], payHi, (r) => usd(r[1]), (r, i) => i === 0)}</div><p class="note">Principal and interest at the 25th, 50th and 75th percentile rates. Our calculation.</p></div>${ltvCard(s)}</div>`, `The middle half of ${name} buyers paid between ${range(s.rate)}. The gap is ${usd((payHi - payLo) * 360)} over 30 years on the same loan.`)}
${sec(`Lenders in ${name}`, top.length ? lenderTable(top, st) : '<div class="card"><p class="prose" style="margin:0">Not enough loans per lender to compare.</p></div>', top.length ? `The ${top.length} lenders that made the most 30-year fixed purchase loans in ${name} in ${Y}.${cheapest ? ` Leaving out home-builder lenders, ${lname(cheapest[0])}’s borrowers had the lowest median rate of the biggest lenders (${pct(cheapest[1].rate[2])}).` : ''}` : '')}
${sec('Loan types and down payments', `<div class="two">${typeCard(s)}<div class="card"><div class="eyebrow">The typical ${name} buyer</div><div class="kv"><span>Median income</span><b>${s.inc ? usd(s.inc * 1000) : '—'}</b></div><div class="kv"><span>Median loan-to-value</span><b>${s.ltv ? pct(s.ltv, 0) : '—'}</b></div><div class="kv"><span>Median home price</span><b>${usd(s.pv)}</b></div><div class="kv"><span>Jumbo loans (above the conforming limit)</span><b>${s.n ? Math.round(s.jumbo / s.n * 100) + '%' : '—'}</b></div><p class="note">30-year fixed conventional loans. Income as reported on the application.</p></div></div>`)}
${sec('Today', today)}
${counties.length ? sec(`${name} counties`, `<div class="card grid3">${counties.map(([c, x]) => `<a href="/mortgage-rates/${ss}/${slug(countyName(CN[c]))}">${esc(countyName(CN[c]))}<span>${pct(x.rate[2])} · ${num(x.n)} loans</span></a>`).join('')}</div>`, `Counties with at least ${MIN_C} 30-year fixed purchase loans in ${Y}. Median rate and loan count.`) : ''}
${callout(`Did you get a good rate in ${name}?`, 'Add your mortgage and see how it compares. Free, about a minute.', cta, 'Check my mortgage')}
${sec('Questions', faqHtml(faq))}
${sec('More', `<div class="links"><a href="/auto-loans/${ss}">${name} car loan rates</a><a href="/mortgage-rates">All states</a><a href="/calculators/refinance">Refinance calculator</a><a href="/rates">Today's lender rates</a></div>`)}
${sec('Method and sources', `<p class="lede">${what} Lenders report rates as of closing; we take the median and middle half (25th to 75th percentile). Lenders and counties with fewer than ${MIN_L} such loans are left out.</p>` + srcList(SRCS))}` };
    p.ld = [pageLd(p), crumbsLd(crumbs), faqLd(faq)];
    emit(out, head, body, p);

    // Counties
    for (const [c, x] of counties) {
      const cname = countyName(CN[c]), cs = slug(cname);
      const d = x.rate[2] - s.rate[2];
      const cl = pmt(x.rate[1], 360, x.amt), ch = pmt(x.rate[3], 360, x.amt);
      const crumbs = [['Home', '/'], ['Mortgage rates', '/mortgage-rates'], [name, '/mortgage-rates/' + ss], [cname, `/mortgage-rates/${ss}/${cs}`]];
      const faq = [
        [`What mortgage rate did buyers get in ${cname}, ${name}?`, `A median ${pct(x.rate[2])} on 30-year fixed conventional purchase loans closed in ${Y} (${num(x.n)} loans, HMDA). The middle half paid ${range(x.rate)}. The ${name} median was ${pct(s.rate[2])}.`],
        [`What does a typical home cost in ${cname}?`, `The median home price on these loans was ${usd(x.pv)}, with a median loan of ${usd(x.amt)}${x.ltv ? ` and a median loan-to-value of ${pct(x.ltv, 0)}` : ''}.`],
        [`How much could a better rate save in ${cname}?`, `On the median loan of ${usd(x.amt)}, paying the lower-quarter rate (${pct(x.rate[1])}) instead of the upper-quarter rate (${pct(x.rate[3])}) is ${usd(ch - cl)} a month, ${usd((ch - cl) * 360)} over 30 years.`],
      ];
      const near = counties.filter(([k]) => k !== c).slice(0, 12);
      const cp = { path: `/mortgage-rates/${ss}/${cs}`, crumbs, mod, cta, og: 'rates',
        title: `${cname}, ${st} mortgage rates: what buyers paid in ${Y} | loanrates.fyi`,
        desc: `Home buyers in ${cname}, ${name} paid a median ${pct(x.rate[2])} on 30-year fixed loans in ${Y} (middle half ${range(x.rate)}). Median home price ${usdK(x.pv)}, closing costs and loan types, from HMDA data.`,
        main: `<div class="hero"><div class="eyebrow">HMDA ${Y} · ${name}</div><h1>Mortgage rates in ${esc(cname)}, ${name}</h1><p class="dek">${num(x.n)} buyers in ${esc(cname)} took a 30-year fixed conventional loan in ${Y}. Half paid ${pct(x.rate[2])} or less, ${Math.abs(d) < 0.0005 ? 'the same as the state median' : pct(Math.abs(d)) + (d > 0 ? ' above' : ' below') + ` the ${name} median`}.</p>
${statsFor(x, cname)}</div>
${sec('Same county, different rates', `<div class="two"><div class="card"><div class="eyebrow">Monthly payment on the median loan (${usd(x.amt)})</div><div style="margin-top:18px">${bars([['Lower quarter', cl, x.rate[1]], ['Median', pmt(x.rate[2], 360, x.amt), x.rate[2]], ['Upper quarter', ch, x.rate[3]]], ch, (r) => usd(r[1]), (r, i) => i === 0)}</div><p class="note">Principal and interest at the 25th, 50th and 75th percentile rates. Our calculation.</p></div>${ltvCard(x) || typeCard(x)}</div>`)}
${ltvCard(x) ? sec('Loan types', `<div class="two">${typeCard(x)}<div class="card"><div class="eyebrow">${esc(cname)} vs ${name}</div><div class="kv"><span>Median rate</span><b>${pct(x.rate[2])} vs ${pct(s.rate[2])}</b></div><div class="kv"><span>Median home price</span><b>${usdK(x.pv)} vs ${usdK(s.pv)}</b></div><div class="kv"><span>Median closing costs</span><b>${x.cost != null ? usd(x.cost) : '—'} vs ${s.cost != null ? usd(s.cost) : '—'}</b></div><div class="kv"><span>Median income</span><b>${x.inc ? usdK(x.inc * 1000) : '—'} vs ${s.inc ? usdK(s.inc * 1000) : '—'}</b></div></div></div>`) : ''}
${sec('Today', today)}
${top.length ? sec(`Biggest lenders in ${name}`, lenderTable(top.slice(0, 8), st), `Statewide figures; most of these lenders also work in ${esc(cname)}.`) : ''}
${callout(`Did you get a good rate in ${esc(cname)}?`, 'Add your mortgage and see how it compares. Free, about a minute.', cta, 'Check my mortgage')}
${sec('Questions', faqHtml(faq))}
${near.length ? sec(`Other ${name} counties`, `<div class="links">${near.map(([k]) => `<a href="/mortgage-rates/${ss}/${slug(countyName(CN[k]))}">${esc(countyName(CN[k]))}</a>`).join('')}<a href="/mortgage-rates/${ss}">All of ${name}</a></div>`) : ''}
${sec('Method and sources', `<p class="lede">${what}</p>` + srcList(SRCS))}` };
      cp.ld = [pageLd(cp), crumbsLd(crumbs), faqLd(faq)];
      emit(out, head, body, cp);
    }
  }

  // Lenders
  const lenderKeys = Object.keys(LEND).sort((a, b) => LEND[b].reduce((t, [, s]) => t + s.n, 0) - LEND[a].reduce((t, [, s]) => t + s.n, 0));
  {
    const crumbs = [['Home', '/'], ['Mortgage lenders', '/mortgage-lenders']];
    const p = { path: '/mortgage-lenders', crumbs, mod, cta: '/check/mortgage', og: 'rates',
      title: `Mortgage lenders compared: rates borrowers actually paid in ${Y} | loanrates.fyi`,
      desc: `${lenderKeys.length} US mortgage lenders compared by the median rate their borrowers paid in ${Y}, state by state, from public HMDA data.`,
      main: `<div class="hero"><div class="eyebrow">HMDA ${Y} · Lenders</div><h1>Mortgage lenders compared</h1><p class="dek">What each lender's borrowers actually paid on 30-year fixed home-purchase loans in ${Y}, state by state. Lenders listed by number of loans.</p></div>
${sec('Lenders', `<div class="card grid3">${lenderKeys.map((l) => `<a href="/mortgage-lenders/${LSLUG[l]}">${esc(lname(l))}<span>${num(LEND[l].reduce((t, [, s]) => t + s.n, 0))} loans</span></a>`).join('')}</div>`, `Lenders with at least ${MIN_LP} 30-year fixed conventional purchase loans in a state where they rank among the 15 biggest.`)}
${callout('Is your mortgage rate a good one?', 'Add your loan and see how it compares. Free, about a minute.', '/check/mortgage', 'Check my mortgage')}
${sec('Method and sources', `<p class="lede">${what}</p>` + srcList(SRCS))}` };
    p.ld = [pageLd(p), crumbsLd(crumbs)];
    emit(out, head, body, p);
  }
  for (const lei of lenderKeys) {
    const L = LEND[lei].sort((a, b) => b[1].n - a[1].n), ln = lname(lei), ls = LSLUG[lei];
    const tot = L.reduce((t, [, s]) => t + s.n, 0);
    const vs = L.map(([st, s]) => [st, s, s.rate[2] - H.states[st].state.rate[2]]);
    const below = vs.filter((v) => v[2] < -0.0005).length;
    {
      const crumbs = [['Home', '/'], ['Mortgage lenders', '/mortgage-lenders'], [ln, '/mortgage-lenders/' + ls]];
      const faq = [
        [`What mortgage rates did ${ln} borrowers get in ${Y}?`, `Across the ${L.length} state${L.length > 1 ? 's' : ''} where it made at least ${MIN_L} 30-year fixed conventional purchase loans, ${ln}'s median rate ranged from ${pct(Math.min(...L.map(([, s]) => s.rate[2])))} to ${pct(Math.max(...L.map(([, s]) => s.rate[2])))} (${num(tot)} loans, HMDA).`],
        [`Is ${ln} cheaper than other lenders?`, `Its borrowers' median rate was below the state median in ${below} of ${L.length} state${L.length > 1 ? 's' : ''}. Borrowers differ between lenders (credit, down payment, points paid), so compare quotes for your own loan.`],
      ];
      const p = { path: '/mortgage-lenders/' + ls, crumbs, mod, cta: '/check/mortgage', og: 'rates',
        title: `${ln} mortgage rates: what borrowers paid in ${Y} | loanrates.fyi`,
        desc: `${ln} mortgage rates by state from HMDA ${Y}: median rate its borrowers paid, the middle half, closing costs and how it compares with each state's median.`,
        main: `<div class="hero"><div class="eyebrow">HMDA ${Y} · Lender</div><h1>${esc(ln)} mortgage rates</h1><p class="dek">What ${esc(ln)} borrowers actually paid on ${num(tot)} 30-year fixed home-purchase loans in ${Y}, compared with every other lender in the same state.${BUILDER.test(NAMES[lei] || '') ? ' This lender is owned by a home builder; builders often pay to buy rates down on the new homes they sell, which lowers these medians.' : ''}</p></div>
${sec('By state', `<div class="card tw"><table class="t"><tr><th>State</th><th>Loans</th><th>Median rate</th><th>State median</th><th>Closing costs</th></tr>${vs.map(([st, s, d]) => `<tr><td><a href="/mortgage-lenders/${ls}/${stSlug(st)}">${STATES[st]}</a></td><td>${num(s.n)}</td><td><b>${pct(s.rate[2])}</b></td><td>${pct(H.states[st].state.rate[2])}<small>${Math.abs(d) < 0.0005 ? 'same' : (d > 0 ? '+' : '−') + pct(Math.abs(d))}</small></td><td>${s.cost != null ? usd(s.cost) : '—'}</td></tr>`).join('')}</table><p class="note">${what}</p></div>`)}
${callout('Got a quote or a loan already?', 'Add it and see how it compares with borrowers like you. Free, about a minute.', '/check/mortgage', 'Check my mortgage')}
${sec('Questions', faqHtml(faq))}
${sec('Method and sources', `<p class="lede">Figures are for the legal entity ${esc(fullName(lei))} as named in HMDA (LEI ${lei}).</p>` + srcList(SRCS))}` };
      p.ld = [pageLd(p), crumbsLd(crumbs), faqLd(faq)];
      emit(out, head, body, p);
    }
    for (const [st, s, d] of vs) {
      const name = STATES[st], ss = stSlug(st), S0 = H.states[st].state, cta = `/check/mortgage?st=${st}`;
      const peers = Object.entries(H.states[st].lenders).filter(([, x]) => x.rate && x.n >= MIN_L).sort((a, b) => b[1].n - a[1].n);
      const rank = peers.findIndex(([l]) => l === lei) + 1;
      const pay = (r) => pmt(r, 360, s.amt);
      const crumbs = [['Home', '/'], ['Mortgage lenders', '/mortgage-lenders'], [ln, '/mortgage-lenders/' + ls], [name, `/mortgage-lenders/${ls}/${ss}`]];
      const faq = [
        [`What rate did ${ln} give borrowers in ${name}?`, `A median ${pct(s.rate[2])} on 30-year fixed conventional purchase loans closed in ${Y} (${num(s.n)} loans, HMDA); the middle half paid ${range(s.rate)}. The ${name} median across all lenders was ${pct(S0.rate[2])}.`],
        [`How big is ${ln} in ${name}?`, `${ord(rank)} by number of these loans in ${name} in ${Y}, with ${num(s.n)} of the ${num(S0.n)} made statewide (${(s.n / S0.n * 100).toFixed(1)}%).`],
        [`What were ${ln}'s closing costs in ${name}?`, s.cost != null ? `The median total loan costs its ${name} borrowers paid were ${usd(s.cost)}, against ${usd(S0.cost)} for all ${name} lenders.` : 'Not reported.'],
      ];
      const p = { path: `/mortgage-lenders/${ls}/${ss}`, crumbs, mod, cta, og: 'rates',
        title: `${ln} mortgage rates in ${name} (${Y} data) | loanrates.fyi`,
        desc: `${ln} borrowers in ${name} paid a median ${pct(s.rate[2])} on 30-year fixed loans in ${Y} vs ${pct(S0.rate[2])} for all ${name} lenders. Closing costs, loan sizes and the rate spread, from HMDA.`,
        main: `<div class="hero"><div class="eyebrow">HMDA ${Y} · ${name}</div><h1>${esc(ln)} mortgage rates in ${name}</h1><p class="dek">${num(s.n)} ${name} buyers took a 30-year fixed conventional loan from ${esc(ln)} in ${Y}. Their median rate was ${pct(s.rate[2])}, ${Math.abs(d) < 0.0005 ? 'the same as' : pct(Math.abs(d)) + (d > 0 ? ' above' : ' below')} the median for all ${name} lenders.${BUILDER.test(NAMES[lei] || '') ? ' It is owned by a home builder, and builders often pay to buy rates down on the new homes they sell.' : ''}</p>
${statCards([[pct(s.rate[2]), `Median rate, ${ln} in ${name}`, `${num(s.n)} loans`], [pct(S0.rate[2]), `All ${name} lenders`, `${num(S0.n)} loans`], [range(s.rate), 'Middle half of its borrowers', ''], [s.cost != null ? usd(s.cost) : '—', 'Median closing costs', s.cost != null && S0.cost != null ? `State: ${usd(S0.cost)}` : '']])}</div>
${sec('What the difference costs', `<div class="card">${bars([[ln.length > 28 ? ln.slice(0, 26) + '…' : ln, pay(s.rate[2]), s.rate[2]], [`All ${name} lenders`, pay(S0.rate[2]), S0.rate[2]]], Math.max(pay(s.rate[2]), pay(S0.rate[2])), (r) => usd(r[1]) + '/mo', (r, i) => i === 0)}<p class="note">Principal and interest on ${esc(ln)}'s median ${name} loan (${usd(s.amt)}) at each median rate. Our calculation. Borrowers differ between lenders, so this is a comparison of outcomes, not a quote.</p></div>`)}
${sec(`Other lenders in ${name}`, lenderTable(peers.slice(0, 12), st))}
${callout(`Got a quote from ${esc(ln)}?`, 'Add it and see how it compares with other borrowers. Free, about a minute.', cta, 'Check my mortgage')}
${sec('Questions', faqHtml(faq))}
${sec('More', `<div class="links"><a href="/mortgage-lenders/${ls}">${esc(ln)} in all states</a><a href="/mortgage-rates/${ss}">${name} mortgage rates</a><a href="/mortgage-lenders">All lenders</a></div>`)}
${sec('Method and sources', `<p class="lede">${what} Lender: ${esc(fullName(lei))}, as named in HMDA (LEI ${lei}).</p>` + srcList(SRCS))}` };
      p.ld = [pageLd(p), crumbsLd(crumbs), faqLd(faq)];
      emit(out, head, body, p);
    }
  }
}

export function buildProgrammatic(out, head = '', body = '') {
  pages.length = 0;
  const reportCss = fs.readFileSync(path.join(root, 'source/report/report.css'), 'utf8');
  fs.mkdirSync(path.join(out, 'css'), { recursive: true });
  fs.writeFileSync(path.join(out, 'css/data-pages.css'), reportCss + CSS);
  buildAuto(out, head, body);
  buildMortgage(out, head, body);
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

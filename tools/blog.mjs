// Blog: long pillar guides at /blog/<slug>, plus an index at /blog.
// Each post is source/blog/posts/<slug>.html: a JSON block (<script type="application/json">) with its
// metadata, then the article body as HTML. h2 headings become the table of contents.
// Called from build.mjs after site/ is written. Run alone with: node tools/blog.mjs
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { STATES } from './programmatic.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://loanrates.fyi';
const AUTHOR_PHOTO = '/ds/brand/assets/shivang-badaya.jpg';
const AUTHOR_BIO = 'Shivang Badaya writes Borrowing 101 and the loanrates.fyi guides. Shivang has worked in strategy and growth at Zolve, a cross-border banking platform, and earlier as an investor covering financial services and technology.';
export const CATS = [
  ['types', 'Every type of loan', 'How each kind of loan works, what it costs and who it suits.'],
  ['taking', 'Taking a loan', 'Everything around borrowing: credit, costs, rights and what to do when things go wrong.'],
  ['invest', 'Borrowing against your portfolio', 'Margin loans, securities-backed lines of credit and box spreads: today\'s rates, the rules, the taxes and what can go wrong.'],
  ['data', 'From the data', 'Data stories built on public loan records: what US borrowers actually paid in 2025, state by state and county by county, and what it means for you.'],
];

const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const strip = (h) => h.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const slugify = (t) => strip(t).toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const fmt = (d) => new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

// Explainer videos per guide (source/blog/videos.json): { slug: { src, poster, secs, social } }.
function loadVideos() {
  const f = path.join(root, 'source/blog/videos.json');
  return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {};
}
const isoDur = (s) => `PT${Math.floor(s / 60)}M${Math.round(s % 60)}S`;

// Calculators inside guides (source/blog/calcs.js). The default result is printed at build time, then the page script keeps it live.
const CALC_SRC = fs.readFileSync(path.join(root, 'source/blog/calcs.js'), 'utf8');
const CALCS = vm.runInNewContext(CALC_SRC + ';LRCALC');
const calcRows = (rows) => rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('');
function calcHtml(name) {
  const c = CALCS[name];
  if (!c) throw new Error('blog: unknown calculator ' + name);
  const vals = Object.fromEntries(c.fields.map(([id, , d]) => [id, d]));
  return `<form class="calc" data-calc="${name}" onsubmit="return false"><p class="ct">${esc(c.title)}</p><div class="cf">${c.fields.map(([id, label, d, unit]) =>
    `<label for="${name}-${id}"><span>${esc(label)}</span><span class="ci">${unit === '$' ? '<i>$</i>' : ''}<input id="${name}-${id}" name="${id}" type="text" inputmode="decimal" autocomplete="off" value="${d.toLocaleString('en-US', { maximumFractionDigits: 3 })}">${unit === '$' ? '' : `<i>${esc(unit)}</i>`}</span></label>`).join('')}</div><dl aria-live="polite">${calcRows(c.run(vals))}</dl><p class="cn">${esc(c.note)}</p></form>`;
}
const CALC_JS = `<script>${CALC_SRC.replace(/^\/\*[\s\S]*?\*\/\s*/, '')}
document.querySelectorAll('form.calc').forEach(function(f){var c=LRCALC[f.getAttribute('data-calc')],out=f.querySelector('dl');
f.addEventListener('input',function(){var v={},ok=true;c.fields.forEach(function(x){var n=parseFloat(f.elements[x[0]].value.replace(/[^0-9.]/g,''));if(!isFinite(n))ok=false;v[x[0]]=n});if(!ok)return;
out.textContent='';c.run(v).forEach(function(r){var d=document.createElement('div'),a=document.createElement('dt'),b=document.createElement('dd');a.textContent=r[0];b.textContent=r[1];d.appendChild(a);d.appendChild(b);out.appendChild(d)})})});
</script>`;

export function loadPosts() {
  const dir = path.join(root, 'source/blog/posts');
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((f) => f.endsWith('.html')).map((f) => {
    const raw = fs.readFileSync(path.join(dir, f), 'utf8');
    const m = raw.match(/^\s*<script type="application\/json">([\s\S]*?)<\/script>\s*/);
    if (!m) throw new Error('blog: no metadata block in ' + f);
    const meta = JSON.parse(m[1]);
    let body = raw.slice(m[0].length);
    const toc = [];
    body = body.replace(/<h2>([\s\S]*?)<\/h2>/g, (_, t) => { const id = slugify(t); toc.push([id, strip(t)]); return `<h2 id="${id}">${t}</h2>`; });
    body = body.replace(/<h3>([\s\S]*?)<\/h3>/g, (_, t) => `<h3 id="${slugify(t)}">${t}</h3>`);
    body = body.replace(/<table( class="fit")?>/g, '<div class="tw"><table$1>').replace(/<\/table>/g, '</table></div>');
    const calc = /<div data-calc="/.test(body);
    body = body.replace(/<div data-calc="([a-z-]+)"><\/div>/g, (_, n) => calcHtml(n));
    const words = strip(body).split(' ').length;
    const slug = f.replace(/\.html$/, '');
    return { slug, ...meta, body, toc, calc, words, mins: Math.max(1, Math.round(words / 230)), video: loadVideos()[slug] };
  }).sort((a, b) => (a.order || 99) - (b.order || 99));
}

const header = () => `<header class="hd"><div class="wrap">
 <a href="/" class="logo" aria-label="loanrates.fyi home"><img src="/ds/brand/assets/loanrates-logo.svg" alt="loanrates.fyi" width="187" height="36" style="display:block;height:36px;width:auto"></a>
 <nav class="mn" aria-label="Main"><a href="/rates">Rates</a><a href="/calculators">Calculators</a><a href="/learn">Learn</a><a href="/blog">Blog</a><a href="/stories">Stories</a></nav>
 <a href="/check" class="btn-gold">Check my rate</a>
</div></header>`;

const footer = (posts) => `<footer><div class="wrap">
 <div class="bgrid" style="gap:24px;margin-bottom:24px;font-size:14px;line-height:1.9">
  <div><div class="eyebrow" style="margin-bottom:6px">Guides</div>${posts.filter((p) => p.cat === 'types').map((p) => `<a href="/blog/${p.slug}" style="display:block;color:#5C6879">${esc(p.short || p.title)}</a>`).join('')}</div>
  <div><div class="eyebrow" style="margin-bottom:6px">Taking a loan</div>${posts.filter((p) => p.cat === 'taking').map((p) => `<a href="/blog/${p.slug}" style="display:block;color:#5C6879">${esc(p.short || p.title)}</a>`).join('')}</div>
  <div><div class="eyebrow" style="margin-bottom:6px">loanrates.fyi</div><a href="/rates" style="display:block;color:#5C6879">Loan rates</a><a href="/check" style="display:block;color:#5C6879">Check my rate</a><a href="/calculators" style="display:block;color:#5C6879">Calculators</a><a href="/blog#portfolio" style="display:block;color:#5C6879">Borrowing against your portfolio</a><a href="/learn" style="display:block;color:#5C6879">Borrowing 101</a><a href="/stories" style="display:block;color:#5C6879">Borrower stories</a><a href="/report" style="display:block;color:#5C6879">Borrowing cost report</a><a href="/mortgage-rates" style="display:block;color:#5C6879">Mortgage rates by state</a><a href="/auto-loans" style="display:block;color:#5C6879">Car loan rates by state</a><a href="/about" style="display:block;color:#5C6879">About us</a><a href="/methodology" style="display:block;color:#5C6879">How we get our numbers</a><a href="/privacy" style="display:block;color:#5C6879">Privacy</a><a href="/terms" style="display:block;color:#5C6879">Terms</a></div>
 </div>
 loanrates.fyi is built on public data and on rates borrowers shared with us in 2026. It is for information only and is not guaranteed to be accurate, so check your own rate with any lender or platform named here before you decide. loanrates.fyi is not a lender and does not make loans, no lender pays to be listed or ranked, and nothing here is financial, tax or legal advice. If you ask us to, we may contact you about ways to lower your rate. Built in the community's interest, for borrowers. United States only.
</div></footer>`;

const head = ({ title, desc, url, type, ld, gtm, extra = '' }) => `<!doctype html>
<html lang="en-US">
<head>
${gtm}
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<link rel="alternate" type="application/rss+xml" title="loanrates.fyi guides" href="/feed.xml">
<meta property="og:type" content="${type}">
<meta property="og:site_name" content="loanrates.fyi">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}/og/blog.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:locale" content="en_US">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${SITE}/og/blog.png">${extra}
<meta name="theme-color" content="#FAF9F6">
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>
<link rel="preload" href="/ds/brand/fonts/TWKLausanne-400.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/ds/brand/colors_and_type.css">
<style>
${fs.readFileSync(path.join(root, 'source/report/report.css'), 'utf8')}
${fs.readFileSync(path.join(root, 'source/blog/blog.css'), 'utf8')}
</style>
</head>`;

const ORG = { '@type': 'Organization', '@id': SITE + '/#org', name: 'loanrates.fyi', url: SITE + '/', logo: SITE + '/icon-512.png', sameAs: ['https://x.com/loanrates_fyi', 'https://instagram.com/loanrates.fyi', 'https://www.youtube.com/@loanrates_fyi', 'https://www.linkedin.com/company/loanrates-fyi'] };
const AUTHOR = { '@type': 'Person', '@id': SITE + '/authors/shivang-badaya#person', name: 'Shivang Badaya', jobTitle: 'Author, Borrowing 101', url: SITE + '/authors/shivang-badaya', image: SITE + AUTHOR_PHOTO };
const crumbs = (list) => ({ '@type': 'BreadcrumbList', itemListElement: list.map(([name, p], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + p })) });

// Data pages each guide links to, so guides and the rate data reinforce each other in search.
const R = ['Today\'s lender rates', '/rates'], MR = ['Mortgage rates by state', '/mortgage-rates'], ML = ['Mortgage lenders compared', '/mortgage-lenders'],
  AL = ['Car loan rates by state and credit score', '/auto-loans'], REP = ['What borrowing costs in America', '/report'], RC = ['Borrowing cost calculator by state', '/report/calculator'], IGS = ['All our infographics', '/infographics'];
const DATA = {
  'mortgages-complete-guide': [MR, ML, R, REP], 'refinancing-your-mortgage': [MR, ML, R], 'borrowing-against-your-home': [R, MR, REP],
  'auto-loans': [AL, R, RC], 'personal-loans': [R, RC], 'student-loans': [R, RC], 'credit-cards': [REP, RC],
  'borrowing-against-investments': [R, RC], 'payday-loans-bnpl-and-alternatives': [RC, REP], 'small-business-loans': [R],
  'how-to-get-a-loan': [R, MR, AL, RC], 'credit-scores-for-borrowers': [AL, RC], 'true-cost-of-a-loan': [REP, RC, R],
  'what-a-30000-car-really-costs-by-state': [AL, RC, IGS], 'credit-card-rates-near-30-year-high': [R, REP, IGS], 'what-people-owe-besides-the-mortgage-by-state': [REP, RC, IGS],
  'which-mortgage-lenders-had-the-lowest-rates-2025': [ML, MR, IGS], 'how-many-years-of-pay-does-a-home-cost': [MR, RC, IGS], 'fha-vs-regular-mortgage-who-gets-turned-down': [MR, ML, IGS],
  'property-tax-by-state': [MR, RC, IGS], 'what-your-credit-score-costs-on-a-mortgage': [MR, ML, IGS], 'cheapest-way-to-borrow-10000': [R, REP, IGS], 'car-loans-bigger-and-longer': [AL, R, IGS],
  'home-prices-by-state-2026': [MR, RC, IGS], '15-year-vs-30-year-mortgage': [R, MR, IGS], 'where-american-debt-goes': [REP, RC, IGS], 'what-2000-a-month-buys-by-state': [MR, RC, IGS],
  'how-long-to-pay-off-a-credit-card': [R, REP, IGS], 'cheapest-places-to-buy-a-home': [MR, RC, IGS],
  'income-needed-to-buy-a-home-by-state': [MR, RC, IGS], 'cash-needed-to-buy-a-home-by-state': [MR, ML, IGS], 'mortgage-payment-at-every-rate': [R, MR, IGS],
  'extra-mortgage-payments': [R, MR, IGS], 'new-or-used-car-loan': [AL, R, IGS], 'borrow-against-home-with-a-low-rate-mortgage': [R, MR, IGS],
  'where-people-fall-behind-on-credit-cards': [REP, RC, IGS], 'student-loan-payments': [R, RC, IGS], 'is-a-balance-transfer-worth-it': [R, REP, IGS],
  'which-home-loan-do-people-use': [MR, ML, IGS],
  'debt-consolidation': [R, REP], 'cant-make-your-payments': [REP], 'borrower-rights-and-loan-scams': [ML, REP],
};

// Guides that get a link to every state's data page, so the state pages (and the county pages under them)
// are one click from the guides people land on.
const STATE_LINKS = {
  'mortgages-complete-guide': ['Mortgage rates in your state', '/mortgage-rates/', 'mortgage rates'],
  'refinancing-your-mortgage': ['Mortgage rates in your state', '/mortgage-rates/', 'mortgage rates'],
  'borrowing-against-your-home': ['Mortgage rates in your state', '/mortgage-rates/', 'mortgage rates'],
  'auto-loans': ['Car loan rates in your state', '/auto-loans/', 'car loan rates'],
  'credit-scores-for-borrowers': ['Car loan rates in your state', '/auto-loans/', 'car loan rates'],
};
const stSlug = (st) => STATES[st].toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const stateLinks = (slug) => {
  const x = STATE_LINKS[slug]; if (!x) return '';
  return `<h2 id="by-state">${x[0]}</h2><p>What borrowers actually paid, state by state. Each page also breaks the numbers down further.</p><div class="stl">${Object.keys(STATES).map((st) => `<a href="${x[1]}${stSlug(st)}" title="${esc(STATES[st])} ${x[2]}">${esc(STATES[st])}</a>`).join('')}</div>`;
};
// "Find your state" box: <div class="fy" data-label data-t="In {0} ..."> reads the table in the next details.more, where {n} is
// column n of the chosen row. Without JavaScript the box stays hidden and the table is still there.
const PICKER = `<script>
document.querySelectorAll('.fy').forEach(function(b,n){var d=b.nextElementSibling;while(d&&!d.matches('details.more'))d=d.nextElementSibling;if(!d)return;
var rows=[].map.call(d.querySelectorAll('table')[0].tBodies[0].rows,function(r){return [].map.call(r.cells,function(c){return c.textContent})}).sort(function(x,y){return x[0]<y[0]?-1:1});
var l=document.createElement('label'),s=document.createElement('select'),o=document.createElement('p');l.textContent=b.dataset.label;l.htmlFor=s.id='fy'+n;o.setAttribute('aria-live','polite');
s.add(new Option('Choose a state',''));rows.forEach(function(r,i){s.add(new Option(r[0],i))});
s.onchange=function(){o.innerHTML=s.value===''?'':b.dataset.t.replace(/\\{(\\d)\\}/g,function(_,i){return rows[s.value][i]})};b.append(l,s,o);b.classList.add('on')});
</script>`;

function postPage(p, posts, gtm) {
  const url = `${SITE}/blog/${p.slug}`;
  const cat = CATS.find((c) => c[0] === p.cat);
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'Article', headline: p.title, description: p.desc, url, mainEntityOfPage: url, author: AUTHOR, publisher: ORG, datePublished: p.pub, dateModified: p.upd || p.pub, image: SITE + '/og/blog.png', articleSection: cat[1], wordCount: p.words, inLanguage: 'en-US' },
    ...(p.faq && p.faq.length ? [{ '@type': 'FAQPage', mainEntity: p.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: strip(a) } })) }] : []),
    crumbs([['Home', '/'], ['Blog', '/blog'], [p.short || p.title, '/blog/' + p.slug]]),
    ...(p.video ? [{ '@type': 'VideoObject', name: `${p.short || p.title}: the video explainer`, description: p.desc, thumbnailUrl: p.video.poster.startsWith('/') ? SITE + p.video.poster : p.video.poster, uploadDate: p.video.date || p.upd || p.pub, duration: isoDur(p.video.secs), contentUrl: p.video.src, publisher: ORG, inLanguage: 'en-US' }] : []),
  ] };
  const vmins = p.video ? Math.max(1, Math.round(p.video.secs / 60)) : 0;
  const related = (p.related || []).map((s) => posts.find((x) => x.slug === s)).filter(Boolean);
  const tocList = p.toc.map(([id, t]) => `<li><a href="#${id}">${esc(t)}</a></li>`).join('');
  const lessons = p.lessons || [], tools = p.tools || [], data = DATA[p.slug] || (p.cat === 'data' ? [MR, ML, REP] : p.cat === 'invest' ? [R, RC] : []);
  // Links to guides that aren't published yet become plain text, so no page links to a 404.
  const have = new Set(posts.map((x) => x.slug));
  const body = p.body.replace(/<a href="\/blog\/([a-z0-9-]+)(#[^"]*)?">([\s\S]*?)<\/a>/g, (m, s, h, t) => have.has(s) ? m : t);
  return `${head({ title: p.seo || p.title + ' | loanrates.fyi', desc: p.meta || p.desc, url, type: 'article', ld, gtm: gtm[0],
    extra: `\n<meta property="article:published_time" content="${p.pub}">\n<meta property="article:modified_time" content="${p.upd || p.pub}">\n<meta property="article:author" content="Shivang Badaya">\n<meta property="article:section" content="${esc(cat[1])}">` })}
<body>
${gtm[1]}
${header()}
<main class="wrap">
 <div class="crumbs"><a href="/">Home</a><span>/</span><a href="/blog">Blog</a><span>/</span><span>${esc(cat[1])}</span></div>
 <div class="post-hd">
  <div class="eyebrow">${esc(p.kicker || 'Complete guide')}</div>
  <h1>${esc(p.title)}</h1>
  <p class="dek">${esc(p.dek || p.desc)}</p>
  <div class="byline"><img src="${AUTHOR_PHOTO}" alt="" width="44" height="44"><div><b><a href="/authors/shivang-badaya" rel="author">Shivang Badaya</a></b>, Author, Borrowing 101<br>Updated <time datetime="${p.upd || p.pub}">${fmt(p.upd || p.pub)}</time> · ${p.mins} min read</div></div>
 </div>
 <div class="post-grid">
  <article class="prose">
   ${p.video ? `<figure class="pvid"><div class="pvbox"><video playsinline preload="none" poster="${esc(p.video.poster)}" src="${esc(p.video.src)}" aria-label="Video explainer: ${esc(p.short || p.title)}"></video><button class="pvgo" type="button" aria-label="Play the video explainer" onclick="var v=this.previousElementSibling;v.controls=true;this.remove();v.play()"></button></div><figcaption><b>Watch the ${vmins}-minute explainer.</b> Every section of this guide, with the numbers worked through. Prefer reading? Everything in the video is below.</figcaption></figure>` : ''}
   <div class="takeaways"><div class="eyebrow">Key takeaways</div><ul>${p.takeaways.map((t) => `<li>${t}</li>`).join('')}</ul></div>
   <details class="toc-m"><summary>In this guide</summary><ol>${tocList}</ol></details>
   ${body}
   ${lessons.length || tools.length || data.length ? `<h2 id="keep-learning">Keep learning</h2><div class="links">${lessons.map(([t, h]) => `<a href="${h}"><small>Borrowing 101</small>${esc(t)}</a>`).join('')}${tools.map(([t, h]) => `<a href="${h}"><small>Tool</small>${esc(t)}</a>`).join('')}${data.map(([t, h]) => `<a href="${h}"><small>Data</small>${esc(t)}</a>`).join('')}</div>` : ''}
   ${stateLinks(p.slug)}
   ${p.faq && p.faq.length ? `<h2 id="faq">Frequently asked questions</h2><div class="faq">${p.faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${a}</p></details>`).join('')}</div>` : ''}
   ${related.length ? `<h2 id="related-guides">Related guides</h2><div class="links">${related.map((r) => `<a href="/blog/${r.slug}"><small>Guide</small>${esc(r.title)}</a>`).join('')}</div>` : ''}
   <h2 id="sources">Sources</h2>
   <ol class="sources">${p.sources.map(([t, u]) => `<li><a href="${esc(u)}" rel="nofollow noopener" target="_blank">${esc(t)}</a></li>`).join('')}</ol>
   <div class="author"><img src="${AUTHOR_PHOTO}" alt="Shivang Badaya" width="64" height="64"><div><b>About the author</b><br>${AUTHOR_BIO} <a href="/authors/shivang-badaya">More from Shivang</a> · <a href="/methodology">How we get our numbers</a></div></div>
   <p class="disc">This guide explains how borrowing works in the United States. It is general education, not financial, tax or legal advice, and it is not an offer of credit. Figures are as of the dates shown and change often; confirm current terms with a lender before you apply. loanrates.fyi is not a lender and is not paid by any lender named here.</p>
  </article>
  <aside class="toc" aria-label="In this guide"><div class="eyebrow">In this guide</div><ol>${tocList}</ol>${p.check ? `<a class="btn-gold" href="/check/${p.check}">Check my rate</a>` : ''}</aside>
 </div>
</main>
${footer(posts)}
${p.calc ? CALC_JS : ''}<script>
(function(){var a=[].slice.call(document.querySelectorAll('.toc a'));if(!a.length||!('IntersectionObserver' in window))return;
var m={};a.forEach(function(x){m[x.getAttribute('href').slice(1)]=x});
var o=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){a.forEach(function(x){x.classList.remove('on')});var l=m[e.target.id];if(l)l.classList.add('on')}})},{rootMargin:'0px 0px -75% 0px'});
document.querySelectorAll('.prose h2[id]').forEach(function(h){o.observe(h)});
document.querySelectorAll('.toc-m a').forEach(function(x){x.addEventListener('click',function(){x.closest('details').open=false})});})();
</script>${body.includes('class="fy"') ? '\n' + PICKER : ''}
</body>
</html>
`;
}

function indexPage(posts, gtm) {
  const url = SITE + '/blog';
  const desc = 'Plain-English guides to every kind of US loan: mortgages, car, personal and student loans, credit cards, credit scores, costs and your rights.';
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'CollectionPage', '@id': url, url, name: 'Blog', description: desc, isPartOf: { '@id': SITE + '/#site' }, inLanguage: 'en-US',
      mainEntity: { '@type': 'ItemList', itemListElement: posts.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: SITE + '/blog/' + p.slug, name: p.title })) } },
    crumbs([['Home', '/'], ['Blog', '/blog']]),
  ] };
  const card = (p) => `<a class="bcard" href="/blog/${p.slug}"><span class="eyebrow">${esc(p.kicker || 'Complete guide')}</span><h3>${esc(p.title)}</h3><p>${esc(p.desc)}</p><span class="m">${p.mins} min read · Updated ${fmt(p.upd || p.pub)}</span></a>`;
  return `${head({ title: 'Blog: complete guides to borrowing | loanrates.fyi', desc, url, type: 'website', ld, gtm: gtm[0] })}
<body>
${gtm[1]}
${header()}
<main class="wrap">
 <div style="padding-top:56px;max-width:820px">
  <div class="eyebrow">Blog</div>
  <h1>Every loan, explained</h1>
  <p class="dek">In-depth guides to every kind of US loan and everything around borrowing. Written in plain English, with worked examples, and every number sourced and dated. For short answers to single questions, see <a href="/learn" style="text-decoration:underline;text-decoration-color:#D7C397">Borrowing 101</a>.</p>
 </div>
 ${CATS.map(([k, name, sub]) => { const list = posts.filter((p) => p.cat === k); return list.length ? `<section${k === 'invest' ? ' id="portfolio" style="scroll-margin-top:90px"' : ''}><div class="sh"><h2 class="serif">${esc(name)}</h2><div class="rule"></div></div><p class="lede">${esc(sub)}</p><div class="bgrid">${list.map(card).join('')}</div></section>` : ''; }).join('\n ')}
</main>
${footer(posts)}
</body>
</html>
`;
}

export function buildBlog(out, gtmHead = '', gtmBody = '') {
  const posts = loadPosts().filter((p) => !p.draft);
  const gtm = [gtmHead, gtmBody];
  fs.mkdirSync(path.join(out, 'blog'), { recursive: true });
  fs.writeFileSync(path.join(out, 'blog.html'), indexPage(posts, gtm));
  // Video thumbnails (rendered by tools/blog-thumbs.cjs) are served from /blog/thumbs/.
  const th = path.join(root, 'source/blog/thumbs');
  if (fs.existsSync(th)) { fs.mkdirSync(path.join(out, 'blog/thumbs'), { recursive: true }); for (const f of fs.readdirSync(th)) fs.copyFileSync(path.join(th, f), path.join(out, 'blog/thumbs', f)); }
  // Charts in data stories are served from /blog/charts/.
  const ch = path.join(root, 'source/blog/charts');
  if (fs.existsSync(ch)) { fs.mkdirSync(path.join(out, 'blog/charts'), { recursive: true }); for (const f of fs.readdirSync(ch)) fs.copyFileSync(path.join(ch, f), path.join(out, 'blog/charts', f)); }
  for (const p of posts) fs.writeFileSync(path.join(out, 'blog', p.slug + '.html'), postPage(p, posts, gtm));
  // RSS feed, so feed readers, aggregators and search engines hear about new posts.
  const day = (d) => new Date(d + 'T12:00:00Z').toUTCString();
  const items = [...posts].sort((a, b) => (b.pub || '').localeCompare(a.pub || '')).slice(0, 50).map((p) => `<item><title>${esc(p.title)}</title><link>${SITE}/blog/${p.slug}</link><guid>${SITE}/blog/${p.slug}</guid><pubDate>${day(p.pub)}</pubDate><description>${esc(p.desc || p.meta || '')}</description></item>`).join('\n');
  fs.writeFileSync(path.join(out, 'feed.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>loanrates.fyi guides and data stories</title><link>${SITE}/blog</link><description>Plain-English guides to US loans, with public data.</description><language>en-us</language><atom:link href="${SITE}/feed.xml" rel="self" type="application/rss+xml"/>\n${items}\n</channel></rss>\n`);
  const sm = path.join(out, 'sitemap.xml');
  if (fs.existsSync(sm)) {
    let x = fs.readFileSync(sm, 'utf8').replace(/\s*<url><loc>https:\/\/loanrates\.fyi\/blog[^<]*<\/loc>[^\n]*<\/url>/g, '');
    const newest = posts.map((p) => p.upd || p.pub).sort().pop();
    const add = [['/blog', newest], ...posts.map((p) => ['/blog/' + p.slug, p.upd || p.pub])]
      .map(([u, d]) => `  <url><loc>${SITE}${u}</loc>${d ? `<lastmod>${d}</lastmod>` : ''}</url>\n`).join('');
    fs.writeFileSync(sm, x.replace('</urlset>', add + '</urlset>'));
  }
  console.log('blog', posts.length, 'posts:', posts.map((p) => `${p.slug} (${p.words} words)`).join(', '));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const idx = fs.readFileSync(path.join(root, 'site/index.html'), 'utf8');
  const h = (idx.match(/<!-- Google Tag Manager -->[\s\S]*?gtag\('config'[^<]*<\/script>/) || [''])[0];
  const b = (idx.match(/<noscript><iframe src="https:\/\/www\.googletagmanager[\s\S]*?<\/noscript>/) || [''])[0];
  buildBlog(path.join(root, 'site'), h, b);
}

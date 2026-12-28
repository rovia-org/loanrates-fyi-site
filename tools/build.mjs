// Usage: node build.mjs <Main.dc.html> <ds/rovia dir> <out dir>
import fs from 'node:fs';
import path from 'node:path';
import { PAGES, SITE } from './pages.mjs';
import vm from 'node:vm';
import { toSite } from './rates/refresh.mjs';
const LIVE_LOADER = `
;(function(){ try { fetch('/api/rates').then(function(r){ return r.ok ? r.json() : null; }).then(function(d){
  if (!d || !d.rows || !d.rows.length) return;
  LROWS = d.rows; if (d.asOf) ASOF = d.asOf; if (d.bench && d.bench.length === BENCH.length) BENCH = d.bench;
  RATE_CATS = ['Mortgage','HELOC','Auto','Personal','Investments','Student refi'].filter(function(c){ return LROWS.some(function(x){ return x[0]===c; }); });
  window.__dcMount(Component);
}).catch(function(){}); } catch(e){} })();
`;
const [src, dsDir, out] = process.argv.slice(2);
const here = path.dirname(new URL(import.meta.url).pathname);
const html = fs.readFileSync(src, 'utf8');

const between = (s, a, b) => { const i = s.indexOf(a); const j = s.indexOf(b, i); if (i < 0 || j < 0) throw new Error('missing ' + a); return s.slice(i + a.length, j); };
let body = between(html, '<x-dc>', '</x-dc>');
const helmet = between(body, '<helmet>', '</helmet>');
body = body.replace('<helmet>' + helmet + '</helmet>', '');
body = body.replace(/<sc-(if|for)\b/g, '<template data-sc="$1"').replace(/<\/sc-(if|for)>/g, '</template>');
body = body.replace(/(src|href)="\.\/ds\//g, '$1="/ds/');
// Canvas uploads (/_blob/<id>) map to files kept in source/ds/rovia/assets.
const BLOBS = { 'a2d92511ad822fdfde887418c1a75226': '/ds/brand/assets/shivang-badaya.jpg', 'cb1e5d212220891da6bcf4ba962191e3': '/ds/brand/assets/loanrates-logo.svg', '156e79657fffcddb8c1053b2dc8d7bd4': '/ds/brand/assets/loanrates-symbol.svg' };
const unblob = (t) => t.replace(/\/_blob\/([0-9a-f]+)/g, (x, id) => BLOBS[id] || x);
body = unblob(body);
const m = /<script type="text\/x-dc"[^>]*>([\s\S]*?)<\/script>/.exec(html);
if (!m) throw new Error('no logic script');
const title = (/<title>([^<]*)<\/title>/.exec(html) || [])[1] || 'loanrates.fyi';

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(path.join(out, 'js'), { recursive: true });
fs.cpSync(dsDir, path.join(out, 'ds/rovia'), { recursive: true });
// Keep only @font-face rules whose font file was shipped.
const cssPath = path.join(out, 'ds/rovia/colors_and_type.css');
const css = fs.readFileSync(cssPath, 'utf8').split('\n').filter((l) => {
  const f = /@font-face[^}]*url\("([^"]+)"\)/.exec(l);
  return !f || fs.existsSync(path.join(out, 'ds/rovia', f[1])) || fs.existsSync(path.join(out, 'ds/rovia', f[1].replace(/\.otf$/, '.woff2')));
}).map((l) => l.replace(/url\("(fonts\/[^"]+)\.otf"\)/, (m, b) => fs.existsSync(path.join(out, 'ds/rovia', b + '.woff2')) ? `url("${b}.woff2") format("woff2")` : `url("${b}.otf") format("opentype")`).replace(/font-style: (normal|italic); \}/, 'font-style: $1; font-display: swap; }')).join('\n');
fs.writeFileSync(cssPath, css.replace(/^\/\*[\s\S]*?\*\/\s*/, ''));
fs.copyFileSync(path.join(here, "node_modules/preact/dist/preact.min.umd.js"), path.join(out, 'js/preact.min.js'));
fs.copyFileSync(path.join(here, 'runtime.js'), path.join(out, 'js/runtime.js'));
// pdf.js reads uploaded loan documents in the visitor's browser (files are never sent anywhere).
fs.cpSync(path.join(path.dirname(src), 'vendor/pdfjs'), path.join(out, 'js/pdfjs'), { recursive: true });
fs.writeFileSync(path.join(out, 'js/tpl.js'), 'window.__dcTpl=' + JSON.stringify(body) + ';\n');
const LIVE = liveRates();
fs.writeFileSync(path.join(out, 'js/site.js'), LIVE + unblob(m[1]).replace(/(['"])\.\/ds\//g, '$1/ds/') + '\n;window.__dcMount(Component);\n' + (LIVE ? LIVE_LOADER : ''));

const iso = (d) => { const x = new Date(d + ' 12:00 UTC'); return isNaN(x) ? undefined : x.toISOString().slice(0, 10); };
const ORG = { '@type': 'Organization', '@id': SITE + '/#org', name: 'loanrates.fyi', url: SITE + '/', logo: SITE + '/icon-512.png', description: 'Free US loan rate comparisons, public borrowing data and plain-English guides. Not a lender.', sameAs: ['https://x.com/loanrates_fyi', 'https://instagram.com/loanrates.fyi', 'https://www.youtube.com/@loanrates_fyi', 'https://www.linkedin.com/company/loanrates-fyi'] };
const AUTHOR = { '@type': 'Person', '@id': SITE + '/authors/shivang-badaya#person', name: 'Shivang Badaya', jobTitle: 'Author, Borrowing 101', url: SITE + '/authors/shivang-badaya' };
function ldFor(p) {
  const g = [];
  const url = SITE + p.path;
  if (p.key === 'home') g.push({ '@type': 'WebSite', '@id': SITE + '/#site', name: 'loanrates.fyi', url: SITE + '/', publisher: { '@id': SITE + '/#org' }, inLanguage: 'en-US' }, ORG);
  else g.push({ '@type': 'WebPage', '@id': url, url, name: p.title, description: p.desc, isPartOf: { '@id': SITE + '/#site' }, inLanguage: 'en-US' });
  if (p.key === 'blog') g.push({ '@type': 'Course', name: 'Borrowing 101', description: p.desc, provider: ORG, url, isAccessibleForFree: true, inLanguage: 'en-US' });
  if (p.kind === 'lesson') {
    g.push({ '@type': 'Article', headline: p.name, description: p.desc, url, mainEntityOfPage: url, author: AUTHOR, publisher: ORG, datePublished: iso(p.pub), dateModified: iso(p.upd || p.pub), image: SITE + '/og/' + p.og + '.png', articleSection: p.module, inLanguage: 'en-US', isPartOf: { '@type': 'Course', name: 'Borrowing 101', url: SITE + '/learn' } });
    if (p.faq && p.faq.length) g.push({ '@type': 'FAQPage', mainEntity: p.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });
  }
  if (p.kind === 'story') g.push({ '@type': 'Article', headline: p.name, description: p.desc, url, mainEntityOfPage: url, publisher: ORG, image: SITE + '/og/stories.png', inLanguage: 'en-US', genre: 'Composite example', isPartOf: { '@type': 'CollectionPage', name: 'Borrower stories', url: SITE + '/stories' } });
  if (p.kind === 'calc') g.push({ '@type': 'WebApplication', name: p.name, description: p.desc, url, applicationCategory: 'FinanceApplication', operatingSystem: 'Any', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' } });
  if (p.crumbs) g.push({ '@type': 'BreadcrumbList', itemListElement: [['Home', '/'], ...p.crumbs].map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + path })) });
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': g }).replace(/</g, '\\u003c');
}
// Live rates: data/rates.json (last confirmed rates) goes in ahead of the site logic as window.__lrRates.
// After the page loads, /api/rates (api/rates.mjs, re-reads lender pages, cached 3 hours) replaces it and the page re-renders.
function liveRates() {
  const f = path.join(here, '..', 'data', 'rates.json');
  if (!fs.existsSync(f)) return '';
  const d = toSite(JSON.parse(fs.readFileSync(f, 'utf8')));
  console.log('live rates:', d.rows.length, 'rows | as of', d.asOf);
  return `window.__lrRates = ${JSON.stringify(d)};\n`;
}
const esc = (t) => t.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
fs.cpSync(path.join(path.dirname(src), 'og'), path.join(out, 'og'), { recursive: true });
// Open data downloads (HMDA 2025 summaries), linked from Kaggle, Zenodo and Hugging Face listings.
fs.cpSync(path.join(path.dirname(src), 'downloads'), path.join(out, 'data'), { recursive: true });
const pageHtml = (p) => `<!doctype html>
<html lang="en-US">
<head>
${gtmHead()}
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="p:domain_verify" content="0106b567b98a7456810d5fb7d773ae2e"/>
<title>${esc(p.title)}</title>
<meta name="description" content="${esc(p.desc)}">
<link rel="canonical" href="${SITE}${p.path}">
<meta property="og:type" content="${p.kind === 'lesson' || p.kind === 'story' ? 'article' : 'website'}">${p.kind === 'lesson' && iso(p.pub) ? `\n<meta property="article:published_time" content="${iso(p.pub)}">\n<meta property="article:modified_time" content="${iso(p.upd || p.pub)}">\n<meta property="article:author" content="Shivang Badaya">` : ''}
<meta property="og:site_name" content="loanrates.fyi">
<meta property="og:title" content="${esc(p.title)}">
<meta property="og:description" content="${esc(p.desc)}">
<meta property="og:url" content="${SITE}${p.path}">
<meta property="og:image" content="${SITE}/og/${p.og || p.key}.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(p.head ? p.head + ': ' + p.sub : p.title)}">
<meta property="og:locale" content="en_US">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(p.title)}">
<meta name="twitter:description" content="${esc(p.desc)}">
<meta name="twitter:image" content="${SITE}/og/${p.og || p.key}.png">
<meta name="theme-color" content="#FAF9F6">
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<script type="application/ld+json">${ldFor(p)}</script>
<link rel="preload" href="/ds/rovia/fonts/TWKLausanne-400.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/ds/rovia/colors_and_type.css">
${helmet.trim()}
</head>
<body>
${gtmBody()}
<div id="root"></div>
<script src="/js/preact.min.js"></script>
<script src="/js/tpl.js"></script>
<script src="/js/runtime.js"></script>
<script src="/js/site.js"></script>
${intercomTag()}</body>
</html>
`;
for (const p of PAGES) fs.writeFileSync(path.join(out, p.file), pageHtml(p));
// Sub-pages (each lesson, quiz, calculator and story): the site logic lists them in LR_ROUTES.all().
const siteJs = fs.readFileSync(path.join(out, 'js/site.js'), 'utf8');
const ctx = { console, DCLogic: class {}, document: {}, location: { pathname: '/', hostname: 'build' }, history: {}, localStorage: { getItem: () => null, setItem() {} }, setTimeout };
ctx.window = ctx; ctx.window.localStorage = ctx.localStorage; ctx.__dcMount = () => {};
vm.createContext(ctx); vm.runInContext(siteJs, ctx);
const SUB = ctx.__lrRoutes.all().map((r) => ({ ...r, file: r.path.slice(1) + '.html' }));
for (const p of SUB) { fs.mkdirSync(path.dirname(path.join(out, p.file)), { recursive: true }); fs.writeFileSync(path.join(out, p.file), pageHtml(p)); }
console.log('sub-pages', SUB.length);
const today = new Date().toISOString().slice(0, 10);
fs.writeFileSync(path.join(out, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + [...PAGES, ...SUB].map((p) => `  <url><loc>${SITE}${p.path}</loc><lastmod>${iso(p.upd) || today}</lastmod></url>`).join('\n') + '\n</urlset>\n');
fs.writeFileSync(path.join(out, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);

for (const f of fs.readdirSync(path.join(path.dirname(src), 'brand-root'))) fs.copyFileSync(path.join(path.dirname(src), 'brand-root', f), path.join(out, f));
fs.writeFileSync(path.join(out, 'vercel.json'), JSON.stringify({
  cleanUrls: true,
  headers: [
    { source: '/ds/(.*)', headers: [{ key: 'Cache-Control', value: 'public, max-age=86400' }] }
  ]
}, null, 2) + '\n');
console.log('built', out, 'from', title);

// Serve the design-system files from /ds/brand/ (no company name in public URLs) and drop unused logo files.
fs.renameSync(path.join(out, 'ds/rovia'), path.join(out, 'ds/brand'));
for (const f of ['assets/rovia_on_white.svg', 'assets/rovia_on_blue.svg']) fs.rmSync(path.join(out, 'ds/brand', f), { force: true });
for (const f of [...PAGES.map((p) => p.file), ...SUB.map((p) => p.file), 'js/site.js', 'js/tpl.js']) {
  const fp = path.join(out, f);
  fs.writeFileSync(fp, fs.readFileSync(fp, 'utf8').split('/ds/rovia/').join('/ds/brand/'));
}

// Intercom support chat on every page. The app id is the workspace id (public, it ships in every page).
// Empty keeps the chat off. Set to 'l6sbuvo5' once the messenger shows the loanrates.fyi brand, not Rovia.
// Google Tag Manager (Rovia's container for loanrates.fyi). GA4 is set up inside the container.

// Channel attribution script, inlined in every page's head (leading comment dropped).
function attrJs() { return fs.readFileSync(new URL('./attribution.js', import.meta.url), 'utf8').replace(/^\/\*[\s\S]*?\*\/\s*/, '')
  .split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('//')).join('\n'); }
function gtmHead() { const GTM_ID = 'GTM-NMJW7SQW';
  return GTM_ID ? `<!-- Google Tag Manager -->
<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${GTM_ID}');</script>
<!-- End Google Tag Manager -->
<!-- Channel attribution (tools/attribution.js): carries utm tags across pages, org when untagged -->
<script>${attrJs()}</script>
<!-- Google Analytics 4: LoanRates property, web stream Loanrates.FYI -->
<script async src="https://www.googletagmanager.com/gtag/js?id=G-R52Z1JPYY7"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','G-R52Z1JPYY7',{page_location:(window.lrAttr&&window.lrAttr.gaLoc)||location.href});gtag('config','AW-18662154146');</script>` : '';
}
function gtmBody() { const GTM_ID = 'GTM-NMJW7SQW';
  return GTM_ID ? `<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=${GTM_ID}" height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>` : '';
}
function intercomTag() {
  const INTERCOM_APP_ID = '';
  if (!INTERCOM_APP_ID) return '';
  return `<script>window.intercomSettings={api_base:"https://api-iam.intercom.io",app_id:"${INTERCOM_APP_ID}"};(function(){var w=window,ic=w.Intercom;if(typeof ic==="function"){ic("reattach_activator");ic("update",w.intercomSettings);}else{var d=document,i=function(){i.c(arguments);};i.q=[];i.c=function(a){i.q.push(a);};w.Intercom=i;var l=function(){var s=d.createElement("script");s.type="text/javascript";s.async=true;s.src="https://widget.intercom.io/widget/${INTERCOM_APP_ID}";var x=d.getElementsByTagName("script")[0];x.parentNode.insertBefore(s,x);};if(d.readyState==="complete")l();else w.addEventListener("load",l,false);}})();</script>
`;
}

// Monthly report page (/report), built from source/report/.
import { buildReport } from './report.mjs';
buildReport(out, gtmHead(), gtmBody());

// Blog (/blog and /blog/<slug>), built from source/blog/.
import { buildBlog } from './blog.mjs';
buildBlog(out, gtmHead(), gtmBody());

// Programmatic data pages (/auto-loans, /mortgage-rates, /mortgage-lenders), built from source/programmatic/.
import { buildProgrammatic } from './programmatic.mjs';
buildProgrammatic(out, gtmHead(), gtmBody());

// 404 page (unknown addresses get a real 404, not the homepage), methodology and author pages.
import { buildStaticPages } from './static-pages.mjs';
buildStaticPages(out, gtmHead(), gtmBody(), SUB.filter((p) => p.kind === 'lesson'));

// Search ad landing pages (/loan-against-equity, /margin-loans, /box-spread-loan...), kept out of search results and the sitemap.
import { buildLandingPages } from './landing-pages.mjs';
console.log('landing pages', buildLandingPages(out, gtmHead(), gtmBody()));

// Write each app page's rendered HTML into the file, for crawlers that don't run JavaScript.
import { prerender } from './prerender.mjs';
console.log('prerendered', await prerender(out, [...PAGES.map((p) => p.file), ...SUB.map((p) => p.file)]), 'app pages');

// Share images: point every page at its own image (source/og/p/<path>.jpg) or its section's (source/og/<section>.jpg),
// with the full set of Open Graph / Twitter tags, the same image in the page's structured data, and in the sitemap.
// The images are made by tools/og.mjs.
import { ogPages } from './og-pages.mjs';
console.log('share images set on', ogPages(out, SITE), 'pages');

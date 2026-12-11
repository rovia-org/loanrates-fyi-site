// Plain static pages outside the app: 404, methodology (how every number is made) and the author page.
// Trust pages matter on a money site: they tell readers and search engines where figures come from and who writes.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadPosts } from './blog.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://loanrates.fyi';
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const ORG = { '@type': 'Organization', '@id': SITE + '/#org', name: 'loanrates.fyi', url: SITE + '/' };
const PERSON_ID = SITE + '/authors/shivang-badaya#person';
const CSS = `.sp{padding:40px 0 72px;max-width:760px}.sp h1{margin:0 0 14px}.sp .dek{font-size:19px;line-height:1.55;color:#5C6879;margin:0 0 28px}
.sp h2{font-family:'Canela Deck',Georgia,serif;font-weight:400;font-size:28px;line-height:1.2;color:#26334B;margin:36px 0 10px}
.sp p,.sp li{font-size:17px;line-height:1.65;color:#3D4A61}.sp p{margin:0 0 14px}.sp ul{padding-left:20px;margin:0 0 14px}.sp li{margin-bottom:6px}
.sp .links{display:flex;flex-wrap:wrap;gap:8px}.sp .links a{border:1px solid #DCE4EF;background:#fff;border-radius:999px;padding:10px 16px;font-size:15px}.sp .links a:hover{border-color:#D7C397}
.sp .crumbs{font-size:13px;color:#8A847A;margin-bottom:18px;display:flex;gap:6px;flex-wrap:wrap}.sp .crumbs a{color:#8A847A}
.sp .who{display:flex;gap:18px;align-items:center;margin:0 0 24px}.sp .who img{border-radius:50%}
.sp .muted{font-size:14px;color:#8A847A}
@media (max-width:560px){.sp{padding-top:28px}.sp h2{font-size:24px}.sp p,.sp li{font-size:16px}.sp .dek{font-size:17px}}`;

function shell({ title, desc, url, ld, robots, main }, head, body) {
  return `<!doctype html>
<html lang="en-US">
<head>
${head}
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
${desc ? `<meta name="description" content="${esc(desc)}">\n` : ''}${robots ? `<meta name="robots" content="${robots}">\n` : ''}${url ? `<link rel="canonical" href="${SITE}${url}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="loanrates.fyi">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${SITE}${url}">
<meta property="og:image" content="${SITE}/og/rates.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
` : ''}<meta name="theme-color" content="#FAF9F6">
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<link rel="preload" href="/ds/brand/fonts/TWKLausanne-400.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/ds/brand/colors_and_type.css">
<link rel="stylesheet" href="/css/data-pages.css">
<style>${CSS}</style>
${ld ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': ld }).replace(/</g, '\\u003c')}</script>\n` : ''}</head>
<body>
${body}
<header class="hd"><div class="wrap">
 <a href="/" class="logo" aria-label="loanrates.fyi home"><img src="/ds/brand/assets/loanrates-logo.svg" alt="loanrates.fyi" width="187" height="36" style="display:block;height:36px;width:auto"></a>
 <nav class="mn" aria-label="Main"><a href="/rates">Rates</a><a href="/calculators">Calculators</a><a href="/learn">Learn</a><a href="/blog">Blog</a><a href="/stories">Stories</a></nav>
 <a href="/check" class="btn-gold">Check my rate</a>
</div></header>
<main class="wrap sp">
${main}
</main>
<footer><div class="wrap">
<div class="foot-links">
 <div><b>Rates</b><a href="/rates">Today's lender rates</a><a href="/mortgage-rates">Mortgage rates by state</a><a href="/auto-loans">Car loan rates by state</a></div>
 <div><b>Learn</b><a href="/blog">Guides</a><a href="/learn">Borrowing 101</a><a href="/stories">Borrower stories</a></div>
 <div><b>Tools</b><a href="/calculators">Calculators</a><a href="/report">Borrowing cost report</a><a href="/check">Check my rate</a></div>
 <div><b>About</b><a href="/about">About us</a><a href="/methodology">How we get our numbers</a><a href="/authors/shivang-badaya">Our author</a></div>
</div>
loanrates.fyi shows published rates and official data for information only. It is not a lender and does not make loans.</div></footer>
</body>
</html>
`;
}
const crumbs = (c) => ({ '@type': 'BreadcrumbList', itemListElement: c.map(([n, u], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: SITE + u })) });

function notFound() {
  return { title: 'Page not found | loanrates.fyi', robots: 'noindex', main: `<h1>We couldn't find that page</h1>
<p class="dek">The address may be mistyped, or the page may have moved. These are the places most people are looking for:</p>
<div class="links"><a href="/">Home</a><a href="/rates">Today's lender rates</a><a href="/mortgage-rates">Mortgage rates by state</a><a href="/auto-loans">Car loan rates by state</a><a href="/blog">Loan guides</a><a href="/learn">Borrowing 101</a><a href="/calculators">Calculators</a><a href="/check">Check my rate</a></div>` };
}

function methodology(today) {
  const url = '/methodology';
  const title = 'How we get our numbers: sources and methods | loanrates.fyi';
  const desc = 'Where every rate and figure on loanrates.fyi comes from: lender pages, Freddie Mac, the Federal Reserve, HMDA, Experian and the NY Fed, and how we process them.';
  return { url, title, desc, mod: today,
    ld: [{ '@type': 'WebPage', '@id': SITE + url, url: SITE + url, name: title, description: desc, inLanguage: 'en-US', dateModified: today, publisher: ORG, isPartOf: { '@id': SITE + '/#site' } }, crumbs([['Home', '/'], ['How we get our numbers', url]])],
    main: `<nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a><span>/</span><span>How we get our numbers</span></nav>
<h1>How we get our numbers</h1>
<p class="dek">Every rate and figure on loanrates.fyi comes from a public source and carries its date. This page explains where each kind of number comes from, how we process it, and what it can and can't tell you.</p>
<h2>Today's lender rates</h2>
<p>The rates table on <a href="/rates">Rates</a> shows rates that lenders publish on their own websites: banks, credit unions and brokerages, with the APR, points, fees and assumptions each lender states. We read those pages regularly; the page you see is refreshed at most every few hours.</p>
<ul>
<li>A rate is only updated when we can read it from the lender's page and it falls in a sensible range. If a lender's page can't be read, we keep the last confirmed rate and show the date it was confirmed.</li>
<li>A rate that hasn't been confirmed for 14 days is removed rather than shown stale.</li>
<li>We never fill in or estimate a lender's rate. Published rates are usually a lender's best rate for its strongest borrowers; your own offer depends on your credit, the loan and the property or car.</li>
</ul>
<p>National averages come from official sources: the Freddie Mac Primary Mortgage Market Survey (weekly 30-year and 15-year fixed mortgage rates) and the Federal Reserve's G.19 consumer credit release (credit card, personal loan and auto loan rates at banks).</p>
<h2>Mortgage rates by state, county and lender</h2>
<p>The <a href="/mortgage-rates">mortgage rate</a> and <a href="/mortgage-lenders">lender</a> pages use the public loan-level data that lenders report under the Home Mortgage Disclosure Act (HMDA), published by the FFIEC and the CFPB. These are rates borrowers actually got at closing, not advertised rates.</p>
<ul>
<li>Rate figures cover home-purchase loans originated in 2025: 30-year fixed, conventional, first-lien loans for an owner-occupied, site-built, single-unit home. Open-end, reverse and business-purpose loans are left out, as are reported rates outside 1% to 15%.</li>
<li>We show the median (half of borrowers paid less) and the middle half (the 25th to 75th percentile). Counties appear once they have at least 100 such loans; a lender appears in a state once it made at least 50.</li>
<li>Lenders owned by home builders are marked, because builders often pay to buy down the rate on new homes they sell, which makes those lenders' rates look lower than a typical buyer would get.</li>
<li>Borrowers differ between lenders and places (credit, down payment, points paid), so a lower median is a comparison of outcomes, not a quote.</li>
</ul>
<h2>Car loan rates by credit score</h2>
<p>The <a href="/auto-loans">car loan</a> pages use Experian's State of the Automotive Finance Market report: average APRs on new and used car loans for each VantageScore credit tier, nationally. Lenders don't publish different rates by state, so these averages are the same in every state; what changes by state is which credit unions you can join and how much car debt people carry there (from the New York Fed's Consumer Credit Panel). Monthly payments and total interest are our own calculations using the standard loan payment formula.</p>
<h2>The borrowing cost report and calculator</h2>
<p><a href="/report">What borrowing costs in America</a> combines home values (Zillow Home Value Index), property taxes (US Census Bureau American Community Survey), household debt by state (New York Fed), car loan rates by credit tier (Experian), mortgage rates (Freddie Mac) and card and personal loan rates (Federal Reserve G.19). Each figure on the page names its source and date.</p>
<h2>Calculators</h2>
<p>Our <a href="/calculators">calculators</a> use the standard fixed-rate amortization formula. Results are estimates before taxes, insurance and fees unless the calculator says otherwise.</p>
<h2>Borrower stories</h2>
<p>The <a href="/stories">borrower stories</a> are composite examples, not real people. Each one is built from typical loan sizes, rates and terms, and every dollar figure in a story is calculated from those inputs, so the lesson in it holds even though the person is illustrative.</p>
<h2>Guides and Borrowing 101</h2>
<p>The <a href="/blog">guides</a> and <a href="/learn">Borrowing 101</a> lessons are written by <a href="/authors/shivang-badaya">Shivang Badaya</a>. Each one lists its sources, mostly primary ones such as the CFPB, the Federal Reserve, FINRA and federal law, and shows when it was published and last updated. Content is general education, not financial, tax or legal advice.</p>
<p class="muted">Last reviewed ${new Date(today + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })}.</p>` };
}

function author(posts, lessons, today) {
  const url = '/authors/shivang-badaya';
  const bio = 'Shivang Badaya writes Borrowing 101 and the loanrates.fyi guides. Shivang has worked in strategy and growth at Zolve, a cross-border banking platform, and earlier as an investor covering financial services and technology.';
  const title = 'Shivang Badaya, author of Borrowing 101 | loanrates.fyi';
  const desc = 'Shivang Badaya writes the loanrates.fyi guides and the Borrowing 101 course on US loans, credit and borrowing costs.';
  return { url, title, desc, mod: today,
    ld: [{ '@type': 'ProfilePage', '@id': SITE + url, url: SITE + url, name: title, inLanguage: 'en-US', dateModified: today, mainEntity: { '@type': 'Person', '@id': PERSON_ID, name: 'Shivang Badaya', jobTitle: 'Author, Borrowing 101', description: bio, image: SITE + '/ds/brand/assets/shivang-badaya.jpg', url: SITE + url, worksFor: ORG } }, crumbs([['Home', '/'], ['Shivang Badaya', url]])],
    main: `<nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a><span>/</span><span>Authors</span><span>/</span><span>Shivang Badaya</span></nav>
<div class="who"><img src="/ds/brand/assets/shivang-badaya.jpg" alt="Shivang Badaya" width="88" height="88"><div><h1>Shivang Badaya</h1><div class="muted">Author, Borrowing 101</div></div></div>
<p class="dek">${esc(bio)}</p>
<p>Every guide and lesson lists its sources and the date it was last updated. Read <a href="/methodology">how we get our numbers</a> for where the rates and data come from.</p>
<h2>Guides</h2>
<div class="links">${posts.map((p) => `<a href="/blog/${p.slug}">${esc(p.short || p.title)}</a>`).join('')}</div>
<h2>Borrowing 101 lessons</h2>
<div class="links">${lessons.map((l) => `<a href="${l.path}">${esc(l.name)}</a>`).join('')}</div>` };
}

function about(today) {
  const url = '/about';
  const title = 'About loanrates.fyi';
  const desc = 'loanrates.fyi shows what US borrowers really pay: published lender rates, public loan data and plain-English guides. It is free and it is not a lender.';
  return { url, title, desc, mod: today,
    ld: [{ '@type': 'AboutPage', '@id': SITE + url, url: SITE + url, name: title, description: desc, inLanguage: 'en-US', dateModified: today, about: ORG, publisher: ORG }, crumbs([['Home', '/'], ['About', url]])],
    main: `<nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a><span>/</span><span>About</span></nav>
<h1>About loanrates.fyi</h1>
<p class="dek">loanrates.fyi helps people in the US see what borrowing really costs, so they can tell whether the rate they were offered is a good one.</p>
<h2>What you'll find here</h2>
<ul>
<li><b>Today's lender rates.</b> Rates that banks, credit unions and brokerages publish on their own sites, next to official national averages, on <a href="/rates">Rates</a>.</li>
<li><b>What borrowers actually paid.</b> Mortgage rates from millions of real home loans reported under the Home Mortgage Disclosure Act, by <a href="/mortgage-rates">state and county</a> and by <a href="/mortgage-lenders">lender</a>, and car loan rates by <a href="/auto-loans">credit score and state</a>.</li>
<li><b>Check my rate.</b> A free form that compares your own loan with borrowers like you: <a href="/check">Check my rate</a>.</li>
<li><b>Guides and lessons.</b> Long-form <a href="/blog">guides</a> to every kind of US loan, the <a href="/learn">Borrowing 101</a> course, <a href="/calculators">calculators</a> and worked <a href="/stories">borrower stories</a>.</li>
</ul>
<h2>How we work</h2>
<p>Every rate and figure comes from a public source and shows its date. <a href="/methodology">How we get our numbers</a> lists each source and how we process it. We don't invent rates: where we show an example, the numbers come from standard loan math on published rates, and the borrower stories are marked as composite examples.</p>
<p>Guides and lessons are written by <a href="/authors/shivang-badaya">Shivang Badaya</a>, list their sources, and carry the date they were last updated.</p>
<h2>What we are not</h2>
<p>loanrates.fyi is not a lender, broker or financial adviser, and it does not make loans. Nothing here is a loan offer or personal advice. Rates change daily, so check the current rate and terms with a lender before you apply.</p>` };
}

export function buildStaticPages(out, head, body, lessons) {
  const today = new Date().toISOString().slice(0, 10);
  fs.writeFileSync(path.join(out, '404.html'), shell(notFound(), head, body));
  const posts = loadPosts().filter((p) => !p.draft);
  const pages = [about(today), methodology(today), author(posts, lessons, today)];
  for (const p of pages) {
    const f = path.join(out, p.url.slice(1) + '.html');
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, shell(p, head, body));
  }
  const sm = path.join(out, 'sitemap.xml');
  if (fs.existsSync(sm)) {
    const x = fs.readFileSync(sm, 'utf8');
    const add = pages.filter((p) => !x.includes(`fyi${p.url}<`)).map((p) => `  <url><loc>${SITE}${p.url}</loc><lastmod>${p.mod}</lastmod></url>\n`).join('');
    if (add) fs.writeFileSync(sm, x.replace('</urlset>', add + '</urlset>'));
  }
  return pages.length;
}

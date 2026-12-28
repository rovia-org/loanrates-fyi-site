// Plain static pages outside the app: 404, methodology (how every number is made), the author page, Privacy Policy and Terms of Use.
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
const CSS = `.sp{padding-top:40px;padding-bottom:72px;max-width:760px}.sp h1{margin:0 0 14px}.sp .dek{font-size:19px;line-height:1.55;color:#5C6879;margin:0 0 28px}
.sp h2{font-family:'Canela Deck',Georgia,serif;font-weight:400;font-size:28px;line-height:1.2;color:#26334B;margin:36px 0 10px}
.sp p,.sp li{font-size:17px;line-height:1.65;color:#3D4A61}.sp p{margin:0 0 14px}.sp ul{padding-left:20px;margin:0 0 14px}.sp li{margin-bottom:6px}
.sp .links{display:flex;flex-wrap:wrap;gap:8px}.sp .links a{border:1px solid #DCE4EF;background:#fff;border-radius:999px;padding:10px 16px;font-size:15px}.sp .links a:hover{border-color:#D7C397}
.sp .crumbs{font-size:13px;color:#8A847A;margin-bottom:18px;display:flex;gap:6px;flex-wrap:wrap}.sp .crumbs a{color:#8A847A}
.sp .who{display:flex;gap:18px;align-items:center;margin:0 0 24px}.sp .who img{border-radius:50%}
.sp .muted{font-size:14px;color:#8A847A}
@media (max-width:560px){.sp{padding-top:28px}.sp h2{font-size:24px}.sp p,.sp li{font-size:16px}.sp .dek{font-size:17px}}`;

export function shell({ title, desc, url, ld, robots, main, css, cls = 'sp', cta = '/check' }, head, body) {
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
<style>${CSS}${css || ''}</style>
${ld ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': ld }).replace(/</g, '\\u003c')}</script>\n` : ''}</head>
<body>
${body}
<header class="hd"><div class="wrap">
 <a href="/" class="logo" aria-label="loanrates.fyi home"><img src="/ds/brand/assets/loanrates-logo.svg" alt="loanrates.fyi" width="187" height="36" style="display:block;height:36px;width:auto"></a>
 <nav class="mn" aria-label="Main"><a href="/rates">Rates</a><a href="/calculators">Calculators</a><a href="/learn">Learn</a><a href="/blog">Blog</a><a href="/stories">Stories</a></nav>
 <a href="${cta}" class="btn-gold">Check my rate</a>
</div></header>
<main class="wrap ${cls}">
${main}
</main>
<footer><div class="wrap">
<div class="foot-links">
 <div><b>Rates</b><a href="/rates">Today's lender rates</a><a href="/mortgage-rates">Mortgage rates by state</a><a href="/auto-loans">Car loan rates by state</a></div>
 <div><b>Learn</b><a href="/blog">Guides</a><a href="/blog#portfolio">Borrowing against your portfolio</a><a href="/learn">Borrowing 101</a><a href="/stories">Borrower stories</a></div>
 <div><b>Tools</b><a href="/calculators">Calculators</a><a href="/report">Borrowing cost report</a><a href="/check">Check my rate</a></div>
 <div><b>About</b><a href="/about">About us</a><a href="/methodology">How we get our numbers</a><a href="/infographics">Infographics</a><a href="/authors/shivang-badaya">Our author</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a></div>
</div>
loanrates.fyi is built on public data and on rates borrowers shared with us in 2026. It is for information only and is not guaranteed to be accurate, so check your own rate with any lender or platform named here before you decide. loanrates.fyi is not a lender and does not make loans, no lender pays to be listed or ranked, and nothing here is financial, tax or legal advice. If you ask us to, we may contact you about ways to lower your rate. Built in the community's interest, for borrowers.</div></footer>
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

// Privacy Policy and Terms of Use. Written from what the site really does (forms, uploads, analytics);
// CONTACT: set it to a working inbox once there is one; until then the pages point to the reply and note routes that reach the team today.
// Have a lawyer review both before relying on them.
const CONTACT = '';
const LEGAL_DATE = 'December 11, 2026';
const PRIVACY_DATE = 'December 28, 2026';
const mail = CONTACT ? `email <a href="mailto:${CONTACT}">${CONTACT}</a>` : 'reply to any email we have sent you, or write to us in the "Anything else" note at the end of <a href="/check">Check my rate</a>';
function legalPage(url, name, title, desc, today, body, date = LEGAL_DATE) {
  return { url, title, desc, mod: today,
    ld: [{ '@type': 'WebPage', '@id': SITE + url, url: SITE + url, name: title, description: desc, inLanguage: 'en-US', dateModified: today, publisher: ORG, isPartOf: { '@id': SITE + '/#site' } }, crumbs([['Home', '/'], [name, url]])],
    main: `<nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a><span>/</span><span>${name}</span></nav>
<h1>${name}</h1>
${body}
<p class="muted">Effective ${date}.</p>` };
}

function privacy(today) {
  return legalPage('/privacy', 'Privacy Policy', 'Privacy Policy | loanrates.fyi',
    'What loanrates.fyi collects when you browse or check your rate, why, who helps us handle it, and how to ask us to see or delete it.', today, `
<p class="dek">This policy explains what loanrates.fyi collects, why, who helps us handle it, and the choices you have. In this policy, "we" and "us" mean the team that runs loanrates.fyi.</p>
<h2>What you can do without telling us anything</h2>
<p>You can read the rates, data pages, guides, lessons and stories, and use every calculator, without giving us your name, email or any other details. Calculator inputs stay in your browser. Your Borrowing 101 progress and quiz answers are saved in your own browser's storage, not sent to us.</p>
<h2>What we collect when you check your rate</h2>
<p>If you use <a href="/check">Check my rate</a>, we collect what you choose to enter:</p>
<ul>
<li>Your loan details, such as loan type, rate, balance, term and payment.</li>
<li>Details about you that affect pricing: your state, household income range, citizenship or visa status, net worth range and age range.</li>
<li>Your email address, and any note you add.</li>
<li>A loan document, if you upload one (for example a Loan Estimate, loan contract or statement). Your browser reads the numbers from a PDF to fill in the form. When you add a document, a copy is saved straight away to a private cloud folder that only our team can open, even if you don't finish the form. Loan documents can contain your name, address, account numbers and other personal details, so only upload one if you're comfortable sharing it.</li>
</ul>
<p>Some pages have a shorter form for borrowing against investments. It asks only for the amount you want to borrow, roughly what your investments are worth, your email address and, if you want us to call, your phone number.</p>
<h2>What we collect automatically</h2>
<p>We use Google Analytics and Google Tag Manager to understand how the site is used: pages viewed, how visitors arrive, device and browser type, and approximate location. Google sets cookies to do this. We also use Google Ads. Its tag sets cookies that tell us whether someone who clicked one of our ads went on to send us a form, and Google may use them to choose which ads to show. Our hosting provider also keeps standard server logs, such as IP addresses and the pages requested, to run and protect the site.</p>
<h2>How we use it</h2>
<ul>
<li>To review your rate against published rates and averages, and to email you what we find.</li>
<li>To contact you about ways you might lower your rate, which can include loan options offered by other companies or by the company that runs this site. You decide whether to take any of them, and there's no obligation.</li>
<li>To include your rate, without your name or email, in the averages and figures we publish, as you agree when you submit.</li>
<li>To run, fix, protect and improve the site.</li>
</ul>
<h2>Who we share it with</h2>
<p>We don't sell your personal information, and lenders don't pay us for it. We share it only:</p>
<ul>
<li>With service providers that run parts of the site for us: Vercel (hosting), EmailJS (sending form submissions to our inbox), Google (document storage in Google Drive, and Google Analytics, Tag Manager and Google Ads). They handle the information under their own terms and privacy policies.</li>
<li>If the law requires it, or to protect the rights and safety of our users, the public or us.</li>
<li>If the site or the business behind it is sold or reorganized, with the new owner, who would have to keep this policy's promises for information already collected.</li>
</ul>
<h2>How long we keep it</h2>
<p>We keep your submission and any document for as long as we need it for the purposes above, and delete it sooner if you ask us to. Figures already published in anonymous averages can't be taken back out.</p>
<h2>Your choices</h2>
<ul>
<li>To ask what we hold about you, to correct it, or to delete it, ${mail}. We'll reply within 30 days.</li>
<li>Every email we send you can be stopped by replying "stop".</li>
<li>You can block or delete cookies in your browser settings, or use Google's <a href="https://tools.google.com/dlpage/gaoptout" rel="noopener">Analytics opt-out add-on</a>.</li>
</ul>
<p>Depending on your state, you may have further rights under its privacy law. Contact us and we'll honor them as the law requires.</p>
<h2>Security</h2>
<p>We use services with industry-standard security, keep uploaded documents in a private folder, and limit access to the people who need it. No website or email system is completely secure, so we can't guarantee that information you send us will never be accessed without permission.</p>
<h2>Children</h2>
<p>loanrates.fyi is for adults in the United States. We don't knowingly collect information from anyone under 18.</p>
<h2>Changes</h2>
<p>If we change this policy, we'll post the new version here with a new effective date.</p>
<h2>Contact</h2>
<p>For questions about this policy or your information, ${mail}.</p>`, PRIVACY_DATE);
}

function terms(today) {
  return legalPage('/terms', 'Terms of Use', 'Terms of Use | loanrates.fyi',
    'The terms for using loanrates.fyi: information only, not a lender, no guarantee of accuracy, and what you agree to when you share your rate.', today, `
<p class="dek">These terms apply when you use loanrates.fyi. By using the site, you agree to them. If you don't agree, please don't use the site.</p>
<h2>Information only</h2>
<p>loanrates.fyi is built on public data and on rates borrowers have shared with us. Everything on it, including rates, averages, rankings, calculators, guides, lessons and stories, is general information. It is not financial, tax, legal or investment advice, and it is not an offer of credit or a recommendation of any loan or lender.</p>
<h2>No guarantee of accuracy</h2>
<p>We work to keep figures correct and dated, and our <a href="/methodology">methodology</a> explains where they come from. But rates change daily, sources can be wrong or late, and your own rate depends on your credit, income, the loan and the property or car. We don't guarantee that anything on the site is accurate, complete or current. Always check your own rate with the lender or platform before you decide.</p>
<h2>We are not a lender</h2>
<p>loanrates.fyi does not make loans or decide who gets one. No lender pays to be listed or ranked. Any loan you take is between you and the lender, on that lender's terms.</p>
<h2>Calculators and stories</h2>
<p>Calculator results are estimates from the inputs you give and standard formulas, usually before taxes, insurance and fees. Borrower stories are composite examples, not real people, built to show how the numbers work.</p>
<h2>When you share your rate</h2>
<ul>
<li>You confirm that what you enter is accurate to the best of your knowledge, and that any document you upload is yours or you have the right to share it.</li>
<li>You allow us to use your rate and loan details, without your name or email, in the averages and figures we publish.</li>
<li>Our <a href="/privacy">Privacy Policy</a> explains how we handle what you share, including that we may contact you about ways to lower your rate.</li>
</ul>
<h2>Using the site fairly</h2>
<p>Please don't misuse the site: don't try to break or overload it, submit false information or someone else's documents, or copy large parts of it for commercial use without asking. You're welcome to quote and link to our figures with credit to loanrates.fyi.</p>
<h2>Links to other sites</h2>
<p>We link to lenders, government agencies and other sources. We don't control those sites and aren't responsible for their content, rates or practices.</p>
<h2>Ownership</h2>
<p>The site's design, text, graphics and compilations are owned by the people behind loanrates.fyi or used with permission. Public data we use stays under its source's terms.</p>
<h2>Disclaimer and limit of liability</h2>
<p>The site is provided "as is" and "as available", without warranties of any kind, to the fullest extent the law allows. To the fullest extent the law allows, we are not liable for any loss or damage that comes from using the site or relying on its information, including any decision to take, keep or refinance a loan.</p>
<h2>Changes</h2>
<p>We may update these terms. The version posted here, with its effective date, is the one that applies.</p>
<h2>Contact</h2>
<p>For questions about these terms, ${mail}.</p>`);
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


// Infographics (/infographics and /infographics/<slug>): long-form state rankings made for sharing, with an embed code
// that credits loanrates.fyi. Images live in source/infographics/ (made by gen-flagship.cjs in the project files).
const IG = [
  { slug: 'income-needed-to-buy-a-home', file: 'income-needed-to-buy-a-home.png', w: 1080, h: 1350,
    name: 'The pay you need to buy a home, state by state',
    desc: 'A map of the yearly pay needed to buy a typical home in every state. Free to share.',
    dek: 'How much does a household need to earn to buy a typical home? This map shows it for every state.',
    find: ['West Virginia is lowest, at about $44,100 a year.',
      'Hawaii is highest, at about $200,900. California is next.',
      'A household earning $100,000 can carry a typical home in 28 states.',
      'Home insurance comes on top.'],
    method: 'Typical home values come from Zillow (October 2026). Property tax rates come from the US Census Bureau (2024). The loan is 80% of the price over 30 years at 7.15%, Freddie Mac’s average for December 17, 2026. The payment with property tax is 28% of pay before tax.',
    rel: [['Find your state and ways to need less', '/blog/income-needed-to-buy-a-home-by-state'], ['Monthly payment calculator', '/calculators/monthly-payment'], ['Mortgage rates by state', '/mortgage-rates']] },
  { slug: 'cash-needed-to-buy-a-home', file: 'cash-needed-to-buy-a-home.png', w: 1080, h: 1350,
    name: 'The cash you need to buy a home, state by state',
    desc: 'Down payment plus closing costs for a typical home in every state. Free to share.',
    dek: 'Before the monthly payment comes the hard part: the cash. This map adds a 5% down payment and closing costs for a typical home.',
    find: ['West Virginia needs the least, about $13,100.',
      'Hawaii needs the most, about $51,500.',
      'In 16 states, $20,000 is enough.',
      'VA and USDA loans can start with no down payment.'],
    method: 'Typical home values come from Zillow (October 2026). Closing costs are the middle amount paid on regular 30-year loans in each state in 2025, from public home loan records (FFIEC). Moving costs and tax or insurance paid in advance are extra.',
    rel: [['See how long it takes to save in your state', '/blog/cash-needed-to-buy-a-home-by-state'], ['Mortgage rates by state', '/mortgage-rates'], ['Check my mortgage rate', '/check/mortgage']] },
  { slug: 'mortgage-payment-cheat-sheet', file: 'mortgage-payment-cheat-sheet.png', w: 1080, h: 1350,
    name: 'Home loan payments at every rate from 3% to 8%',
    desc: 'A cheat sheet of monthly payments on loans of $100,000 to $400,000. Free to share.',
    dek: 'Find your rate, then your loan. That is your monthly payment on a 30-year loan with a fixed rate.',
    find: ['At 7%, every $100,000 you borrow costs about $665 a month.',
      'Going from 6% to 7% adds about $197 a month on $300,000.',
      'The average rate was 7.15% on December 17, 2026.',
      'Property tax and insurance are extra.'],
    method: 'Standard loan math: a fixed rate and 360 equal payments, rounded to the nearest dollar. The average rate is from Freddie Mac.',
    rel: [['See how much you can borrow for your budget', '/blog/mortgage-payment-at-every-rate'], ['Monthly payment calculator', '/calculators/monthly-payment'], ['Check my mortgage rate', '/check/mortgage']] },
  { slug: 'extra-mortgage-payments', file: 'extra-mortgage-payments.png', w: 1080, h: 1350,
    name: 'What paying a little extra does to your home loan',
    desc: 'Interest saved by paying $50 to $500 extra a month on a $300,000 home loan. Free to share.',
    dek: 'A small extra payment each month can save you years. Here is what it does on a $300,000 loan.',
    find: ['$50 extra a month saves about $40,000.',
      '$100 extra saves about $72,000 and ends the loan 4 years and 2 months early.',
      '$200 extra saves about $121,000.',
      'Tell the loan company the extra is for principal, the amount you owe.'],
    method: 'A 30-year loan at 7.15%, Freddie Mac’s average for December 17, 2026. The extra is paid every month from the first payment.',
    rel: [['When to do it, and when not to', '/blog/extra-mortgage-payments'], ['Refinance calculator', '/calculators/refinance'], ['Monthly payment calculator', '/calculators/monthly-payment']] },
  { slug: 'new-or-used-car-loan', file: 'new-or-used-car-loan.png', w: 1080, h: 1350,
    name: 'New and used car loan rates by credit score',
    desc: 'Average new and used car loan rates for five credit groups. Free to share.',
    dek: 'Lenders charge more for used cars, whatever your score. So a small discount may not save you anything.',
    find: ['With good credit, the average is 6.2% for new and 8.85% for used.',
      'With very poor credit it is 16.31% and 21.54%.',
      'With good credit, a used car must be about $1,800 cheaper to beat the payment on a $30,000 new one.',
      'Cars that are two or three years old usually pass that test.'],
    method: 'Experian’s average rates for July to September 2026. We worked out the price gap for a five-year loan with nothing down, before tax and fees.',
    rel: [['See it for every credit score', '/blog/new-or-used-car-loan'], ['Car loan rates by state', '/auto-loans'], ['Check my car loan rate', '/check/auto-loan']] },
  { slug: 'keep-your-low-rate-mortgage', file: 'keep-your-low-rate-mortgage.png', w: 1080, h: 1350,
    name: 'Need $50,000? Keep your 3% home loan',
    desc: 'A second loan compared with one new, bigger home loan. Free to share.',
    dek: 'You have a 3% home loan and need $50,000. Here are the two main ways to borrow it against your home.',
    find: ['Keeping the old loan and adding a second one costs about $1,748 a month in total.',
      'One new, bigger loan costs about $2,139 a month.',
      'Interest from now on is about $150,000 against $453,000.',
      'With either one, you can lose your home if you stop paying.'],
    method: 'A $300,000 loan at 3% taken five years ago, with $266,700 left. The second loan is $50,000 at 8.19% over 15 years (Mortgage Research Center via Fortune, December 11, 2026). The new loan is at 7.15% over 30 years (Freddie Mac, December 17, 2026). Fees are not included.',
    rel: [['See the full example and when a new loan makes sense', '/blog/borrow-against-home-with-a-low-rate-mortgage'], ['Home equity guide', '/blog/borrowing-against-your-home'], ['Check my home equity rate', '/check/heloc']] },
  { slug: 'late-credit-card-payments-by-state', file: 'late-credit-card-payments-by-state.png', w: 1080, h: 1350,
    name: 'Where people are falling behind on credit cards',
    desc: 'A map of how much credit card debt is at least 90 days late in every state. Free to share.',
    dek: 'Out of every $100 owed on cards, this is how much is at least 90 days late.',
    find: ['Across the US it is about $12.',
      'Nevada is highest, at about $16.',
      'Wisconsin is lowest, at about $8.',
      'If you can’t pay, call your bank before the due date and ask for its hardship program.'],
    method: 'New York Fed and Equifax, end of 2025, the newest by state. It shows the share of card debt that is late, not the share of people. Some of it is older debt that still shows on credit reports.',
    rel: [['Find your state and what to do if you are late', '/blog/where-people-fall-behind-on-credit-cards'], ['When you can’t make your payments', '/blog/cant-make-your-payments'], ['Check my card rate', '/check/credit-card']] },
  { slug: 'student-loan-payments', file: 'student-loan-payments.png', w: 1080, h: 1350,
    name: 'What student loans cost a month',
    desc: 'Monthly payments on the two federal student loan plans for new loans. Free to share.',
    dek: 'New federal student loans have two plans. One goes by what you owe. The other goes by what you earn.',
    find: ['On the fixed plan, $30,000 costs about $262 a month for 15 years.',
      'On the income plan, someone who earns $40,000 pays $100 a month.',
      'Take off $50 a month for each child on the income plan.',
      'You can pay extra at any time without a fee.'],
    method: 'For federal loans made since July 1, 2026. The fixed plan uses 6.52%, the rate for college loans from July 2026 to June 2027 (Federal Student Aid). Plan rules are from the US Department of Education.',
    rel: [['See which plan costs you less', '/blog/student-loan-payments'], ['Student loan guide', '/blog/student-loans'], ['Check my student loan rate', '/check/student-loan']] },
  { slug: 'is-a-balance-transfer-worth-it', file: 'is-a-balance-transfer-worth-it.png', w: 1080, h: 1350,
    name: 'Is a 0% balance transfer worth it?',
    desc: 'What it costs to keep $5,000 on a card or move it to a 0% card. Free to share.',
    dek: 'You owe $5,000 on a card and pay $250 a month. Should you move it to a 0% card? Here is the math.',
    find: ['Staying on the card costs about $1,315 in interest.',
      'Moving it costs a one-time fee of $250.',
      'You save about $1,065 and finish five months sooner.',
      'Add the fee to what you owe and divide by the 0% months. That is what to pay each month.'],
    method: 'The card rate is 22.36%, the Federal Reserve’s average for July to September 2026. The new card has a 5% fee and 0% for 21 months, which are common terms on NerdWallet’s December 2026 list. Nothing new is bought and nothing is paid late.',
    rel: [['When it isn’t worth it, and the rules that catch people', '/blog/is-a-balance-transfer-worth-it'], ['How long to pay off a card', '/blog/how-long-to-pay-off-a-credit-card'], ['Check my card rate', '/check/credit-card']] },
  { slug: 'which-home-loan-do-people-use', file: 'which-home-loan-do-people-use.png', w: 1080, h: 1350,
    name: 'Which home loan do buyers use?',
    desc: 'How many buyers used regular, FHA, VA and USDA loans in 2025, with a map. Free to share.',
    dek: 'There are four main kinds of home loan. Here is what buyers picked in 2025.',
    find: ['72 of every 100 buyers used a regular loan.',
      '18 used an FHA loan and 9 used a VA loan.',
      'FHA loans are most common in Texas, at 27 in 100.',
      'They are least common in Washington, DC and Hawaii.'],
    method: 'Public home loan records for 2025 (FFIEC), 3.6 million loans to buy a home. Second homes and rentals are included.',
    rel: [['What each one costs and how to pick', '/blog/which-home-loan-do-people-use'], ['Mortgage guide', '/blog/mortgages-complete-guide'], ['Check my mortgage rate', '/check/mortgage']] },
  { slug: 'property-tax-by-state', file: 'property-tax-by-state.png', w: 1080, h: 1350,
    name: 'Property tax on a typical home, state by state',
    desc: 'A map of the yearly property tax on a typical home in every state. Free to share.',
    dek: 'Property tax is the bill many first-time buyers forget. This map shows what it costs each year on a typical home in every state.',
    find: ['New Jersey has the biggest bill, about $10,600 a year or $885 a month.',
      'West Virginia and Alabama have the smallest, about $950 a year each.',
      'Illinois has the highest tax rate. Hawaii has the lowest.',
      'The seller’s bill may be much lower than yours will be, so ask what it will be after the sale.'],
    method: 'Typical home values come from Zillow (October 2026). Property tax rates come from the US Census Bureau (2024). We multiplied the two, so this is a close guess for a typical home, not a bill.',
    rel: [['Find your state and ways to pay less', '/blog/property-tax-by-state'], ['Monthly payment calculator', '/calculators/monthly-payment'], ['Mortgage rates by state', '/mortgage-rates']] },
  { slug: 'credit-score-mortgage-cost', file: 'credit-score-mortgage-cost.png', w: 1080, h: 1350,
    name: 'What your credit score costs on a home loan',
    desc: 'The monthly payment on the same $350,000 home loan at nine credit scores. Free to share.',
    dek: 'Same house, same loan, same day. The only thing that changes is the credit score.',
    find: ['A 620 score pays about $211 a month more than a 780 score.',
      'That is about $2,500 a year.',
      'Above 760 there is little left to gain.',
      'Paying down card balances is often the fastest way to move up a step.'],
    method: 'Average rates for a regular 30-year loan in November 2026, from Curinos and published by Experian. We worked out the payments. Tax and insurance are not included.',
    rel: [['See every score and how to move up', '/blog/what-your-credit-score-costs-on-a-mortgage'], ['Credit scores explained', '/blog/credit-scores-for-borrowers'], ['Check my mortgage rate', '/check/mortgage']] },
  { slug: 'cost-to-borrow-10000', file: 'cost-to-borrow-10000.png', w: 1080, h: 1350,
    name: 'What it costs to borrow $10,000',
    desc: 'Five common ways to borrow $10,000 and the interest each one costs over three years. Free to share.',
    dek: 'You need $10,000. Here is what five common ways to borrow it cost if you pay it back over three years, and what you could lose.',
    find: ['A credit card costs about $3,816 in interest.',
      'An average personal loan costs about $2,028.',
      'A home equity line costs about $1,195, but you can lose your home if you can’t pay.',
      'Compare the APR, because it includes the fees.'],
    method: 'Rates from late 2026: the Federal Reserve (credit cards), Bankrate (personal loans and home equity lines), Navy Federal’s lowest personal loan rate and Charles Schwab’s rate for loans of $100,000 to $249,999. All paid back in 36 equal payments, without fees.',
    rel: [['Which one fits you, and what to avoid', '/blog/cheapest-way-to-borrow-10000'], ['Personal loan guide', '/blog/personal-loans'], ['Check my personal loan rate', '/check/personal-loan']] },
  { slug: 'car-loans-then-and-now', file: 'car-loans-then-and-now.png', w: 1080, h: 1350,
    name: 'The average new car loan, 2008 and today',
    desc: 'How the average new car loan changed from 2008 to 2026: amount, payment, months and interest. Free to share.',
    dek: 'New car loans are bigger and longer than they were in 2008. Here are the two side by side.',
    find: ['The average loan went from about $24,800 to $42,700.',
      'The monthly payment went from about $458 to $763.',
      'People take about five months longer to pay it off.',
      'Prices in general rose by about half over the same years. Car loans grew by 73%.'],
    method: 'Federal Reserve figures for new car loans made by car finance companies, July to September of 2008 and 2026. We worked out the payment and interest from the average amount, rate and length.',
    rel: [['What long loans cost and how to avoid the trap', '/blog/car-loans-bigger-and-longer'], ['Car loan rates by state', '/auto-loans'], ['Check my car loan rate', '/check/auto-loan']] },
  { slug: 'home-price-change-by-state-2026', file: 'home-price-change-by-state-2026.png', w: 1080, h: 1350,
    name: 'Where home prices rose and fell in 2026',
    desc: 'A map of how much a typical home gained or lost in every state in a year. Free to share.',
    dek: 'Are home prices going up or down? Both. This map shows the change in every state from October 2025 to October 2026.',
    find: ['New York rose most, up 5.4%, or about $26,700 on a typical home.',
      'Illinois (5.2%) and Connecticut (5.0%) came next.',
      'Prices fell in 11 states and Washington, DC. No drop was bigger than 2%.',
      'Nevada and Colorado fell most, each about 1.5%.'],
    method: 'Zillow’s value for a typical home in each state, October 2026 compared with October 2025. It covers all homes, not only the ones that sold.',
    rel: [['Find your state and what to do about it', '/blog/home-prices-by-state-2026'], ['Check my mortgage rate', '/check/mortgage'], ['Mortgage rates by state', '/mortgage-rates']] },
  { slug: '15-year-vs-30-year-mortgage', file: '15-year-vs-30-year-mortgage.png', w: 1080, h: 1350,
    name: '15-year or 30-year home loan: the full cost',
    desc: 'Everything you pay back on a $300,000 home loan over 15 and 30 years. Free to share.',
    dek: 'The 30-year loan has the smaller payment. The 15-year loan costs far less in the end. Here are both on one page.',
    find: ['Over 30 years you pay about $429,000 in interest, more than you borrowed.',
      'Over 15 years it is about $172,000.',
      'The 15-year payment is about $595 a month higher.',
      'Paying $100 extra a month on the 30-year loan saves about $72,000.'],
    method: 'Freddie Mac’s average rates for December 17, 2026: 7.15% for 30 years and 6.55% for 15. Tax, insurance and closing costs are not included.',
    rel: [['Which one is right for you', '/blog/15-year-vs-30-year-mortgage'], ['Monthly payment calculator', '/calculators/monthly-payment'], ['Check my mortgage rate', '/check/mortgage']] },
  { slug: 'if-us-debt-were-100-dollars', file: 'if-us-debt-were-100-dollars.png', w: 1080, h: 1350,
    name: 'If all of America’s debt were $100',
    desc: 'US household debt made simple, as 100 one-dollar squares. Free to share.',
    dek: 'Americans owe $19.1 trillion. That is hard to picture, so we shrank it to $100.',
    find: ['$70 is for homes.',
      '$9 is for cars and $9 is for student loans.',
      '$7 is on credit cards, the most expensive slice.',
      '$1,000 of card debt costs about $224 a year in interest. On a new home loan it is about $72.'],
    method: 'New York Fed household debt report for July to September 2026. Slices are rounded to whole dollars. Interest uses average rates from the Federal Reserve and Freddie Mac.',
    rel: [['See your state and work out your own $100', '/blog/where-american-debt-goes'], ['Guide to combining debts', '/blog/debt-consolidation'], ['Check my rate', '/check']] },
  { slug: 'what-2000-a-month-buys', file: 'what-2000-a-month-buys.png', w: 1080, h: 1350,
    name: 'Where does $2,000 a month buy a home?',
    desc: 'A map of what a typical home costs each month in every state, with property tax. Free to share.',
    dek: 'This map shows the monthly cost of a typical home in every state. Green means $2,000 or less.',
    find: ['$2,000 a month covers a typical home in 23 states.',
      'West Virginia is lowest, at about $1,029 a month.',
      'Hawaii is highest, at about $4,688.',
      'Home insurance and repairs come on top.'],
    method: 'Typical home values come from Zillow (October 2026). Property tax rates come from the US Census Bureau (2024). The loan is 80% of the price over 30 years at 7.15%, Freddie Mac’s average for December 17, 2026.',
    rel: [['See what it buys in your state', '/blog/what-2000-a-month-buys-by-state'], ['Monthly payment calculator', '/calculators/monthly-payment'], ['Mortgage rates by state', '/mortgage-rates']] },
  { slug: 'how-long-to-pay-off-a-credit-card', file: 'how-long-to-pay-off-a-credit-card.png', w: 1080, h: 1350,
    name: 'How long it takes to pay off $5,000 on a card',
    desc: 'How long $5,000 of card debt lasts at five different monthly payments. Free to share.',
    dek: 'A small change in what you pay each month makes a very big difference. Here is $5,000 of card debt, paid five ways.',
    find: ['Pay only the minimum and it takes about 16 years, with $7,811 in interest.',
      'Pay $150 a month and it is gone in 4 years and 5 months.',
      'Pay $200 a month and it takes 2 years and 10 months.',
      'Pick a fixed amount and don’t let it shrink.'],
    method: 'The rate is 22.36%, the Federal Reserve’s average for cards charged interest in September 2026. Nothing new is bought. The minimum is 1% of the balance plus interest, and at least $35. Your card may use a different rule.',
    rel: [['Five ways to be done sooner', '/blog/how-long-to-pay-off-a-credit-card'], ['Credit card guide', '/blog/credit-cards'], ['Check my card rate', '/check/credit-card']] },
  { slug: 'cheapest-places-to-buy-a-home', file: 'cheapest-places-to-buy-a-home.png', w: 1080, h: 1350,
    name: 'The cheapest places to buy a home',
    desc: 'Twelve larger US counties where a typical home cost the least in 2025. Free to share.',
    dek: 'Not everywhere is out of reach. These are the larger counties, each with a city nearby, where a typical home cost the least in 2025.',
    find: ['Peoria, Illinois is cheapest, at about $195,000.',
      'Lansing in Michigan and Youngstown in Ohio come next, at about $215,000.',
      'In 90 counties of all sizes, a typical home cost under $200,000.',
      'Check the house, the jobs and the property tax before you fall for the price.'],
    method: 'Public home loan records for 2025 (FFIEC): 30-year loans with a fixed rate, for homes people live in, without FHA or VA loans. Larger means at least 1,000 of these loans. Home values are rounded in the records, so equal prices are ties.',
    rel: [['See the 20 cheapest counties and a checklist', '/blog/cheapest-places-to-buy-a-home'], ['Mortgage rates by county', '/mortgage-rates'], ['Monthly payment calculator', '/calculators/monthly-payment']] },
  { slug: 'mortgage-lenders-compared', file: 'mortgage-lenders-compared.png', w: 1080, h: 1350,
    name: 'Which big mortgage lenders were cheaper in 2025?',
    desc: 'What home buyers paid each month at 14 big lenders, compared with a typical buyer in the same state. Free to share.',
    dek: 'We took the 14 biggest home lenders and worked out how much less or more their customers paid each month than a typical buyer in the same state.',
    find: ['Bank of America and Wells Fargo customers paid about $128 a month less than typical on a $345,000 loan.',
      'Rocket Mortgage and United Wholesale customers paid about $17 a month more. That is close to typical.',
      'The two home builders’ lenders were cheapest by far, but you can only use them if you buy one of their homes.',
      'Your own rate depends on your credit and down payment, so get at least three offers.'],
    method: 'Public home loan records for 2025 (FFIEC): 30-year loans with a fixed rate, for homes people live in, without FHA or VA loans. We compared each lender’s typical rate with the typical rate in the same state, then turned the gap into a monthly payment on a $345,000 loan starting from a 6.5% rate.',
    rel: [['Read the full story', '/blog/which-mortgage-lenders-had-the-lowest-rates-2025'], ['Look up a lender', '/mortgage-lenders'], ['Check my mortgage rate', '/check/mortgage']] },
  { slug: 'years-of-pay-to-buy-a-home', file: 'years-of-pay-to-buy-a-home.png', w: 1080, h: 1350,
    name: 'How many years of pay does a home cost?',
    desc: 'The states where a home costs the most and the fewest years of pay, based on what 2025 buyers paid and earned. Free to share.',
    dek: 'We divided the price of a typical home by what the typical buyer earns in a year. The answer shows how hard it is to buy where you live.',
    find: ['Hawaii is the hardest state: a home cost 4.7 years of pay in 2025.',
      'Utah (4.3), Idaho (4.2) and California (4.1) come next.',
      'Louisiana (2.8), Oklahoma (2.9) and Iowa (2.9) are the easiest.',
      'A quick test: three times your yearly pay is usually comfortable. Four times is a stretch.'],
    method: 'Public home loan records for 2025 (FFIEC): 30-year loans with a fixed rate, for homes people live in, without FHA or VA loans. We divided the typical home value by the typical buyer income, before tax. Cash buyers and renters are not included.',
    rel: [['See every state and the hardest counties', '/blog/how-many-years-of-pay-does-a-home-cost'], ['Monthly payment calculator', '/calculators/monthly-payment'], ['Mortgage rates by state', '/mortgage-rates']] },
  { slug: 'fha-or-regular-mortgage-who-gets-turned-down', file: 'fha-or-regular-mortgage-who-gets-turned-down.png', w: 1080, h: 1350,
    name: 'Do FHA loans approve everyone? No.',
    desc: 'Out of every 100 people who applied for each kind of home loan in 2025, how many were told no. Free to share.',
    dek: 'People often say an FHA loan is a sure thing. We counted how many applicants were told no in 2025, for four kinds of home loan.',
    find: ['22 in 100 people who applied for an FHA loan and got an answer were told no.',
      'For a regular mortgage it was 23 in 100, almost the same.',
      'VA loans (16 in 100) and USDA loans (13 in 100) were turned down less often.',
      'If you are told no, you have a right to know why, and another lender may still say yes.'],
    method: 'Public home loan records for 2025 (FFIEC). We counted applications that got a yes or a no, for loans to buy, refinance or fix up a home. People who dropped out before getting an answer are not counted.',
    rel: [['See your state and what to do after a no', '/blog/fha-vs-regular-mortgage-who-gets-turned-down'], ['How to get a loan', '/blog/how-to-get-a-loan'], ['Check my mortgage rate', '/check/mortgage']] },
  { slug: 'real-cost-of-a-30000-car', file: 'real-cost-of-a-30000-car.png', w: 1080, h: 1350,
    name: 'The tax on a $30,000 car, state by state',
    desc: 'A map of the state tax you pay on a $30,000 new car, and how much your credit score adds in loan interest. Free to share.',
    dek: 'The sticker price is only the start. This map shows the state tax on a $30,000 new car, and how much more a loan costs if your credit is poor.',
    find: ['California charges the most: $2,175 in state tax.',
      'Alaska, Montana and New Hampshire charge nothing. Oregon charges $150.',
      'Credit matters more. Over five years, someone with excellent credit pays about $3,667 in interest. Someone with very poor credit pays about $14,949.',
      'Many cities and counties add their own tax on top.'],
    method: 'State taxes come from the Florida Department of Revenue list for 2026 and from state websites, checked in December 2026. Loan rates are averages from Experian for July to September 2026. The interest example is a new car in Texas with the tax added to a five-year loan and nothing down. Washington, DC taxes cars by weight, so it has no single figure.',
    rel: [['See the full cost in your state', '/blog/what-a-30000-car-really-costs-by-state'], ['Car loan rates by state', '/auto-loans'], ['Check my car loan rate', '/check/auto-loan']] },
  { slug: 'card-car-and-personal-loan-rates-since-1994', file: 'card-car-and-personal-loan-rates-since-1994.png', w: 1080, h: 1350,
    name: 'Credit card, car and personal loan rates since 1994',
    desc: 'One simple chart of what US banks have charged on credit cards, car loans and personal loans for 30 years. Free to share.',
    dek: 'Credit cards are close to their most expensive in 30 years. Personal loans have hardly changed. Here are all three on one chart.',
    find: ['The average card charged 22.4% in late 2026, for people who carry a balance.',
      'The highest was 23.4% in 2024. The lowest was 12.0% in 2003.',
      'Paying off $5,000 at $150 a month costs $2,886 in interest today. At 2021 rates it was $1,725.',
      'A personal loan averages 11.9%, about half the price of card debt.'],
    method: 'Federal Reserve averages up to September 2026: credit card accounts that were charged interest, two-year personal loans from banks (from 1998) and five-year new car loans from banks (from 2006).',
    rel: [['What it costs you, and how to pay less', '/blog/credit-card-rates-near-30-year-high'], ['Today’s rates', '/rates'], ['Check my card rate', '/check/credit-card']] },
  { slug: 'debt-besides-the-mortgage-by-state', file: 'debt-besides-the-mortgage-by-state.png', w: 1080, h: 1350,
    name: 'What people owe besides the mortgage',
    desc: 'A map of what the average person owes on cars, student loans and credit cards in every state. Free to share.',
    dek: 'Forget the house for a moment. This map adds up car loans, student loans and credit cards for the average person in every state.',
    find: ['The average American owes $15,470: $5,660 on cars, $5,460 on student loans and $4,350 on cards.',
      'Washington, DC is highest at $21,500. Georgia is the highest state at $18,220.',
      'Wisconsin is lowest at $12,560.',
      'Cards are the smallest of the three but cost the most in interest, so they are usually the best debt to pay off first.'],
    method: 'New York Fed Consumer Credit Panel / Equifax, end of 2025. The averages cover everyone with a credit record, including people who owe nothing. Store loans, home equity loans and other small debts are left out.',
    rel: [['See your state and who is falling behind', '/blog/what-people-owe-besides-the-mortgage-by-state'], ['Guide to combining debts', '/blog/debt-consolidation'], ['Check my rate', '/check']] },
  { slug: 'home-buyer-income-bite-by-state', file: 'home-buyer-income-bite-by-state.png', w: 1200, h: 4765,
    name: 'Where a new mortgage takes the biggest bite of your income',
    desc: 'Every state ranked by how much of a typical 2025 home buyer’s income goes to the mortgage payment, from 1.68 million real 30-year fixed loans (CFPB HMDA data).',
    dek: 'For each state, what a typical 2025 home buyer borrowed, the rate they actually closed at, and what they earned. Built from 1,683,709 real 30-year fixed home loans, not advertised rates.',
    find: ['Utah buyers hand the most of their income to the mortgage: 26.0%, or $2,813 a month in principal and interest.',
      'Hawaii (25.2%), Washington, Idaho and Oregon (24.1% each) follow.',
      'The typical US buyer pays $2,181 a month on a $345,000 loan at 6.5%, about 20.3% of income.',
      'Iowa and Oklahoma (17.9%), Texas (18.0%), Louisiana (18.1%) and Arkansas (18.3%) take the smallest bite.',
      'Taxes, insurance and PMI come on top, so the full housing bill is bigger.'],
    method: 'For each state we take the median loan amount, the median interest rate and the median buyer income on 2025 home-purchase loans, then compute the 30-year fixed principal and interest payment as a share of gross income. Loans: home-purchase, 30-year fixed, conventional, first-lien, owner-occupied, site-built, single-unit (CFPB HMDA 2025 public data, snapshot retrieved Dec 10, 2026). The US figure uses the national median loan and rate against the loan-weighted middle of the state income medians.',
    rel: [['Mortgage rates by state and county', '/mortgage-rates'], ['Mortgage lenders compared', '/mortgage-lenders'], ['Check my mortgage rate', '/check/mortgage']] },
  { slug: 'household-debt-by-state', file: 'household-debt-by-state.png', w: 1200, h: 4913,
    name: 'What the average person owes, state by state',
    desc: 'Debt per person in every state, split into mortgages, car loans, student loans and credit cards (New York Fed Consumer Credit Panel / Equifax).',
    dek: 'Debt per person with a credit file in every state and DC, split into mortgages, car loans, student loans and credit cards.',
    find: ['People in the District of Columbia owe the most: $102,400 each, $78,140 of it mortgage.',
      'Colorado ($92,690), California ($87,850), Washington ($85,880) and Hawaii ($83,480) follow.',
      'West Virginia owes the least at $37,850 per person, ahead of Mississippi ($41,450) and Arkansas ($43,090).',
      'Car debt peaks in Texas at $8,000 per person; credit cards peak in DC at $5,500, and student loans in DC at $12,650.'],
    method: 'Average balances per person with a credit report, from the New York Fed Consumer Credit Panel / Equifax state-level household debt statistics for Q4 2025 (published February 2026). Averages include people who owe nothing on a given type of loan. “Other” is the remainder of the total (consumer finance and retail loans, HELOCs).',
    rel: [['What borrowing costs in America', '/report'], ['Borrowing cost calculator', '/report/calculator'], ['Check my rate', '/check']] },
];
const IG_CSS = `.ig-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px;margin:8px 0 28px}.ig-card{display:block;background:#fff;border:1px solid #E6EAF0;border-radius:18px;overflow:hidden;text-decoration:none;color:#26334B}.ig-card:hover{border-color:#D7C397}
.ig-card .th{height:300px;overflow:hidden;border-bottom:1px solid #E6EAF0}.ig-card .th img{width:100%;height:auto;display:block}.ig-card b{display:block;padding:16px 18px 4px;font-size:18px;line-height:1.3}.ig-card span{display:block;padding:0 18px 18px;font-size:14px;color:#5C6879;line-height:1.5}
.ig-img{display:block;width:100%;height:auto;border:1px solid #E6EAF0;border-radius:14px;margin:8px 0 24px;background:#fff}
.ig-embed{width:100%;min-height:120px;font:13px/1.5 ui-monospace,Menlo,monospace;color:#3D4A61;border:1px solid #DCE4EF;border-radius:12px;padding:12px;background:#fff}
@media (max-width:560px){.ig-grid{grid-template-columns:1fr}}`;
const igImg = (g) => `/infographics/img/${g.file}`;
const igEmbed = (g) => `<a href="${SITE}/infographics/${g.slug}"><img src="${SITE}${igImg(g)}" alt="${esc(g.name)}" width="${g.w}" style="max-width:100%;height:auto"></a>\n<p>Infographic by <a href="${SITE}/infographics/${g.slug}">loanrates.fyi</a></p>`;
function infographicPage(g, today) {
  const url = '/infographics/' + g.slug, title = g.name + ' | loanrates.fyi';
  return { url, title, desc: g.desc, mod: today, css: IG_CSS,
    ld: [{ '@type': 'WebPage', '@id': SITE + url, url: SITE + url, name: title, description: g.desc, inLanguage: 'en-US', dateModified: today, publisher: ORG, isPartOf: { '@id': SITE + '/#site' }, primaryImageOfPage: { '@id': SITE + igImg(g) } },
      { '@type': 'ImageObject', '@id': SITE + igImg(g), contentUrl: SITE + igImg(g), url: SITE + igImg(g), name: g.name, description: g.desc, width: g.w, height: g.h, creditText: 'loanrates.fyi', copyrightNotice: 'loanrates.fyi', creator: ORG, acquireLicensePage: SITE + url },
      crumbs([['Home', '/'], ['Infographics', '/infographics'], [g.name, url]])],
    main: `<nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a><span>/</span><a href="/infographics">Infographics</a><span>/</span><span>${esc(g.name)}</span></nav>
<h1>${esc(g.name)}</h1>
<p class="dek">${esc(g.dek)}</p>
<h2>Key findings</h2>
<ul>${g.find.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>
<img class="ig-img" src="${igImg(g)}" alt="${esc(g.name)}: ${esc(g.desc)}" width="${g.w}" height="${g.h}">
<h2>Share or embed this infographic</h2>
<p>You're welcome to use this infographic on your site, in a newsletter or in a story. Please keep it unchanged and credit loanrates.fyi with a link to this page. Copy the code below to embed it.</p>
<textarea class="ig-embed" readonly onclick="this.select()" aria-label="Embed code">${esc(igEmbed(g))}</textarea>
<p class="muted"><a href="${igImg(g)}" download>Download the full-size image (PNG, ${g.w}×${g.h})</a></p>
<h2>Data and method</h2>
<p>${esc(g.method)}</p>
<p>Read <a href="/methodology">how we get our numbers</a> for every source we use.</p>
<h2>Related</h2>
<div class="links">${g.rel.map(([t, u]) => `<a href="${u}">${esc(t)}</a>`).join('')}</div>
<p class="muted" style="margin-top:28px">Published ${new Date(today + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })}. For information only; check your own rate with a lender before you decide.</p>` };
}
function infographicIndex(today) {
  const url = '/infographics', title = 'Infographics: US borrowing data, state by state | loanrates.fyi';
  const desc = 'Free-to-share infographics on what Americans borrow and pay: mortgages, household debt and more, state by state, from public data.';
  return { url, title, desc, mod: today, css: IG_CSS,
    ld: [{ '@type': 'CollectionPage', '@id': SITE + url, url: SITE + url, name: title, description: desc, inLanguage: 'en-US', dateModified: today, publisher: ORG, isPartOf: { '@id': SITE + '/#site' } }, crumbs([['Home', '/'], ['Infographics', url]])],
    main: `<nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a><span>/</span><span>Infographics</span></nav>
<h1>Infographics</h1>
<p class="dek">What Americans borrow and pay, state by state, drawn from public data. Free to share and embed with a credit to loanrates.fyi.</p>
<div class="ig-grid">${IG.map((g) => `<a class="ig-card" href="/infographics/${g.slug}"><div class="th"><img src="${igImg(g)}" alt="" loading="lazy" width="${g.w}" height="${g.h}"></div><b>${esc(g.name)}</b><span>${esc(g.desc)}</span></a>`).join('')}</div>
<p>Every figure comes from a public source and carries its date. See <a href="/methodology">how we get our numbers</a>.</p>` };
}

export function buildStaticPages(out, head, body, lessons) {
  const today = new Date().toISOString().slice(0, 10);
  fs.writeFileSync(path.join(out, '404.html'), shell(notFound(), head, body));
  const posts = loadPosts().filter((p) => !p.draft);
  const pages = [about(today), methodology(today), author(posts, lessons, today), privacy(today), terms(today), infographicIndex(today), ...IG.map((g) => infographicPage(g, today))];
  fs.mkdirSync(path.join(out, 'infographics/img'), { recursive: true });
  for (const g of IG) fs.copyFileSync(path.join(root, 'source/infographics', g.file), path.join(out, 'infographics/img', g.file));
  // Extra share images (Pinterest pins, map cards) served from /infographics/img/ so pins can link a loanrates.fyi image.
  for (const f of fs.readdirSync(path.join(root, 'source/infographics'))) if (/^map-.*\.png$/.test(f)) fs.copyFileSync(path.join(root, 'source/infographics', f), path.join(out, 'infographics/img', f));
  fs.cpSync(path.join(root, 'source/infographics/pins'), path.join(out, 'infographics/img/pins'), { recursive: true });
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

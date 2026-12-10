// "What borrowing costs in America": a standalone report page at /report.
// Source: source/report/report.html (page) + source/report/data.json (every figure, with its source and date).
// Called from build.mjs after site/ is written. Run alone with: node tools/report.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export function buildReport(out, head = '', body = '') {
  const dir = path.join(root, 'source/report');
  const data = JSON.parse(fs.readFileSync(path.join(dir, 'data.json'), 'utf8'));
  const css = fs.readFileSync(path.join(dir, 'report.css'), 'utf8');
  const page = (src) => fs.readFileSync(path.join(dir, src), 'utf8')
    .replace('<!--GTM_HEAD-->', head)
    .replace('<!--GTM_BODY-->', body)
    .replace('/*STYLE*/', css)
    .replace('/*DATA*/', JSON.stringify(data).replace(/</g, '\\u003c'));
  // Structured data: the report is an Article built on a Dataset; the calculator is a free web app.
  const SITE = 'https://loanrates.fyi', ORG = { '@type': 'Organization', '@id': SITE + '/#org', name: 'loanrates.fyi', url: SITE + '/' };
  const crumbs = (c) => ({ '@type': 'BreadcrumbList', itemListElement: c.map(([n, u], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: SITE + u })) });
  const src = ['Zillow Home Value Index', 'Federal Reserve Bank of New York Consumer Credit Panel / Equifax', 'Experian State of the Automotive Finance Market', 'Freddie Mac Primary Mortgage Market Survey', 'Federal Reserve G.19 Consumer Credit', 'US Census Bureau American Community Survey'];
  const ld = (g) => `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': g }).replace(/</g, '\\u003c')}</script>\n</head>`;
  const reportLd = ld([
    { '@type': 'Article', headline: 'What borrowing costs in America, ' + data.edition, url: SITE + '/report', mainEntityOfPage: SITE + '/report', datePublished: data.published, dateModified: data.published, image: SITE + '/og/home.png', publisher: ORG, author: ORG, inLanguage: 'en-US', isBasedOn: { '@id': SITE + '/report#data' } },
    { '@type': 'Dataset', '@id': SITE + '/report#data', name: 'US borrowing costs by state, ' + data.edition, description: 'State-by-state costs of buying a home, buying a car, carrying card debt and borrowing against investments in the United States, compiled from public sources with each figure dated.', url: SITE + '/report', creator: ORG, datePublished: data.published, spatialCoverage: { '@type': 'Place', name: 'United States' }, isAccessibleForFree: true, isBasedOn: src.map((n) => ({ '@type': 'Dataset', name: n })) },
    crumbs([['Home', '/'], ['Borrowing cost report', '/report']]),
  ]);
  const calcLd = ld([
    { '@type': 'WebApplication', name: 'What will borrowing cost you? Calculator by state and credit score', url: SITE + '/report/calculator', applicationCategory: 'FinanceApplication', operatingSystem: 'Any', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, isBasedOn: { '@id': SITE + '/report#data' }, publisher: ORG },
    crumbs([['Home', '/'], ['Borrowing cost report', '/report'], ['Calculator', '/report/calculator']]),
  ]);
  fs.writeFileSync(path.join(out, 'report.html'), page('report.html').replace('</head>', () => reportLd));
  // Interactive version: pick a state, credit score and loan type.
  fs.mkdirSync(path.join(out, 'report'), { recursive: true });
  fs.writeFileSync(path.join(out, 'report/calculator.html'), page('calculator.html').replace('</head>', () => calcLd));
  const sm = path.join(out, 'sitemap.xml');
  if (fs.existsSync(sm)) {
    const x = fs.readFileSync(sm, 'utf8');
    const add = ['/report', '/report/calculator'].filter((u) => !x.includes(`fyi${u}<`))
      .map((u) => `  <url><loc>https://loanrates.fyi${u}</loc><lastmod>${data.published}</lastmod></url>\n`).join('');
    if (add) fs.writeFileSync(sm, x.replace('</urlset>', add + '</urlset>'));
  }
  console.log('report', path.join(out, 'report.html'));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  // Standalone: reuse the analytics tags already in the built homepage.
  const idx = fs.readFileSync(path.join(root, 'site/index.html'), 'utf8');
  const head = (idx.match(/<!-- Google Tag Manager -->[\s\S]*?gtag\('config'[^<]*<\/script>/) || [''])[0];
  const body = (idx.match(/<noscript><iframe src="https:\/\/www\.googletagmanager[\s\S]*?<\/noscript>/) || [''])[0];
  buildReport(path.join(root, 'site'), head, body);
}

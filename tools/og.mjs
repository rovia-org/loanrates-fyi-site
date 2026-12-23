// Renders the share (Open Graph) images, 1200x630 JPEGs, into source/og/.
//   source/og/<section>.jpg     one per kind of page (home, rates, guides, data pages, legal pages...)
//   source/og/p/<path>.jpg      pages that get their own image: guides, lessons, calculators, state mortgage pages
//   source/og/index.json        { name: alt text }, read by build.mjs, which points every page at its image
// Run after a build (it reads page titles from site/), then build again:
//   node tools/build.mjs && node tools/og.mjs && node tools/build.mjs
// The template is in og-card.mjs.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { renderCards } from './og-card.mjs';
import { STATES } from './programmatic.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'source/og'), site = path.join(root, 'site');
const num = (n) => n.toLocaleString('en-US');
const pct = (n) => (+n.toFixed(3)) + '%';
const slug = (s) => s.toLowerCase().replace(/&/g, ' and ').replace(/['’.]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const ogTitle = (f) => { const m = fs.readFileSync(f, 'utf8').match(/<meta property="og:title" content="([^"]*)"/); return m ? m[1].replace(/ \| loanrates\.fyi$/, '').replace(/&amp;/g, '&').replace(/&#39;|&#x27;/g, '’') : null; };
const htmlFiles = (dir) => fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.html')) : [];

const HX = JSON.parse(fs.readFileSync(path.join(root, 'source/programmatic/hmda-2025-export.json'), 'utf8'));
const HM = JSON.parse(fs.readFileSync(path.join(root, 'source/programmatic/hmda-2025-meta.json'), 'utf8'));
const REPORT = JSON.parse(fs.readFileSync(path.join(root, 'source/report/data.json'), 'utf8'));
const posts = htmlFiles(path.join(root, 'source/blog/posts')).map((f) => ({ slug: f.slice(0, -5), ...JSON.parse(fs.readFileSync(path.join(root, 'source/blog/posts', f), 'utf8').match(/<script type="application\/json">([\s\S]*?)<\/script>/)[1]) }));
const N = HM.national, Y = HM.year;

const BRAND = { head: 'Loan rates, *in the open*', foot: 'Built on public data and borrower inputs, by and for the community.' };
const list = [
  ['home', { head: 'Are you *overpaying* on your loan?', foot: 'See what US borrowers really pay for mortgages, cars, cards and more.' }],
  ['rates', { kicker: 'Loan rates', head: 'Is your rate a *good one*?', foot: 'Published US lender rates, each with its source and date.' }],
  ['check', { kicker: 'Check my rate', head: 'Are you *overpaying* on your loan?', foot: 'Free, and takes about a minute.' }],
  ['tools', { kicker: 'Calculators', head: 'Run the numbers on *any loan*', foot: 'Payments, refinance break-even and what a lower rate saves.' }],
  ['learn', { kicker: 'Borrowing 101', head: 'Learn how borrowing *really works*', foot: 'A free course in 22 short lessons, with videos and quizzes.' }],
  ['guides', { kicker: 'Guides', head: 'Borrowing, *explained in full*', foot: `${posts.length} in-depth guides to every kind of loan, with sources.` }],
  ['stories', { kicker: 'Borrower stories', head: 'How other borrowers *did it*', foot: 'What they chose, what it cost and what they learned.' }],
  ['mortgage', { kicker: 'Mortgage rates by state', head: 'What US home buyers *actually paid*', stat: [pct(N.rate[2]), `typical 30-year fixed rate across ${num(N.n)} home loans in ${Y}`] }],
  ['lenders', { kicker: 'Mortgage lenders', head: 'Compare lenders on *what buyers paid*', foot: `Typical rates and closing costs from real ${Y} home loans, state by state.` }],
  ['auto', { kicker: 'Car loan rates', head: 'Car loan rates by *state and credit score*', foot: 'What borrowers pay for new and used cars.' }],
  ['report', { kicker: 'Report · ' + REPORT.edition, head: 'What borrowing *costs in America*', foot: 'State by state: homes, cars, cards, students and investments.' }],
  ['report-calc', { kicker: 'Calculator', head: 'What will borrowing *cost you*?', foot: 'By state and credit score, from public data.' }],
  ['brand', BRAND],
];

// Guides: the part of the title before its colon or question mark is the headline.
for (const p of posts) {
  const m = p.title.match(/^([^:?]+\??):?\s*(.*)$/);
  const head = m && m[2] && m[1].length <= 46 ? m[1] : p.title;
  const rest = m && m[2] && m[1].length <= 46 ? m[2][0].toUpperCase() + m[2].slice(1) : '';
  list.push(['p/blog/' + p.slug, { kicker: p.kicker || 'Complete guide', head, foot: rest || (p.cat === 'data' ? p.dek : p.kicker ? 'With today\'s numbers, and every source linked.' : 'A complete guide, with sources.') }]);
}
for (const f of htmlFiles(path.join(site, 'learn'))) list.push(['p/learn/' + f.slice(0, -5), { kicker: 'Borrowing 101 · Lesson', head: ogTitle(path.join(site, 'learn', f)) }]);
for (const f of htmlFiles(path.join(site, 'calculators'))) list.push(['p/calculators/' + f.slice(0, -5), { kicker: 'Free calculator', head: ogTitle(path.join(site, 'calculators', f)), foot: 'Run your own numbers in seconds.' }]);
for (const [st, d] of Object.entries(HX.S)) {
  const name = STATES[st], s = d.s;
  if (!name || !s.rate || !fs.existsSync(path.join(site, 'mortgage-rates', slug(name) + '.html'))) continue;
  list.push(['p/mortgage-rates/' + slug(name), { kicker: 'Mortgage rates · ' + name, head: `What ${name} home buyers *actually paid*`, stat: [pct(s.rate[2]), `typical 30-year fixed rate across ${num(s.n)} home loans in ${Y}`] }]);
}

fs.rmSync(path.join(out, 'p'), { recursive: true, force: true });
for (const f of fs.readdirSync(out)) if (/\.(png|jpg)$/.test(f)) fs.rmSync(path.join(out, f));
await renderCards(list, out);
const plain = (s) => s.replace(/\*/g, '');
const index = Object.fromEntries(list.map(([k, s]) => [k, [s.kicker, plain(s.head), s.stat ? s.stat.join(' ') : s.foot].filter(Boolean).join('. ').replace(/\?\./g, '?')]));
fs.writeFileSync(path.join(out, 'index.json'), JSON.stringify(index, null, 1) + '\n');
console.log('og images:', list.length);

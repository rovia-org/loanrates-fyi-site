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
  const html = fs.readFileSync(path.join(dir, 'report.html'), 'utf8')
    .replace('<!--GTM_HEAD-->', head)
    .replace('<!--GTM_BODY-->', body)
    .replace('/*DATA*/', JSON.stringify(data).replace(/</g, '\\u003c'));
  fs.writeFileSync(path.join(out, 'report.html'), html);
  const sm = path.join(out, 'sitemap.xml');
  if (fs.existsSync(sm)) {
    const x = fs.readFileSync(sm, 'utf8');
    if (!x.includes('/report<')) fs.writeFileSync(sm, x.replace('</urlset>', `  <url><loc>https://loanrates.fyi/report</loc><lastmod>${data.published}</lastmod></url>\n</urlset>`));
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

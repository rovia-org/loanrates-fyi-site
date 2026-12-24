// Called at the end of build.mjs: sets each page's share image (see og.mjs for how the images are made).
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Section image for a page path, when the page has no image of its own.
function section(p) {
  const s = (pre) => p === pre || p.startsWith(pre + '/');
  if (p === '/') return 'home';
  if (s('/rates')) return 'rates';
  if (s('/check')) return 'check';
  if (s('/calculators')) return 'tools';
  if (s('/learn')) return 'learn';
  if (s('/blog')) return 'guides';
  if (s('/stories')) return 'stories';
  if (s('/mortgage-rates')) return 'mortgage';
  if (s('/mortgage-lenders')) return 'lenders';
  if (s('/auto-loans')) return 'auto';
  if (p === '/report/calculator') return 'report-calc';
  if (s('/report')) return 'report';
  return 'brand'; // about, privacy, terms, methodology, author pages
}
const attr = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

export function ogPages(out, SITE) {
  const dir = path.join(root, 'source/og'), idxF = path.join(dir, 'index.json');
  if (!fs.existsSync(idxF)) { console.log('og: no source/og/index.json, run tools/og.mjs'); return 0; }
  const index = JSON.parse(fs.readFileSync(idxF, 'utf8'));
  const ver = {}; // short content hash per image, so platforms fetch a changed image again
  const url = (k) => { ver[k] = ver[k] || crypto.createHash('md5').update(fs.readFileSync(path.join(dir, k + '.jpg'))).digest('hex').slice(0, 8); return `${SITE}/og/${k}.jpg?v=${ver[k]}`; };
  const byPage = {};
  let n = 0;
  const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const f = path.join(d, e.name);
    if (e.isDirectory()) { if (!['og', 'ds', 'js', 'css'].includes(e.name)) walk(f); continue; }
    if (!e.name.endsWith('.html')) continue;
    let html = fs.readFileSync(f, 'utf8');
    if (!/<meta property="og:title"/.test(html)) continue; // 404 and other pages without share tags
    const rel = path.relative(out, f).replace(/\\/g, '/').replace(/\.html$/, '');
    const p = rel === 'index' ? '/' : '/' + rel;
    const k = index['p' + p] !== undefined ? 'p' + p : section(p);
    const img = url(k), alt = index[k];
    html = html.replace(/<meta (property|name)="(og:image[^"]*|twitter:image[^"]*|twitter:card)" content="[^"]*">\n?/g, '');
    const tags = `<meta property="og:image" content="${img}">
<meta property="og:image:secure_url" content="${img}">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${attr(alt)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${img}">
<meta name="twitter:image:alt" content="${attr(alt)}">
`;
    html = html.replace(/<meta property="og:url"[^>]*>\n/, (m) => m + tags);
    if (!html.includes(tags)) html = html.replace('</head>', () => tags + '</head>');
    // Structured data (Article, WebPage...) names the same image.
    html = html.replace(/https:\/\/loanrates\.fyi\/og\/[a-z0-9/-]+\.(png|jpg)(\?v=[0-9a-f]+)?/g, img);
    fs.writeFileSync(f, html);
    byPage[SITE + (p === '/' ? '/' : p)] = img;
    n++;
  } };
  walk(out);
  fs.rmSync(path.join(out, 'og'), { recursive: true, force: true });
  fs.cpSync(dir, path.join(out, 'og'), { recursive: true, filter: (s) => !s.endsWith('index.json') });
  // Image sitemap entries.
  const sm = path.join(out, 'sitemap.xml');
  let x = fs.readFileSync(sm, 'utf8');
  if (!x.includes('xmlns:image')) x = x.replace('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">');
  x = x.replace(/<image:image>[\s\S]*?<\/image:image>/g, '');
  x = x.replace(/<loc>([^<]+)<\/loc>/g, (m, loc) => byPage[loc] ? `${m}<image:image><image:loc>${byPage[loc].replace(/&/g, '&amp;')}</image:loc></image:image>` : m);
  fs.writeFileSync(sm, x);
  return n;
}

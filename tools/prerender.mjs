// Writes each app page's rendered HTML into its <div id="root"> so crawlers and
// AI assistants that don't run JavaScript see the real page, and phones paint sooner.
// The browser still mounts the app over it (Preact reuses the existing DOM).
// Needs Playwright with Chromium (preinstalled in Claude's build containers). Without it the
// build still works, but app pages ship an empty root: the build prints a warning.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { createRequire } from 'node:module';

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.mjs': 'application/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.json': 'application/json' };

function loadPlaywright() {
  const require = createRequire(import.meta.url);
  for (const id of ['playwright', 'playwright-core']) { try { return require(id); } catch (e) {} }
  try { return createRequire('/usr/lib/node_modules/')('playwright'); } catch (e) {}
  try { return createRequire(path.join(process.execPath, '../../lib/node_modules/'))('playwright'); } catch (e) {}
  return null;
}

export async function prerender(out, files) {
  const pw = loadPlaywright();
  if (!pw) { console.warn('WARNING prerender skipped: Playwright not found, app pages ship without static content (bad for SEO).'); return 0; }
  const server = http.createServer((q, s) => {
    const u = decodeURIComponent(q.url.split('?')[0]);
    const f = [u, u + '.html', path.join(u, 'index.html')].map((c) => path.join(out, c)).find((p) => p.startsWith(out) && fs.existsSync(p) && fs.statSync(p).isFile());
    if (!f) { s.writeHead(404); return s.end(); }
    s.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
    s.end(fs.readFileSync(f));
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port;
  let browser;
  try { browser = await pw.chromium.launch(); } catch (e) {
    try { browser = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }); } catch (e2) { server.close(); console.warn('WARNING prerender skipped: Chromium did not start.'); return 0; }
  }
  // Reduced motion: count-ups and fades start finished, so the snapshot holds the real numbers.
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
  await ctx.route(/^(?!http:\/\/127\.0\.0\.1)/, (r) => r.abort());
  await ctx.route(/\/api\//, (r) => r.abort());
  let n = 0;
  for (const file of files) {
    const route = '/' + file.replace(/\.html$/, '').replace(/^index$/, '');
    const page = await ctx.newPage();
    await page.goto(base + route, { waitUntil: 'load' });
    await page.waitForFunction(() => { const r = document.getElementById('root'); return r && r.children.length > 0; }, null, { timeout: 15000 });
    await page.waitForTimeout(150);
    const html = await page.evaluate(() => {
      const r = document.getElementById('root').cloneNode(true);
      r.querySelectorAll('script').forEach((x) => x.remove());
      return r.innerHTML;
    });
    await page.close();
    const fp = path.join(out, file);
    const src = fs.readFileSync(fp, 'utf8');
    if (!src.includes('<div id="root"></div>')) continue;
    fs.writeFileSync(fp, src.replace('<div id="root"></div>', () => '<div id="root">' + html + '</div>'));
    n++;
  }
  await browser.close();
  server.close();
  return n;
}

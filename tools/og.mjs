// Renders source/og/<key>.png (1200x630) for every page in pages.mjs. Run: node tools/og.mjs
import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { PAGES } from './pages.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const data = (f, t) => `data:${t};base64,` + fs.readFileSync(path.join(root, 'source/ds/rovia/fonts', f)).toString('base64');
const font = (w) => data(`TWKLausanne-${w}.woff2`, 'font/woff2');
const canela = data('CanelaDeck-Regular-Trial.otf', 'font/otf');
const out = path.join(root, 'source/og'); fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const pg = await b.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
for (const p of PAGES) {
  await pg.setContent(`<!doctype html><html><head><style>
  @font-face{font-family:L;src:url(${font(400)});font-weight:400}@font-face{font-family:L;src:url(${font(500)});font-weight:500}
  @font-face{font-family:L;src:url(${font(600)});font-weight:600}@font-face{font-family:L;src:url(${font(700)});font-weight:700}
  @font-face{font-family:C;src:url(${canela})}
  body{margin:0;width:1200px;height:630px;background:#FAF9F6;font-family:L;color:#26334B;overflow:hidden;position:relative}
  .wrap{position:absolute;inset:0;padding:72px 80px;display:flex;flex-direction:column}
  .top{display:flex;justify-content:space-between;align-items:center}
  .mark{font-size:34px;font-weight:600;letter-spacing:-.03em}.mark span{color:#9D7A33}
  .kick{display:flex;align-items:center;gap:18px;font-family:C;font-size:30px;color:#26334B}
  .rule{width:56px;height:1px;background:#C9BFA6}
  h1{margin:auto 0 0;font-size:84px;line-height:1.02;font-weight:700;letter-spacing:-.045em;max-width:980px;
     background:linear-gradient(160deg,#22304A 0%,#26334B 45%,#3F5680 105%);-webkit-background-clip:text;background-clip:text;color:transparent}
  p{margin:22px 0 0;font-size:30px;line-height:1.35;color:#5C6879;max-width:900px}
  .chips{display:flex;gap:12px;margin-top:40px}
  .chip{padding:10px 22px;border-radius:999px;background:#fff;border:1px solid #E6EAF0;font-size:22px;font-weight:500;color:#26334B}
  .chip:first-child{background:#E5D5AE;border-color:#D7C397}
  .glow{position:absolute;right:-180px;top:-220px;width:620px;height:620px;border-radius:50%;background:radial-gradient(circle,#E7F1FC 0%,rgba(231,241,252,0) 70%)}
  .bar{position:absolute;left:0;right:0;bottom:0;height:10px;background:linear-gradient(90deg,#26334B,#3F5680 60%,#D7C397)}
  </style></head><body><div class="glow"></div><div class="wrap">
  <div class="top"><div class="mark">loanrates<span>.fyi</span></div>${p.key === 'home' ? '' : `<div class="kick"><span class="rule"></span>${p.kicker}</div>`}</div>
  <h1>${p.head}</h1><p>${p.sub}</p>
  <div class="chips">${p.chips.map((c) => `<span class="chip">${c}</span>`).join('')}</div>
  </div><div class="bar"></div></body></html>`);
  await pg.evaluate(async () => { await document.fonts.ready; return [...document.fonts].map((f) => f.status); });
  await pg.screenshot({ path: path.join(out, p.key + '.png') });
  console.log('og', p.key);
}
await b.close();

// Renders source/og/<key>.png (1200x630) for every page in pages.mjs. Run: node tools/og.mjs
import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { PAGES } from './pages.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const data = (f, t) => `data:${t};base64,` + fs.readFileSync(path.join(root, 'source/ds/rovia/fonts', f)).toString('base64');
const font = (w) => data(`TWKLausanne-${w}.woff2`, 'font/woff2');
const canela = data('CanelaDeck-Regular-Trial.otf', 'font/otf');
const logo = 'data:image/svg+xml;base64,' + fs.readFileSync(path.join(root, 'source/ds/rovia/assets/loanrates-logo.svg')).toString('base64');
const sym = 'data:image/svg+xml;base64,' + fs.readFileSync(path.join(root, 'source/ds/rovia/assets/loanrates-symbol.svg')).toString('base64');
const out = path.join(root, 'source/og'); fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const pg = await b.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
for (const p of PAGES) {
  await pg.setContent(p.key === 'home' ? homeHtml() : `<!doctype html><html><head><style>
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
  <div class="top"><img src="${logo}" style="height:52px;width:auto;display:block" alt="">${p.key === 'home' ? '' : `<div class="kick"><span class="rule"></span>${p.kicker}</div>`}</div>
  <h1>${p.head}</h1><p>${p.sub}</p>
  <div class="chips">${p.chips.map((c) => `<span class="chip">${c}</span>`).join('')}</div>
  </div><div class="bar"></div></body></html>`);
  await pg.evaluate(async () => { await document.fonts.ready; return [...document.fonts].map((f) => f.status); });
  await pg.screenshot({ path: path.join(out, p.key + '.png') });
  console.log('og', p.key);
}
await b.close();
function homeHtml() {
  return `<!doctype html><html><head><style>
  @font-face{font-family:L;src:url(${font(400)});font-weight:400}@font-face{font-family:L;src:url(${font(500)});font-weight:500}@font-face{font-family:L;src:url(${font(700)});font-weight:700}
  body{margin:0;width:1200px;height:630px;background:#FAF9F6;font-family:L;color:#26334B;overflow:hidden;position:relative}
  .glow{position:absolute;right:-120px;top:-160px;width:720px;height:720px;border-radius:50%;background:radial-gradient(circle,#E7F1FC 0%,rgba(231,241,252,0) 70%)}
  .l{position:absolute;left:72px;top:64px;width:600px;display:flex;flex-direction:column;height:502px}
  h1{margin:auto 0 0;font-size:80px;line-height:1.0;font-weight:700;letter-spacing:-.045em;background:linear-gradient(160deg,#22304A 0%,#26334B 45%,#3F5680 105%);-webkit-background-clip:text;background-clip:text;color:transparent}
  p{margin:24px 0 0;font-size:27px;line-height:1.35;color:#5C6879}
  .r{position:absolute;right:64px;top:110px;width:420px;background:#fff;border:1px solid #E6EAF0;border-radius:28px;box-shadow:0 24px 48px -28px rgba(38,51,75,.45);overflow:hidden}
  .hd{display:flex;align-items:center;gap:12px;padding:18px 22px;border-bottom:1px solid #EEF1F5;background:#FBFAF7;font-size:19px;font-weight:500}.hd small{display:block;color:#2F6E49;font-size:14px;font-weight:400}
  .av{width:38px;height:38px;border-radius:50%;background:#26334B;color:#E5D5AE;display:flex;align-items:center;justify-content:center;font-weight:700}
  .bd{padding:22px;display:flex;flex-direction:column;gap:14px;background:#FAF9F6}
  .u{align-self:flex-end;background:#26334B;color:#fff;border-radius:20px 20px 4px 20px;padding:13px 17px;font-size:20px;max-width:300px}
  .a{align-self:flex-start;background:#fff;border:1px solid #E6EAF0;border-radius:20px 20px 20px 4px;padding:13px 17px;font-size:19px;line-height:1.4;max-width:330px}.a b{color:#26334B}
  .g{align-self:flex-start;background:#E5D5AE;border:1px solid #D7C397;border-radius:999px;padding:11px 22px;font-size:19px;font-weight:500}
  .bar{position:absolute;left:0;right:0;bottom:0;height:10px;background:linear-gradient(90deg,#26334B,#3F5680 60%,#D7C397)}
  </style></head><body><div class="glow"></div><div class="l"><img src="${logo}" style="height:56px;width:auto;align-self:flex-start" alt=""><h1>Are you overpaying on your loan?</h1><p>See how your rate compares with what others pay, down to the lender, term and fees.</p></div>
  <div class="r"><div class="hd"><img src="${sym}" style="width:38px;height:38px" alt=""><span>loanrates.fyi<small>Rate check · free</small></span></div><div class="bd"><div class="u">My car loan is 11.4%. Is that high?</div><div class="a">That is well above the <b>7.54%</b> bank average for new cars. You may be overpaying.</div><div class="g">Check my rate →</div></div></div><div class="bar"></div></body></html>`;
}

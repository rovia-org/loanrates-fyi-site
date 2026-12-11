// Share-image template (1200x630) used by og.mjs.
// Everything that must be read sits in the centre 600px column, because Slack, WhatsApp and iMessage
// thumbnails crop the image to a centred square. The sides only carry decoration.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const A = (f) => path.join(root, 'source/ds/rovia', f);
const b64 = (f, t) => `data:${t};base64,` + fs.readFileSync(A(f)).toString('base64');
const font = (w) => b64(`fonts/TWKLausanne-${w}.woff2`, 'font/woff2');
const strip = (s) => s.replace(/<metadata>[\s\S]*?<\/metadata>/, '');
const logo = 'data:image/svg+xml;base64,' + Buffer.from(strip(fs.readFileSync(A('assets/loanrates-logo-on-dark.svg'), 'utf8'))).toString('base64');

// The four objects of the logo (house, car, card, cap), drawn as thin gold outlines for the sides.
const G = {
  house: '<path d="M12 2.5 L22 10.5 L22 21.5 L2 21.5 L2 10.5 Z"/><path d="M9.5 21.5 V14 H14.5 V21.5"/>',
  car: '<path d="M2 18.5 V13.5 Q2 12 3.5 11.8 L6 11.5 L8.6 7 Q9.2 6 10.4 6 H15.6 Q16.8 6 17.6 7 L20.5 11.5 Q22 11.8 22 13.5 V18.5 Z"/><circle cx="7" cy="18.5" r="2.6"/><circle cx="17" cy="18.5" r="2.6"/>',
  card: '<rect x="1.5" y="5" width="21" height="14.5" rx="2.2"/><path d="M1.5 9.7 H22.5"/><path d="M4.5 15.3 H9.5"/>',
  cap: '<path d="M12 3.5 L23 9 L12 14.5 L1 9 Z"/><path d="M6.5 11.5 V17 Q12 20.5 17.5 17 V11.5"/><path d="M20.3 10 V17"/>',
};
const glyph = (k, x, y, s, o) => `<svg viewBox="0 0 24 24" style="position:absolute;left:${x}px;top:${y}px;width:${s}px;height:${s}px;opacity:${o}" fill="none" stroke="#D7C397" stroke-width="${(24 / s) * 2.2}" stroke-linejoin="round" stroke-linecap="round">${G[k]}</svg>`;
const sides = [
  glyph('house', 52, 64, 150, 0.55), glyph('car', 128, 300, 120, 0.35), glyph('card', 40, 452, 110, 0.22),
  glyph('cap', 1000, 70, 140, 0.55), glyph('card', 940, 300, 110, 0.35), glyph('house', 1060, 440, 100, 0.22),
].join('');

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
// *word* in a headline is set in gold.
const hl = (s) => esc(s).replace(/\*([^*]+)\*/g, '<em>$1</em>');

// spec: { kicker, head, stat: [value, label] | null, foot }
export function cardHtml(spec) {
  const len = spec.head.replace(/\*/g, '').length;
  const size = spec.stat ? (len > 34 ? 50 : 58) : len > 60 ? 54 : len > 40 ? 62 : len > 24 ? 72 : 84;
  return `<!doctype html><html><head><style>
@font-face{font-family:L;src:url(${font(400)});font-weight:400}@font-face{font-family:L;src:url(${font(500)});font-weight:500}
@font-face{font-family:L;src:url(${font(700)});font-weight:700}
*{box-sizing:border-box}
body{margin:0;width:1200px;height:630px;background:#26334B;font-family:L;color:#FAF9F6;overflow:hidden;position:relative}
.bg{position:absolute;inset:0;background:radial-gradient(ellipse 520px 420px at 50% 46%,#2F3F5D 0%,rgba(47,63,93,0) 100%)}
.c{position:absolute;left:280px;width:640px;top:0;bottom:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:40px 0 44px}
.logo{height:50px;width:auto;display:block;margin-bottom:36px}
.k{font-size:20px;font-weight:500;letter-spacing:.16em;text-transform:uppercase;color:#D7C397;margin-bottom:18px}
h1{margin:0;font-size:${size}px;line-height:1.04;font-weight:700;letter-spacing:-.035em;text-wrap:balance}
h1 em{font-style:normal;color:#D7C397}
.st{margin-top:26px;display:flex;flex-direction:column;align-items:center}
.st b{font-size:108px;line-height:1;font-weight:700;letter-spacing:-.04em;color:#D7C397}
.st span{text-wrap:balance;margin-top:12px;font-size:23px;line-height:1.3;color:#C5CCD8;max-width:520px}
.f{text-wrap:balance;margin-top:28px;font-size:24px;color:#B9C1CE;line-height:1.35;max-width:540px}
.rule{width:56px;height:2px;background:#D7C397;margin:26px auto 0;opacity:.9}
.fr{position:absolute;inset:26px 26px 34px;border:1px solid rgba(215,195,151,.35);border-radius:6px}
.bar{position:absolute;left:0;right:0;bottom:0;height:8px;background:#D7C397}
</style></head><body><div class="bg"></div><div class="fr"></div>
<div class="c"><img class="logo" src="${logo}" alt="">
${spec.kicker ? `<div class="k">${esc(spec.kicker)}</div>` : ''}<h1>${hl(spec.head)}</h1>
${spec.stat ? `<div class="st"><b>${esc(spec.stat[0])}</b><span>${esc(spec.stat[1])}</span></div>` : ''}
${spec.foot ? `<div class="f">${esc(spec.foot)}</div>` : ''}
</div><div class="bar"></div></body></html>`;
}

export async function renderCards(list, outDir) {
  const { chromium } = await import('/opt/node-tools/node_modules/playwright/index.mjs');
  fs.mkdirSync(outDir, { recursive: true });
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const pg = await b.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  for (const [name, spec] of list) {
    await pg.setContent(cardHtml(spec));
    await pg.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map((i) => i.decode())); });
    const f = path.join(outDir, name + '.jpg');
    fs.mkdirSync(path.dirname(f), { recursive: true });
    await pg.screenshot({ path: f, type: 'jpeg', quality: 90 });
  }
  await b.close();
}

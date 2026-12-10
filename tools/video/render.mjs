// node render.mjs spec.json outdir  -> renders scene PNGs (land + vert) and caption PNGs (vert)
import { chromium } from 'playwright';
import fs from 'fs';
const [,, specPath, out] = process.argv;
const spec = JSON.parse(fs.readFileSync(specPath, 'utf8'));
const F = 'file:///home/user/fonts/';
const css = (V) => `
@font-face{font-family:L;src:url(${F}TWKLausanne-400.woff2)}
@font-face{font-family:L;font-weight:500;src:url(${F}TWKLausanne-500.woff2)}
@font-face{font-family:L;font-weight:600;src:url(${F}TWKLausanne-600.woff2)}
@font-face{font-family:C;src:url(${F}CanelaDeck-Regular-Trial.otf)}
*{box-sizing:border-box}html,body{margin:0}
body{width:${V?1080:1920}px;height:${V?1920:1080}px;background:#FAF9F6;color:#26334B;font-family:L,sans-serif;-webkit-font-smoothing:antialiased;position:relative;overflow:hidden}
.glow{position:absolute;right:-240px;top:-240px;width:900px;height:900px;border-radius:50%;background:radial-gradient(circle,rgba(229,213,174,.55),rgba(229,213,174,0) 65%)}
.top{position:absolute;left:${V?72:120}px;right:${V?72:120}px;top:${V?110:64}px;display:flex;justify-content:space-between;align-items:center}
.logo{font-size:${V?40:34}px;font-weight:600;letter-spacing:-.03em}.logo span{color:#9D7A33}
.tag{font-size:${V?22:20}px;letter-spacing:.1em;text-transform:uppercase;color:#8A847A}
.main{position:absolute;left:${V?72:160}px;right:${V?72:160}px;top:${V?260:200}px;bottom:${V?640:150}px;display:flex;flex-direction:column;justify-content:center}
.kick{font-size:${V?26:24}px;letter-spacing:.1em;text-transform:uppercase;color:#9D7A33;font-weight:500;margin-bottom:${V?28:24}px}
.big{font-family:C,serif;font-size:${V?210:230}px;line-height:.95;letter-spacing:-.02em;color:#26334B}
.big em{font-style:normal;color:#9D7A33}
.head{font-family:C,serif;font-size:${V?92:96}px;line-height:1.04;letter-spacing:-.01em}
.sub{font-size:${V?44:44}px;line-height:1.3;color:#5C6879;margin-top:${V?32:30}px;max-width:${V?'none':'1250px'}}
.src{position:absolute;left:${V?72:160}px;bottom:${V?600:84}px;font-size:${V?22:22}px;color:#8A847A}
.cmp{display:grid;grid-template-columns:${V?'1fr':'1fr 1fr'};gap:${V?28:40}px;margin-top:${V?30:40}px}
.card{background:#fff;border:1px solid #E6EAF0;border-radius:28px;padding:${V?'34px 40px':'40px 48px'}}
.card.hi{background:#26334B;color:#fff;border-color:#26334B}
.card .l{font-size:${V?28:28}px;color:#8A847A;margin-bottom:12px}.card.hi .l{color:#C9D1DE}
.card .v{font-family:C,serif;font-size:${V?96:110}px;line-height:1}
.card.hi .v{color:#E5D5AE}
.card .s{font-size:${V?30:32}px;margin-top:12px;color:#5C6879}.card.hi .s{color:#C9D1DE}
.rows{margin-top:${V?24:30}px;border-top:1px solid #E2DCCB}
.row{display:flex;justify-content:space-between;align-items:baseline;padding:${V?'26px 0':'24px 0'};border-bottom:1px solid #E2DCCB;font-size:${V?40:44}px}
.row b{font-family:C,serif;font-weight:400;font-size:${V?72:76}px}
.row.g b{color:#9D7A33}
.btn{display:inline-block;background:#E5D5AE;border:1px solid #D7C397;border-radius:999px;padding:${V?'26px 52px':'26px 56px'};font-size:${V?44:44}px;font-weight:500;margin-top:${V?50:50}px;align-self:flex-start}
.cap{position:absolute;left:60px;right:60px;top:1400px;text-align:center}
.cap span{display:inline;background:#26334B;color:#fff;font-weight:600;font-size:64px;line-height:1.35;padding:6px 22px;border-radius:18px;-webkit-box-decoration-break:clone;box-decoration-break:clone}
.cap span i{font-style:normal;color:#E5D5AE}
`;
const esc = s => String(s);
function body(sc, V) {
  let m = '';
  if (sc.kick) m += `<div class="kick">${esc(sc.kick)}</div>`;
  if (sc.big) m += `<div class="big">${sc.big}</div>`;
  if (sc.head) m += `<div class="head">${sc.head}</div>`;
  if (sc.cmp) m += `<div class="cmp">${sc.cmp.map(c => `<div class="card${c.hi?' hi':''}"><div class="l">${c.l}</div><div class="v">${c.v}</div><div class="s">${c.s}</div></div>`).join('')}</div>`;
  if (sc.rows) m += `<div class="rows">${sc.rows.map(r => `<div class="row${r.g?' g':''}"><span>${r.l}</span><b>${r.v}</b></div>`).join('')}</div>`;
  if (sc.sub) m += `<div class="sub">${sc.sub}</div>`;
  if (sc.btn) m += `<div class="btn">${sc.btn}</div>`;
  return `<div class="glow"></div><div class="top"><div class="logo">loanrates<span>.fyi</span></div><div class="tag">${spec.tag}</div></div><div class="main">${m}</div>${sc.src?`<div class="src">${sc.src}</div>`:''}`;
}
const browser = await chromium.launch();
fs.mkdirSync(out, { recursive: true });
for (const V of [false, true]) {
  const page = await browser.newPage({ viewport: { width: V?1080:1920, height: V?1920:1080 } });
  for (let i = 0; i < spec.scenes.length; i++) {
    const sc = { ...spec.scenes[i], ...(V ? spec.scenes[i].vert || {} : {}) };
    fs.writeFileSync(`${out}/_f.html`, `<html><head><style>${css(V)}</style></head><body>${body(sc, V)}</body></html>`);
    await page.goto(`file://${out}/_f.html`);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: `${out}/${V?'v':'l'}${String(i).padStart(2,'0')}.png` });
  }
  await page.close();
}
// captions (vertical): transparent PNGs
if (fs.existsSync(`${out}/caps.json`)) {
  const caps = JSON.parse(fs.readFileSync(`${out}/caps.json`, 'utf8'));
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  for (let i = 0; i < caps.length; i++) {
    fs.writeFileSync(`${out}/_f.html`, `<html><head><style>${css(true)} body{background:transparent}</style></head><body><div class="cap"><span>${caps[i].text}</span></div></body></html>`);
    await page.goto(`file://${out}/_f.html`);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: `${out}/c${String(i).padStart(3,'0')}.png`, omitBackground: true });
  }
}
await browser.close();

// Renders the 1280x720 video thumbnails for the blog guides into source/blog/thumbs/<slug>.jpg.
// Copy per guide lives in source/blog/thumbs.json; video length comes from source/blog/videos.json.
// Lesson thumbnails: --lessons reads source/learn/thumbs.json (keyed by lesson number) and writes source/learn/thumbs/.
// Vertical/social: --format 9x16 (1080x1920, Shorts/Reels/TikTok covers) or --format ig (1080x1440, Instagram 3:4 grid) writes to thumbs-9x16/ or thumbs-ig/.
// Run: node tools/blog-thumbs.cjs [--lessons] [--format 9x16|ig] [slug,slug]   (needs Playwright with Chromium)
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const R = path.join(__dirname, '..'); const LESSONS = process.argv.includes('--lessons');
const FI = process.argv.indexOf('--format'); const FMT = FI > 0 ? process.argv[FI + 1] : '';
const SZ = { '9x16': [1080, 1920, 300, 380], ig: [1080, 1440, 225, 225, 175] }[FMT]; // width, height, top and bottom padding, side padding (9:16 keeps clear of app overlays; ig keeps text in the centre 810px, because a Reel cover is cropped to 9:16)
const D = JSON.parse(fs.readFileSync(R + (LESSONS ? '/source/learn/thumbs.json' : '/source/blog/thumbs.json')));
const V = JSON.parse(fs.readFileSync(R + '/source/blog/videos.json')); const F = 'file://' + R + '/source/ds/rovia/fonts/';
const css = `@font-face{font-family:C;src:url(${F}CanelaDeck-Regular-Trial.otf)}@font-face{font-family:L;src:url(${F}TWKLausanne-400.woff2);font-weight:400}@font-face{font-family:L;src:url(${F}TWKLausanne-600.woff2);font-weight:600}
*{margin:0;box-sizing:border-box}body{width:1280px;height:720px;overflow:hidden;background:#1E2A40;font-family:L;color:#fff;position:relative}
.bg{position:absolute;inset:0;background:radial-gradient(900px 600px at 88% 20%,rgba(201,162,77,.28),transparent 60%),radial-gradient(700px 500px at 0% 110%,rgba(90,120,170,.35),transparent 60%),linear-gradient(135deg,#26334B,#1A2438)}
.glyph{position:absolute;right:40px;top:50%;transform:translateY(-50%);font-family:C;line-height:1;color:rgba(201,162,77,.13);letter-spacing:-.04em}
.logo{position:absolute;left:84px;top:64px;font-weight:600;font-size:30px;letter-spacing:-.01em}.logo b{color:#C9A24D;font-weight:600}
.k{position:absolute;left:84px;top:180px;font-weight:600;font-size:22px;letter-spacing:.16em;color:#C9A24D;text-transform:uppercase}
h1{position:absolute;left:80px;top:222px;font-family:C;font-weight:400;font-size:118px;line-height:1.0;letter-spacing:-.02em;width:900px;white-space:nowrap}h1 span{color:#E2C27A}
.s{position:absolute;left:84px;top:500px;font-size:30px;line-height:1.3;color:#D6DCE6;width:820px}
.pill{position:absolute;left:84px;bottom:62px;display:flex;align-items:center;gap:14px;background:#C9A24D;color:#1E2A40;font-weight:600;font-size:24px;padding:14px 26px 14px 16px;border-radius:999px}
.pill i{width:40px;height:40px;border-radius:50%;background:#1E2A40;display:grid;place-items:center}
.pill i:after{content:"";border-left:14px solid #C9A24D;border-top:9px solid transparent;border-bottom:9px solid transparent;margin-left:4px}`;
(async () => {
  const [W, H] = SZ || [1280, 720]; const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: W, height: H } });
  const dir = `${R}/source/${LESSONS ? 'learn' : 'blog'}/thumbs${SZ ? '-' + FMT : ''}`; fs.mkdirSync(dir, { recursive: true });
  const tmp = '/tmp/blog-thumb.html'; const arg = process.argv.slice(2).filter((a, i, l) => a[0] !== '-' && l[i - 1] !== '--format')[0]; const only = arg ? arg.split(',') : Object.keys(D);
  for (const s of only) {
    const [a, c, sub, g] = D[s]; const m = Math.round((V[s] ? V[s].secs : 180) / 60);
    const kick = LESSONS ? `Borrowing 101 · Lesson ${+s}` : 'Loan guide · Video'; const cta = LESSONS ? 'Watch the lesson' : `Watch the ${m}-min explainer`;
    if (SZ) { await vert(p, tmp, W, H, kick, a, c, sub, g, cta, `${dir}/${s}.jpg`); continue; }
    fs.writeFileSync(tmp, `<meta charset=utf-8><style>${css}</style><div class=bg></div><div class=glyph style="font-size:${g.length > 1 ? 300 : 560}px">${g}</div><div class=logo>loanrates<b>.fyi</b></div><div class=k>${kick}</div><h1>${a}<br><span>${c}</span></h1><div class=s>${sub}</div><div class=pill><i></i>${cta}</div>`);
    await p.goto('file://' + tmp); await p.evaluate(async () => { await document.fonts.ready; const h = document.querySelector('h1'); let f = 118; while (h.scrollWidth > 1080 && f > 60) { f -= 2; h.style.fontSize = f + 'px'; } }); await p.waitForTimeout(100);
    await p.screenshot({ path: `${dir}/${s}.jpg`, type: 'jpeg', quality: 85 });
  }
  await b.close(); console.log('thumbs', only.length);
})();

// Vertical layout: same look, stacked. Title lines are auto-fitted to the content width.
async function vert(p, tmp, W, H, kick, a, c, sub, g, cta, out) {
  const [, , top, bot, side = 90] = SZ; const big = FMT === '9x16';
  const v = css.replace('width:1280px;height:720px', `width:${W}px;height:${H}px`) + `
.wrap{position:absolute;left:${side}px;right:${side}px;top:${top}px;bottom:${bot}px;display:flex;flex-direction:column}
.wrap .logo,.wrap .k,.wrap h1,.wrap .s,.wrap .pill{position:static}.wrap .logo{font-size:${big ? 46 : 40}px}
.mid{margin:auto 0;display:flex;flex-direction:column;gap:${big ? 34 : 28}px}.wrap .k{font-size:${big ? 30 : 26}px}
.wrap h1{width:auto;white-space:normal;line-height:1.02;font-size:${big ? 168 : 150}px}.wrap h1 div{white-space:nowrap}
.wrap .s{width:auto;font-size:${big ? 44 : 38}px}.wrap .pill{align-self:flex-start;font-size:${big ? 34 : 30}px;padding:18px 34px 18px 20px;gap:18px}
.wrap .pill i{width:54px;height:54px}.wrap .pill i:after{border-left-width:18px;border-top-width:12px;border-bottom-width:12px}
.glyph{right:-20px;top:${big ? '22%' : '30%'}}`;
  fs.writeFileSync(tmp, `<meta charset=utf-8><style>${v}</style><div class=bg></div><div class=glyph style="font-size:${g.length > 1 ? (big ? 420 : 360) : (big ? 900 : 760)}px">${g}</div><div class=wrap><div class=logo>loanrates<b>.fyi</b></div><div class=mid><div class=k>${kick}</div><h1><div>${a}</div><div><span>${c}</span></div></h1><div class=s>${sub}</div></div><div class=pill><i></i>${cta}</div></div>`);
  await p.goto('file://' + tmp);
  await p.evaluate(async (max) => { await document.fonts.ready; const h = document.querySelector('h1'); let f = parseFloat(getComputedStyle(h).fontSize); const wide = () => [...h.children].some((d) => d.scrollWidth > max); while (wide() && f > 70) { f -= 2; h.style.fontSize = f + 'px'; } }, W - 2 * side);
  await p.waitForTimeout(100); await p.screenshot({ path: out, type: 'jpeg', quality: 85 });
}

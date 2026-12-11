// Renders the 1280x720 video thumbnails for the blog guides into source/blog/thumbs/<slug>.jpg.
// Copy per guide lives in source/blog/thumbs.json; video length comes from source/blog/videos.json.
// Lesson thumbnails: --lessons reads source/learn/thumbs.json (keyed by lesson number) and writes source/learn/thumbs/.
// Run: node tools/blog-thumbs.cjs [--lessons] [slug,slug]   (needs Playwright with Chromium)
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const R = path.join(__dirname, '..'); const LESSONS = process.argv.includes('--lessons');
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
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const tmp = '/tmp/blog-thumb.html'; const arg = process.argv.slice(2).filter((a) => a[0] !== '-')[0]; const only = arg ? arg.split(',') : Object.keys(D);
  for (const s of only) {
    const [a, c, sub, g] = D[s]; const m = Math.round((V[s] ? V[s].secs : 180) / 60);
    const kick = LESSONS ? `Borrowing 101 · Lesson ${+s}` : 'Loan guide · Video'; const cta = LESSONS ? 'Watch the lesson' : `Watch the ${m}-min explainer`;
    fs.writeFileSync(tmp, `<meta charset=utf-8><style>${css}</style><div class=bg></div><div class=glyph style="font-size:${g.length > 1 ? 300 : 560}px">${g}</div><div class=logo>loanrates<b>.fyi</b></div><div class=k>${kick}</div><h1>${a}<br><span>${c}</span></h1><div class=s>${sub}</div><div class=pill><i></i>${cta}</div>`);
    await p.goto('file://' + tmp); await p.evaluate(async () => { await document.fonts.ready; const h = document.querySelector('h1'); let f = 118; while (h.scrollWidth > 1080 && f > 60) { f -= 2; h.style.fontSize = f + 'px'; } }); await p.waitForTimeout(100);
    await p.screenshot({ path: `${R}/source/${LESSONS ? 'learn' : 'blog'}/thumbs/${s}.jpg`, type: 'jpeg', quality: 85 });
  }
  await b.close(); console.log('thumbs', only.length);
})();

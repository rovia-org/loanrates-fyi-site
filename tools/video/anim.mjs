// Animated renderer: node anim.mjs <slug> <l|v> [fps]
// Builds one page holding every scene, drives it with render(t) frame by frame, pipes JPEG frames to ffmpeg with the narration.
import { chromium } from 'playwright';
import fs from 'fs';
import { spawn } from 'child_process';
const [,, slug, O, fpsArg] = process.argv;
const V = O === 'v', FPS = +(fpsArg || 30);
const H = '/home/user', W = `${H}/work/${slug}`;
const spec = JSON.parse(fs.readFileSync(`${H}/spec-${slug}.json`, 'utf8'));
const tm = JSON.parse(fs.readFileSync(`${W}/timing.json`, 'utf8'));
const words = JSON.parse(fs.readFileSync(`${W}/words.json`, 'utf8'));
const caps = JSON.parse(fs.readFileSync(`${W}/caps.json`, 'utf8'));
const LEAD = 0.8, TAIL = 2.2;
const starts = [0, ...tm.starts.slice(1).map(x => x + LEAD)];
const total = tm.dur + LEAD + TAIL;
const wd = words.map(w => ({ ...w, s: w.s + LEAD, e: w.e + LEAD }));
const cp = caps.map(c => ({ ...c, s: c.s + LEAD, e: c.e + LEAD }));
const norm = t => t.toLowerCase().replace(/[^a-z0-9]/g, '');
// word anchor: first word matching `w` at or after time t0
const anchor = (w, t0) => { if (!w) return null; const a = w.split(' ').map(norm); for (let i = 0; i < wd.length; i++) { if (wd[i].s + 0.01 < t0) continue; if (a.every((x, k) => wd[i + k] && norm(wd[i + k].w) === x)) return wd[i].s; } return null; };
const F = 'file:///home/user/fonts/';
const css = `
@font-face{font-family:L;src:url(${F}TWKLausanne-400.woff2)}
@font-face{font-family:L;font-weight:500;src:url(${F}TWKLausanne-500.woff2)}
@font-face{font-family:L;font-weight:600;src:url(${F}TWKLausanne-600.woff2)}
@font-face{font-family:C;src:url(${F}CanelaDeck-Regular-Trial.otf)}
*{box-sizing:border-box}html,body{margin:0}
body{width:${V?1080:1920}px;height:${V?1920:1080}px;background:#FAF9F6;color:#26334B;font-family:L,sans-serif;-webkit-font-smoothing:antialiased;position:relative;overflow:hidden}
.glow{position:absolute;width:1000px;height:1000px;border-radius:50%;background:radial-gradient(circle,rgba(229,213,174,.6),rgba(229,213,174,0) 65%);will-change:transform}
.glow2{background:radial-gradient(circle,rgba(38,51,75,.07),rgba(38,51,75,0) 65%)}
.dots{position:absolute;inset:0;background-image:radial-gradient(rgba(38,51,75,.07) 1.5px,transparent 1.5px);background-size:44px 44px;-webkit-mask-image:linear-gradient(180deg,transparent,#000 30%,#000 70%,transparent)}
.top{position:absolute;left:${V?72:120}px;right:${V?72:120}px;top:${V?110:64}px;display:flex;justify-content:space-between;align-items:center;z-index:3}
.logo{font-size:${V?40:34}px;font-weight:600;letter-spacing:-.03em}.logo span{color:#9D7A33}
.tag{font-size:${V?22:20}px;letter-spacing:.1em;text-transform:uppercase;color:#8A847A}
.sc{position:absolute;left:${V?72:160}px;right:${V?72:160}px;top:${V?250:190}px;bottom:${V?660:150}px;display:flex;flex-direction:column;justify-content:center;opacity:0}
.kick{font-size:${V?26:24}px;letter-spacing:.1em;text-transform:uppercase;color:#9D7A33;font-weight:500;margin-bottom:${V?30:26}px;position:relative;display:inline-block;align-self:flex-start;padding-bottom:12px}
.kick i{position:absolute;left:0;bottom:0;height:3px;background:#C8AB64;border-radius:2px;width:0}
.big{font-family:C,serif;font-size:${V?200:230}px;line-height:.95;letter-spacing:-.02em;white-space:nowrap}
.big em,.head em{font-style:normal;color:#9D7A33}
.head{font-family:C,serif;font-size:${V?92:100}px;line-height:1.04;letter-spacing:-.01em}
.w{display:inline-block;will-change:transform}
.sub{font-size:44px;line-height:1.3;color:#5C6879;margin-top:${V?32:30}px;max-width:${V?'none':'1300px'}}
.src{position:absolute;left:${V?72:160}px;bottom:${V?590:80}px;font-size:22px;color:#8A847A;opacity:0}
.cmp{display:grid;grid-template-columns:${V?'1fr':'1fr 1fr'};gap:${V?28:40}px;margin-top:${V?24:36}px}
.card{background:#fff;border:1px solid #E6EAF0;border-radius:28px;padding:${V?'32px 40px':'40px 48px'};box-shadow:0 20px 50px -30px rgba(38,51,75,.25)}
.card.hi{background:#26334B;color:#fff;border-color:#26334B}
.card .l{font-size:28px;color:#8A847A;margin-bottom:12px}.card.hi .l{color:#C9D1DE}
.card .v{font-family:C,serif;font-size:${V?96:110}px;line-height:1;white-space:nowrap}
.card.hi .v{color:#E5D5AE}
.card .s{font-size:${V?30:32}px;margin-top:12px;color:#5C6879}.card.hi .s{color:#C9D1DE}
.card .bar{height:14px;border-radius:7px;background:#F0EDE5;margin-top:22px;overflow:hidden}.card.hi .bar{background:rgba(255,255,255,.12)}
.card .bar b{display:block;height:100%;width:0;border-radius:7px;background:#C8AB64}
.rows{margin-top:${V?20:26}px}
.row{display:flex;justify-content:space-between;align-items:baseline;padding:${V?'24px 0':'22px 0'};font-size:${V?40:44}px;position:relative}
.row:after{content:'';position:absolute;left:0;bottom:0;height:1px;background:#E2DCCB;width:var(--lw,0%)}
.row b{font-family:C,serif;font-weight:400;font-size:${V?70:76}px}
.row.g b{color:#9D7A33}
.btn{display:inline-block;background:#E5D5AE;border:1px solid #D7C397;border-radius:999px;padding:26px 56px;font-size:44px;font-weight:500;margin-top:50px;align-self:flex-start;box-shadow:0 0 0 var(--ring,0px) rgba(200,171,100,.25)}
.prog{position:absolute;left:0;bottom:0;height:8px;background:#C8AB64;width:0;z-index:4}
.cap{position:absolute;left:60px;right:60px;top:1400px;text-align:center;z-index:5}
.cap span{display:inline;background:#26334B;color:#fff;font-weight:600;font-size:64px;line-height:1.35;padding:6px 22px;border-radius:18px;-webkit-box-decoration-break:clone;box-decoration-break:clone}
.cap span u{text-decoration:none;color:#fff;opacity:.55}.cap span u.on{opacity:1;color:#E5D5AE}.cap span u.done{opacity:1}
`;
function scene(sc, i) {
  let m = '';
  if (sc.kick) m += `<div class="kick">${sc.kick}<i></i></div>`;
  if (sc.big) m += `<div class="big" data-count>${sc.big}</div>`;
  if (sc.head) m += `<div class="head" data-words>${sc.head}</div>`;
  if (sc.cmp) { const ns = sc.cmp.map(c => c.n || 0), mx = Math.max(...ns, 1);
    m += `<div class="cmp">${sc.cmp.map(c => `<div class="card${c.hi?' hi':''}" data-at="${c.at||''}"><div class="l">${c.l}</div><div class="v" data-count>${c.v}</div><div class="s">${c.s}</div>${c.n?`<div class="bar"><b data-w="${(100*c.n/mx).toFixed(1)}"></b></div>`:''}</div>`).join('')}</div>`; }
  if (sc.rows) m += `<div class="rows">${sc.rows.map(r => `<div class="row${r.g?' g':''}" data-at="${r.at||''}"><span>${r.l}</span><b data-count>${r.v}</b></div>`).join('')}</div>`;
  if (sc.sub) m += `<div class="sub" data-at="${sc.subAt||''}">${sc.sub}</div>`;
  if (sc.btn) m += `<div class="btn">${sc.btn}</div>`;
  return `<div class="sc" id="s${i}">${m}</div>${sc.src?`<div class="src" id="r${i}">${sc.src}</div>`:''}`;
}
const scenes = spec.scenes.map(s => ({ ...s, ...(V ? s.vert || {} : {}) }));
// resolve per-item anchor times in node (needs word timings)
const plan = scenes.map((sc, i) => {
  const t0 = starts[i];
  const items = [...(sc.cmp || []), ...(sc.rows || [])].map(x => anchor(x.at, t0));
  return { t0, t1: i + 1 < starts.length ? starts[i + 1] : total + 1, items, sub: anchor(sc.subAt, t0) };
});
const html = `<html><head><style>${css}</style></head><body>
<div class="dots"></div><div class="glow" id="g1"></div><div class="glow glow2" id="g2"></div>
<div class="top"><div class="logo">loanrates<span>.fyi</span></div><div class="tag">${spec.tag}</div></div>
${scenes.map(scene).join('')}
${V ? '<div class="cap"><span id="cap"></span></div>' : ''}
<div class="prog" id="prog"></div>
<script>
const PLAN=${JSON.stringify(plan)}, CAPS=${JSON.stringify(cp)}, WD=${JSON.stringify(wd)}, TOTAL=${total}, V=${V};
const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)), eo=x=>1-Math.pow(1-cl(x),3), eb=x=>{x=cl(x);const c=1.70158;return 1+(c+1)*Math.pow(x-1,3)+c*Math.pow(x-1,2)};
// prepare: split words, record count targets
document.querySelectorAll('[data-words]').forEach(el=>{
  const walk=n=>{[...n.childNodes].forEach(c=>{ if(c.nodeType===3){ const f=document.createDocumentFragment(); c.nodeValue.split(/(\\s+)/).forEach(p=>{ if(!p) return; if(/^\\s+$/.test(p)) f.appendChild(document.createTextNode(p)); else { const s=document.createElement('span'); s.className='w'; s.textContent=p; f.appendChild(s);} }); c.replaceWith(f);} else if(c.nodeName!=='BR') walk(c); }); };
  walk(el);
});
const counts=[...document.querySelectorAll('[data-count]')].map(el=>{
  // first text node holding a single number
  const tn=[]; const walk=n=>n.childNodes.forEach(c=>c.nodeType===3?tn.push(c):walk(c)); walk(el);
  const t=tn.find(x=>/\\d/.test(x.nodeValue)); if(!t) return null;
  const nums=el.textContent.match(/\\d[\\d,]*(\\.\\d+)?/g)||[]; if(nums.length!==1||/\\d\\s*(in|–)\\s*\\d/.test(el.textContent)) return null;
  const m=t.nodeValue.match(/\\d[\\d,]*(\\.\\d+)?/); if(!m) return null;
  const raw=m[0], dec=(raw.split('.')[1]||'').length, comma=raw.includes(','), val=parseFloat(raw.replace(/,/g,''));
  return {t, pre:t.nodeValue.slice(0,m.index), post:t.nodeValue.slice(m.index+raw.length), val, dec, comma, el};
}).filter(Boolean);
const fmt=(c,x)=>{ let s=x.toFixed(c.dec); if(c.comma){ const [a,b]=s.split('.'); s=a.replace(/\\B(?=(\\d{3})+(?!\\d))/g,',')+(b?'.'+b:''); } return c.pre+s+c.post; };
function set(el,o,y,s){ el.style.opacity=o; el.style.transform='translateY('+y+'px)'+(s?' scale('+s+')':''); }
window.render=function(t){
  document.getElementById('prog').style.width=(100*t/TOTAL)+'%';
  const g1=document.getElementById('g1'), g2=document.getElementById('g2');
  g1.style.transform='translate('+((V?380:1150)+90*Math.sin(t/5))+'px,'+(-420+70*Math.cos(t/6))+'px)';
  g2.style.transform='translate('+((V?-500:-420)+80*Math.cos(t/7))+'px,'+((V?1100:520)+60*Math.sin(t/4))+'px)';
  PLAN.forEach((p,i)=>{
    const sc=document.getElementById('s'+i), src=document.getElementById('r'+i);
    const on=t>=p.t0-0.05 && t<p.t1+0.05;
    sc.style.display=on?'flex':'none'; if(src) src.style.display=on?'block':'none'; if(!on) return;
    const out=eo((t-(p.t1-0.35))/0.35);           // exit
    const lt=t-p.t0;                               // local time
    sc.style.opacity=1-out; sc.style.transform='translateY('+(-40*out)+'px)';
    if(src){ src.style.opacity=cl((lt-0.8)/0.5)*(1-out); }
    let d=0.05;
    const kick=sc.querySelector('.kick'); if(kick){ set(kick,eo((lt-d)/0.4),24*(1-eo((lt-d)/0.4))); kick.querySelector('i').style.width=(100*eo((lt-d-0.15)/0.6))+'%'; d+=0.2; }
    const big=sc.querySelector('.big'); if(big){ const k=eo((lt-d)/0.6); set(big,k,50*(1-k),0.94+0.06*eb((lt-d)/0.7)); d+=0.35; }
    const head=sc.querySelector('.head'); if(head){ head.querySelectorAll('.w').forEach((w,j)=>{ const k=eo((lt-d-j*0.11)/0.45); set(w,k,40*(1-k)); }); d+=0.11*head.querySelectorAll('.w').length+0.15; }
    const items=[...sc.querySelectorAll('.card,.row')];
    let lastItem=d;
    items.forEach((el,j)=>{ const at=p.items[j]; const st=at!=null?Math.max(at-p.t0-0.15,d+0.0):d+j*0.35; lastItem=Math.max(lastItem,st);
      const k=eo((lt-st)/0.55); set(el,k,(el.classList.contains('row')?0:60)*(1-k)); if(el.classList.contains('row')){ el.style.setProperty('--lw',(100*eo((lt-st)/0.8))+'%'); el.style.transform='translateX('+(-40*(1-k))+'px)'; }
      el.dataset.st=st; const bar=el.querySelector('.bar b'); if(bar) bar.style.width=(bar.dataset.w*eo((lt-st-0.3)/1.1))+'%'; });
    const sub=sc.querySelector('.sub'); if(sub){ const st=p.sub!=null?p.sub-p.t0-0.1:(items.length?lastItem+0.45:d+0.1); const k=eo((lt-st)/0.5); set(sub,k,24*(1-k)); }
    const btn=sc.querySelector('.btn'); if(btn){ const st=d+0.9; const k=cl((lt-st)/0.5); set(btn,cl(k*2),0,0.6+0.4*eb((lt-st)/0.6)); btn.style.setProperty('--ring',(lt>st+0.6?(10+10*Math.sin((lt-st)*4))*1:0)+'px'); }
    // count-ups: start when their element starts
    counts.forEach(c=>{ if(!sc.contains(c.el)) return; const host=c.el.closest('.card,.row'); const st=host?(+host.dataset.st||0):(sc.querySelector('.big')===c.el?0.4:0.4); c.t.nodeValue=fmt(c, c.val*eo((lt-st)/1.1)); });
  });
  if(V){ const cap=document.getElementById('cap'); const k=CAPS.findIndex((c,j)=>t>=c.s-0.05 && t<(j+1<CAPS.length?CAPS[j+1].s-0.05:c.e+0.6));
    if(k<0){ cap.style.display='none'; } else { cap.style.display='inline';
      if(cap.dataset.k!=String(k)){ cap.dataset.k=k; const c=CAPS[k]; const ws=WD.filter(w=>w.s>=c.s-0.01&&w.e<=c.e+0.01); cap.innerHTML=''; let first=true;
        ws.forEach(w=>{ const u=document.createElement('u'); u.dataset.s=w.s; u.dataset.e=w.e; let txt=w.w; for(const [a,b] of Object.entries(${JSON.stringify(spec.capfix||{})})) txt=txt.replace(a,b); const glue=/^[.,%\\-]/.test(w.w); u.textContent=(first||glue?'':' ')+txt; first=false; cap.appendChild(u); }); }
      cap.querySelectorAll('u').forEach(u=>{ u.className = t>=+u.dataset.e ? 'done' : (t>=+u.dataset.s ? 'on' : ''); });
      const k2=eo((t-CAPS[k].s+0.05)/0.2); cap.style.opacity=k2; }
  }
};
</script></body></html>`;
fs.writeFileSync(`${W}/anim-${O}.html`, html);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: V?1080:1920, height: V?1920:1080 } });
await page.goto(`file://${W}/anim-${O}.html`);
await page.evaluate(() => document.fonts.ready);
const outF = `${W}/${slug}-${V?'9x16':'16x9'}.mp4`;
const ff = spawn('ffmpeg', ['-y','-loglevel','error','-f','image2pipe','-framerate',String(FPS),'-i','-','-i',`${W}/narr.wav`,
  '-filter_complex', `[1:a]adelay=${LEAD*1000}:all=1,apad[a]`, '-map','0:v','-map','[a]','-t',total.toFixed(3),
  '-c:v','libx264','-preset','medium','-crf','19','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-movflags','+faststart', outF], { stdio: ['pipe','inherit','inherit'] });
const N = Math.ceil(total * FPS);
const t0 = Date.now();
const preview = (process.env.PREVIEW || '').split(',').filter(Boolean).map(Number);
for (let f = 0; f < N; f++) {
  const t = f / FPS;
  await page.evaluate(t => window.render(t), t);
  const buf = await page.screenshot({ type: 'jpeg', quality: 92 });
  if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
  if (preview.some(p => Math.abs(p - t) < 0.5 / FPS)) fs.writeFileSync(`${W}/pv-${O}-${t.toFixed(1)}.jpg`, buf);
  if (f % 300 === 0) console.log(O, f, '/', N, ((Date.now() - t0) / 1000).toFixed(0) + 's');
}
ff.stdin.end();
await new Promise(r => ff.on('close', r));
await browser.close();
console.log('done', outF);

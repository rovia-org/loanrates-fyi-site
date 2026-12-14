// Two long-form "flagship" infographics for infographic directories, Pinterest and Voronoi (Dec 2026).
// 1) Where a new mortgage takes the biggest bite of a buyer's income (CFPB HMDA 2025, every state + DC)
// 2) What the average person owes, state by state (New York Fed CCP/Equifax, Q4 2025)
// Numbers come from the files the site builds from. loanrates.fyi branding only; no Rovia name.
// Run: node gen-flagship.cjs <repo dir>   (needs the built site/ folder for fonts)
const fs = require('fs'), path = require('path'); const { chromium } = require('playwright');
const ROOT = process.argv[2] || '/home/claude/loanrates-fyi-site', SITE = ROOT + '/site';
const OUT = path.join(__dirname, 'flagship'); fs.mkdirSync(OUT, { recursive: true });
const R = JSON.parse(fs.readFileSync(ROOT + '/source/report/data.json', 'utf8'));
const H = JSON.parse(fs.readFileSync(ROOT + '/source/programmatic/hmda-2025-export.json', 'utf8'));
const HM = JSON.parse(fs.readFileSync(ROOT + '/source/programmatic/hmda-2025-meta.json', 'utf8'));
const NAVY = '#26334B', GOLD = '#B08F50', GOLDD = '#9D7A33', GOLDL = '#D7C397', CREAM = '#F3EBD6', BG = '#FAF9F6', MUTE = '#8A847A', SUB = '#4A5568', LINE = '#E6EAF0';
const fontCss = [400, 500, 600, 700].map((w) => `@font-face{font-family:L;font-weight:${w};src:url(http://x/ds/brand/fonts/TWKLausanne-${w}.woff2)}`).join('') + `@font-face{font-family:C;src:url(http://x/ds/brand/fonts/CanelaDeck-Regular-Trial.otf)}`;
const usd = (v) => '$' + Math.round(v).toLocaleString('en-US');
const k$ = (v) => '$' + (v >= 1e6 ? (v / 1e6).toFixed(2) + 'M' : Math.round(v / 1000) + 'k');
const pmt = (r, n, P) => { r /= 1200; return P * r / (1 - Math.pow(1 + r, -n)); };
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const NAME = Object.fromEntries(Object.entries(R.states).map(([k, v]) => [k, v.name]));
// tile grid map: [state, col, row]
const TILES = [['AK',0,0],['ME',10,0],['VT',9,1],['NH',10,1],['WA',0,2],['ID',1,2],['MT',2,2],['ND',3,2],['MN',4,2],['IL',5,2],['WI',6,2],['MI',7,2],['NY',8,2],['RI',9,2],['MA',10,2],['OR',0,3],['NV',1,3],['WY',2,3],['SD',3,3],['IA',4,3],['IN',5,3],['OH',6,3],['PA',7,3],['NJ',8,3],['CT',9,3],['CA',0,4],['UT',1,4],['CO',2,4],['NE',3,4],['MO',4,4],['KY',5,4],['WV',6,4],['VA',7,4],['MD',8,4],['DE',9,4],['AZ',1,5],['NM',2,5],['KS',3,5],['AR',4,5],['TN',5,5],['NC',6,5],['SC',7,5],['DC',8,5],['OK',3,6],['LA',4,6],['MS',5,6],['AL',6,6],['GA',7,6],['HI',0,7],['TX',3,7],['FL',8,7]];
const mix = (a, b, t) => { const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); const x = p(a), y = p(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const ramp = (t) => t < 0.5 ? mix('#ECEFF4', '#8C98AE', t * 2) : mix('#8C98AE', '#26334B', (t - 0.5) * 2);
function tileMap(val, fmt, o = {}) {
  const vs = Object.values(val), lo = Math.min(...vs), hi = Math.max(...vs), S = o.s || 88, G = 6;
  const cells = TILES.map(([st, c, r]) => { const t = (val[st] - lo) / (hi - lo); const bg = ramp(t), fg = t > 0.55 ? '#fff' : NAVY;
    return `<div style="position:absolute;left:${c * (S + G)}px;top:${r * (S + G)}px;width:${S}px;height:${S}px;border-radius:12px;background:${bg};color:${fg};display:flex;flex-direction:column;align-items:center;justify-content:center"><div style="font-size:21px;font-weight:600">${st}</div><div class="num" style="font-size:16px;margin-top:2px;opacity:.9">${fmt(val[st])}</div></div>`; }).join('');
  const steps = [0, .25, .5, .75, 1].map((t) => `<div style="flex:1;height:14px;background:${ramp(t)}"></div>`).join('');
  return `<div style="position:relative;width:${11 * (S + G) - G}px;height:${8 * (S + G) - G}px;margin:0 auto">${cells}</div>
  <div style="display:flex;align-items:center;gap:14px;margin:26px auto 0;width:520px;font-size:17px;color:${SUB}"><span class="num">${o.loT || fmt(lo)}</span><div style="flex:1;display:flex;border-radius:99px;overflow:hidden">${steps}</div><span class="num">${o.hiT || fmt(hi)}</span></div>`;
}
const logo = `<div style="font-size:36px;font-weight:600;letter-spacing:-.03em">loanrates<span style="color:${GOLDD}">.fyi</span></div>`;
function doc(W, body) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>${fontCss}*{box-sizing:border-box}body{margin:0;width:${W}px;background:${BG};color:${NAVY};font-family:L,sans-serif}
.t{font-family:C,Georgia,serif;font-weight:400;letter-spacing:-.01em}.e{font-size:20px;letter-spacing:.12em;text-transform:uppercase;color:${GOLDD};font-weight:500}
.card{background:#fff;border:1px solid ${LINE};border-radius:24px}.num{font-variant-numeric:tabular-nums}h2{font-family:C,Georgia,serif;font-weight:400;font-size:44px;margin:0 0 8px;letter-spacing:-.01em}.lede{font-size:22px;line-height:1.45;color:${SUB};margin:0 0 30px}</style></head><body><div id="wrap" style="padding:64px 72px 56px">${body}</div></body></html>`;
}
const tile = (big, l, o = {}) => `<div class="card" style="padding:28px 30px;${o.dark ? `background:${NAVY};color:#fff;border-color:${NAVY}` : o.gold ? `background:${CREAM};border-color:${CREAM}` : ''}"><div class="num" style="font-size:${o.size || 54}px;font-weight:600;letter-spacing:-.03em;line-height:1">${big}</div><div style="font-size:20px;line-height:1.38;margin-top:12px;color:${o.dark ? '#C9D1DE' : SUB}">${l}</div></div>`;
const head = (kick, title, dek) => `<div style="display:flex;justify-content:space-between;align-items:center">${logo}<div class="e">${kick}</div></div>
<div class="t" style="font-size:76px;line-height:1.05;margin:48px 0 0">${title}</div><div style="font-size:27px;line-height:1.42;color:${SUB};margin:22px 0 44px;max-width:960px">${dek}</div>`;
const foot = (src, url, cta) => `<div style="margin-top:48px;padding-top:30px;border-top:1px solid ${LINE};display:flex;justify-content:space-between;align-items:flex-end;gap:36px">
<div style="font-size:16px;line-height:1.5;color:${MUTE};max-width:640px">${src}</div><div style="text-align:right;flex-shrink:0"><div style="font-size:18px;color:${SUB};margin-bottom:10px">${cta}</div><div style="display:inline-block;background:${NAVY};color:#fff;border-radius:999px;padding:15px 26px;font-size:22px;font-weight:500">${url}</div></div></div>`;

// ---------- 1. mortgage bite ----------
const ST = Object.keys(H.S).map((st) => { const s = H.S[st].s; const p = pmt(s.rate[2], 360, s.amt); return { st, name: NAME[st], rate: s.rate[2], amt: s.amt, pv: s.pv, inc: s.inc * 1000, cost: s.cost, pay: p, share: p * 12 / (s.inc * 1000), n: s.n }; }).sort((a, b) => b.share - a.share);
const NAT = HM.national; const natPay = pmt(NAT.rate[2], 360, NAT.amt);
const natInc = (() => { const v = ST.map((x) => [x.inc, x.n]).sort((a, b) => a[0] - b[0]); const tot = v.reduce((t, x) => t + x[1], 0); let c = 0; for (const [i, n] of v) { c += n; if (c >= tot / 2) return i; } })(); // loan-weighted median of state medians (approximation, labelled as such)
const natShare = natPay * 12 / natInc;
const rowsM = ST.map((x, i) => { const w = x.share / ST[0].share * 100; return `<div style="display:grid;grid-template-columns:52px 250px 1fr 120px 130px;gap:18px;align-items:center;padding:11px 0;border-bottom:1px solid ${LINE}">
<div class="num" style="font-size:19px;color:${MUTE}">${i + 1}</div><div style="font-size:22px;font-weight:500">${x.name}</div>
<div style="display:flex;align-items:center;gap:14px"><div style="flex:1;height:20px;background:#EEF0F3;border-radius:99px;overflow:hidden"><div style="width:${w}%;height:100%;background:${ramp((x.share - ST[ST.length - 1].share) / (ST[0].share - ST[ST.length - 1].share))};border-radius:99px"></div></div><b class="num" style="font-size:22px;font-weight:600;width:62px;text-align:right">${(x.share * 100).toFixed(1)}%</b></div>
<div class="num" style="font-size:20px;text-align:right">${usd(x.pay)}</div><div class="num" style="font-size:20px;text-align:right;color:${SUB}">${k$(x.pv)}</div></div>`; }).join('');
const top = ST[0], bot = ST[ST.length - 1];
const M1 = doc(1200, head('2025 home buyers · every state', 'Where a new mortgage takes the biggest bite of your income', `What a typical 2025 home buyer in each state borrowed, at the rate they actually closed at, compared with what they earned. Built from ${(NAT.n / 1e6).toFixed(2)} million real 30-year fixed home loans, not advertised rates.`) + `
<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:18px;margin-bottom:56px">${tile((top.share * 100).toFixed(1) + '%', `${top.name}: the biggest bite. ${usd(top.pay)} a month on a ${k$(top.amt)} loan`, { dark: 1 })}${tile((natShare * 100).toFixed(1) + '%', `Typical US buyer: ${usd(natPay)} a month on a ${k$(NAT.amt)} loan at ${NAT.rate[2]}%`, { gold: 1 })}${tile((bot.share * 100).toFixed(1) + '%', `${bot.name}: the smallest bite. ${usd(bot.pay)} a month on a ${k$(bot.amt)} loan`)}</div>
<h2>The map</h2><p class="lede">Monthly principal and interest as a share of the typical buyer’s gross income. Darker means a bigger bite.</p>
${tileMap(Object.fromEntries(ST.map((x) => [x.st, x.share])), (v) => (v * 100).toFixed(1) + '%', { s: 90 })}
<div style="margin-top:64px"><h2>Every state, ranked</h2><p class="lede">Share of income · monthly payment (principal and interest) · typical home price</p>
<div style="display:grid;grid-template-columns:52px 250px 1fr 120px 130px;gap:18px;padding-bottom:12px;border-bottom:2px solid ${NAVY};font-size:15px;letter-spacing:.06em;text-transform:uppercase;color:${MUTE}"><div>#</div><div>State</div><div>Payment ÷ income</div><div style="text-align:right">Per month</div><div style="text-align:right">Home</div></div>${rowsM}</div>
<div class="card" style="margin-top:44px;padding:30px 34px;font-size:20px;line-height:1.5;color:${SUB}"><b style="color:${NAVY}">How to read this.</b> For each state we take the median loan amount, the median rate and the median buyer income on 2025 home-purchase loans, then compute the 30-year payment. Taxes, insurance and PMI come on top, so the full housing bill is bigger. The US figure uses the national median loan and rate against the loan-weighted middle of the state income medians.</div>
` + foot(`Source: CFPB Home Mortgage Disclosure Act (HMDA) 2025 public loan data, ${HM.snapshot}: home-purchase, 30-year fixed, conventional, first-lien, owner-occupied loans (${NAT.n.toLocaleString('en-US')} loans). Income as reported on the application. Analysis: loanrates.fyi.`, 'loanrates.fyi/mortgage-rates', 'Your state and county, with lender-by-lender rates'));

// ---------- 2. what people owe ----------
const S2 = Object.entries(R.states).map(([st, v]) => ({ st, ...v, other: Math.max(0, v.total - v.mortgage - v.auto - v.card - v.student) })).sort((a, b) => b.total - a.total);
const max2 = S2[0].total; const COLS = [['mortgage', NAVY, 'Mortgage'], ['auto', GOLD, 'Car loans'], ['student', SLATEC(), 'Student loans'], ['card', '#A4493D', 'Credit cards'], ['other', '#C9C2B4', 'Other']];
function SLATEC() { return '#6B7A95'; }
const legend = `<div style="display:flex;gap:26px;flex-wrap:wrap;font-size:18px;color:${SUB};margin-bottom:18px">${COLS.map(([, c, l]) => `<span style="display:inline-flex;align-items:center;gap:8px"><i style="width:16px;height:16px;border-radius:4px;background:${c};display:inline-block"></i>${l}</span>`).join('')}</div>`;
const rowsD = S2.map((x, i) => `<div style="display:grid;grid-template-columns:52px 250px 1fr 110px;gap:18px;align-items:center;padding:11px 0;border-bottom:1px solid ${LINE}">
<div class="num" style="font-size:19px;color:${MUTE}">${i + 1}</div><div style="font-size:22px;font-weight:500">${x.name}</div>
<div style="height:22px;display:flex;border-radius:6px;overflow:hidden;width:${x.total / max2 * 100}%">${COLS.map(([k, c]) => `<div style="width:${x[k] / x.total * 100}%;background:${c}"></div>`).join('')}</div>
<b class="num" style="font-size:22px;font-weight:600;text-align:right">${k$(x.total)}</b></div>`).join('');
const avg = (k) => { const v = S2.map((x) => x[k]).sort((a, b) => a - b); return v[25]; };
const hiCard = S2.slice().sort((a, b) => b.card - a.card)[0], hiStu = S2.slice().sort((a, b) => b.student - a.student)[0], hiAuto = S2.slice().sort((a, b) => b.auto - a.auto)[0];
const M2 = doc(1200, head('Household debt · every state', 'What the average person owes, state by state', `Debt per person with a credit file, split into mortgages, car loans, student loans and credit cards. The gap between the top and bottom state is more than ${Math.floor(S2[0].total / S2[S2.length - 1].total * 10) / 10}x.`) + `
<div style="display:grid;grid-template-columns:repeat(2,1fr);gap:18px;margin-bottom:56px">${tile(k$(S2[0].total), `${S2[0].name} owes the most per person, ${k$(S2[0].mortgage)} of it mortgage`, { dark: 1 })}${tile(k$(S2[S2.length - 1].total), `${S2[S2.length - 1].name} owes the least per person`)}${tile(usd(hiCard.card), `Highest credit card balance per person: ${hiCard.name}`, { gold: 1, size: 48 })}${tile(usd(hiAuto.auto), `Highest car loan balance per person: ${hiAuto.name}. Student loans peak in ${hiStu.name} (${usd(hiStu.student)})`, { size: 48 })}</div>
<h2>The map</h2><p class="lede">Total debt per person. Darker means more debt.</p>
${tileMap(Object.fromEntries(S2.map((x) => [x.st, x.total])), k$, { s: 90 })}
<div style="margin-top:64px"><h2>Every state, ranked</h2><p class="lede">What makes up the total, per person</p>${legend}
<div style="display:grid;grid-template-columns:52px 250px 1fr 110px;gap:18px;padding-bottom:12px;border-bottom:2px solid ${NAVY};font-size:15px;letter-spacing:.06em;text-transform:uppercase;color:${MUTE}"><div>#</div><div>State</div><div>Debt mix</div><div style="text-align:right">Total</div></div>${rowsD}</div>
<div class="card" style="margin-top:44px;padding:30px 34px;font-size:20px;line-height:1.5;color:${SUB}"><b style="color:${NAVY}">How to read this.</b> Balances are averages per person with a credit report, so they include people who owe nothing on a given loan type. Places with pricey homes rank high because of mortgages; car and card debt tell a different story, so the colors matter as much as the length of the bar.</div>
` + foot(`Source: ${R.stateSrc.debt[0]}. “Other” is the rest of the total (consumer finance and retail loans, HELOCs). Analysis: loanrates.fyi.`, 'loanrates.fyi/report', 'What each kind of loan costs, state by state'));


// ---------- standalone map cards (for map subreddits, Voronoi, X) ----------
const mapCard = (kick, title, dek, val, fmt, src, url, cta) => doc(1200, head(kick, title, dek).replace('font-size:76px', 'font-size:60px') + tileMap(val, fmt, { s: 90 }) + foot(src, url, cta));
const M3 = mapCard('2025 home buyers · every state', 'How much of a home buyer’s income goes to the mortgage, by state', 'Monthly principal and interest on the typical 2025 home loan, as a share of the typical buyer’s gross income.', Object.fromEntries(ST.map((x) => [x.st, x.share])), (v) => (v * 100).toFixed(1) + '%', `Source: CFPB HMDA 2025 public loan data (${NAT.n.toLocaleString('en-US')} home-purchase, 30-year fixed, conventional, owner-occupied loans): state median loan, rate and income. Analysis: loanrates.fyi.`, 'loanrates.fyi/infographics', 'Every state, ranked');
const M4 = mapCard('Household debt · every state', 'What the average person owes, by state', 'Total debt per person with a credit file: mortgages, car loans, student loans, credit cards and other.', Object.fromEntries(S2.map((x) => [x.st, x.total])), k$, `Source: ${R.stateSrc.debt[0]}. Analysis: loanrates.fyi.`, 'loanrates.fyi/infographics', 'Every state, ranked');

(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1200, height: 1000 }, deviceScaleFactor: 1 });
  let cur = ''; await p.route('**/*', (r) => { const u = new URL(r.request().url()); if (u.host !== 'x') return r.abort(); if (u.pathname === '/doc') return r.fulfill({ body: cur, contentType: 'text/html' }); return r.fulfill({ body: fs.readFileSync(SITE + u.pathname) }); });
  const out = [];
  for (const [id, html] of [['home-buyer-income-bite-by-state', M1], ['household-debt-by-state', M2], ['map-mortgage-bite-by-state', M3], ['map-household-debt-by-state', M4]]) {
    cur = html; await p.goto('http://x/doc', { waitUntil: 'load' }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(100);
    const h = await p.evaluate(() => document.getElementById('wrap').getBoundingClientRect().height);
    await p.setViewportSize({ width: 1200, height: Math.ceil(h) });
    await p.screenshot({ path: path.join(OUT, id + '.png'), fullPage: true });
    fs.writeFileSync(path.join(OUT, id + '.html'), html);
    out.push({ id, height: Math.ceil(h) });
  }
  fs.writeFileSync(path.join(OUT, 'facts.json'), JSON.stringify({ bite: { top: ST.slice(0, 5).map((x) => [x.name, +(x.share * 100).toFixed(1), Math.round(x.pay)]), bottom: ST.slice(-5).map((x) => [x.name, +(x.share * 100).toFixed(1), Math.round(x.pay)]), nat: { share: +(natShare * 100).toFixed(1), pay: Math.round(natPay), amt: NAT.amt, rate: NAT.rate[2], loans: NAT.n } }, debt: { top: S2.slice(0, 5).map((x) => [x.name, x.total]), bottom: S2.slice(-5).map((x) => [x.name, x.total]), hiCard: [hiCard.name, hiCard.card], hiAuto: [hiAuto.name, hiAuto.auto], hiStu: [hiStu.name, hiStu.student] }, out }, null, 1));
  console.log(out); await b.close();
})();

// HMDA lender detail for the /mortgage-lenders pages: refinance, 15-year, jumbo, FHA, VA and home equity rates,
// approval odds, denial reasons, points and down payments, for each lender and for the US as a whole.
// Runs in a browser tab open on https://ffiec.cfpb.gov/data-browser/ (the build machine can't reach ffiec.cfpb.gov).
// For each state it streams the public loan-level CSV of applications in YEAR that were originated (1), approved but not
// accepted (2) or denied (3), and keeps only summaries: no loan-level rows leave the browser.
//
// Every group uses a home the buyer lives in, one unit, site-built, not reverse, not for business, 1% < rate < 15%:
//   p30   buy,       conventional 30-year first lien (same loans as the rest of the site)
//   jum   the p30 loans above the conforming limit
//   r30   refinance, conventional 30-year first lien, no cash out      c30  the same with cash out
//   f15   conventional 15-year first lien, buying or refinancing
//   fha, va   buy, 30-year first lien                                  vr   VA 30-year refinance
//   hel   home equity line of credit (open-end), any lien              hl   home equity loan (closed-end second lien)
// Odds: ap/ar = [approved, denied] for first-lien closed-end applications to buy / to refinance (same home filters,
// conventional, FHA, VA and USDA). dr = main denial reason counts for the applications to buy.
//
// Output (source/programmatic/hmda-2025-lender-detail.json):
//   us, l[lei] = { g: { group: [n, p25, p50, p75 (thousandths), median amount/1000, median total loan costs/100] },
//                  lt: rate p50 by down payment [40%+, 20-40%, 10-20%, under 10%], dp: median down payment %*10,
//                  pt: [loans in p30 with discount points, median points in dollars/100], ap, ar, dr }
// To refresh: change YEAR, paste into the console of a Data Browser tab, `await runAll(leis)`, save window.__ld.out.
const YEAR = 2025;
const STATES = 'AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY'.split(' ');
const GROUPS = ['p30', 'jum', 'r30', 'c30', 'f15', 'fha', 'va', 'vr', 'hel', 'hl'];
const MIN = 30; // a group with fewer loans than this is dropped
const add = (m, k) => { m.set(k, (m.get(k) || 0) + 1); };
const size = (m) => { let n = 0; for (const v of m.values()) n += v; return n; };
function quant(m, p) { const n = size(m); if (!n) return null; let c = 0; const ks = [...m.keys()].sort((a, b) => a - b); for (const k of ks) { c += m.get(k); if (c >= p * n) return k; } return ks[ks.length - 1]; }
const fresh = () => ({ g: Object.fromEntries(GROUPS.map((k) => [k, { r: new Map(), a: new Map(), c: new Map() }])), lt: [new Map(), new Map(), new Map(), new Map()], dp: new Map(), pts: new Map(), ap: [0, 0], ar: [0, 0], dr: {} });
function summary(x) {
  const o = { g: {} };
  for (const k of GROUPS) { const G = x.g[k], n = size(G.r); if (n >= MIN) o.g[k] = [n, quant(G.r, 0.25), quant(G.r, 0.5), quant(G.r, 0.75), Math.round(quant(G.a, 0.5) / 1000), size(G.c) >= MIN ? quant(G.c, 0.5) : null]; }
  o.lt = x.lt.map((m) => (size(m) >= MIN ? quant(m, 0.5) : null)); o.dp = quant(x.dp, 0.5); if (o.dp != null) o.dp = 1000 - o.dp;
  const np = size(x.pts); o.pt = [np, np >= MIN ? quant(x.pts, 0.5) : null]; o.ap = x.ap; o.ar = x.ar; o.dr = x.dr; return o;
}
const T = (window.__ld = { us: fresh(), l: {}, done: [], rows: 0, bytes: 0, err: null, out: null });
async function runState(st, want) {
  const res = await fetch(`/v2/data-browser-api/view/csv?states=${st}&years=${YEAR}&actions_taken=1,2,3`);
  if (!res.ok) throw new Error(st + ' http ' + res.status);
  const rd = res.body.getReader(), dec = new TextDecoder();
  let buf = '', I = null;
  const row = (line) => {
    if (!line) return;
    if (!I) { I = {}; line.split(',').forEach((h, i) => (I[h] = i)); return; }
    const f = line.indexOf('"') < 0 ? line.split(',') : line.replace(/"[^"]*"/g, (q) => q.replace(/,/g, ';')).split(',');
    T.rows++;
    if (f[I.occupancy_type] !== '1' || f[I.total_units] !== '1' || f[I.construction_method] !== '1' || f[I.reverse_mortgage] === '1' || f[I.business_or_commercial_purpose] === '1') return;
    const act = f[I.action_taken], pur = f[I.loan_purpose], lt = f[I.loan_type], lien = f[I.lien_status], open = f[I['open-end_line_of_credit']] === '1', term = f[I.loan_term];
    const gs = [T.us]; if (want.has(f[I.lei])) gs.push(T.l[f[I.lei]] || (T.l[f[I.lei]] = fresh()));
    const refi = pur === '31' || pur === '32', buy = pur === '1';
    if (lien === '1' && !open && (buy || refi)) for (const x of gs) { x[buy ? 'ap' : 'ar'][act === '3' ? 1 : 0]++; if (buy && act === '3') { const d = f[I['denial_reason-1']]; x.dr[d] = (x.dr[d] || 0) + 1; } }
    if (act !== '1') return;
    const ir = parseFloat(f[I.interest_rate]); if (!(ir > 1 && ir < 15)) return;
    const r = Math.round(ir * 1000), amt = +f[I.loan_amount], cost = parseFloat(f[I.total_loan_costs]), ks = [];
    if (open) ks.push('hel');
    else if (lien === '2') { if (!buy) ks.push('hl'); }
    else if (lien === '1' && (buy || refi)) {
      if (lt === '1' && term === '180') ks.push('f15');
      if (term === '360') {
        if (lt === '1') { ks.push(buy ? 'p30' : pur === '31' ? 'r30' : 'c30'); if (buy && f[I.conforming_loan_limit] === 'NC') ks.push('jum'); }
        else if (lt === '2' && buy) ks.push('fha');
        else if (lt === '3') ks.push(buy ? 'va' : 'vr');
      }
    }
    for (const x of gs) for (const k of ks) {
      const G = x.g[k]; add(G.r, r); if (amt > 0) add(G.a, amt); if (cost >= 0) add(G.c, Math.round(cost / 100));
      if (k === 'p30') {
        const v = parseFloat(f[I.loan_to_value_ratio]); if (v > 0 && v <= 110) { add(x.dp, Math.min(1000, Math.round(v * 10))); add(x.lt[v <= 60 ? 0 : v <= 80 ? 1 : v <= 90 ? 2 : 3], r); }
        const p = parseFloat(f[I.discount_points]); if (p > 0) add(x.pts, Math.round(p / 100));
      }
    }
  };
  for (;;) { const { value, done } = await rd.read(); if (done) break; T.bytes += value.length; const parts = (buf + dec.decode(value, { stream: true })).split('\n'); buf = parts.pop(); for (const p of parts) row(p.replace(/\r$/, '')); }
  row(buf.replace(/\r$/, '')); T.done.push(st);
}
async function runAll(leis, only) {
  const want = new Set(leis), q = (only || STATES).filter((s) => !T.done.includes(s));
  try { await Promise.all([0, 1, 2].map(async () => { while (q.length) await runState(q.shift(), want); })); } catch (e) { T.err = String(e); throw e; }
  T.out = { year: YEAR, us: summary(T.us), l: Object.fromEntries(Object.entries(T.l).map(([k, v]) => [k, summary(v)])) };
  return T.out;
}

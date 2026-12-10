// HMDA aggregator for the /mortgage-rates and /mortgage-lenders pages.
// Runs in a browser tab open on https://ffiec.cfpb.gov/data-browser/ (this build machine can't reach ffiec.cfpb.gov).
// For each state it streams the public loan-level CSV for home-purchase loans originated in YEAR
// (actions_taken=1, loan_purposes=1) and keeps only summaries: no loan-level rows leave the browser.
//
// Rate statistics use 30-year fixed conventional first-lien loans for an owner-occupied, site-built, single-unit home
// (loan_type=1, lien_status=1, loan_term=360, occupancy_type=1, construction_method=1, total_units=1,
// not open-end, not reverse, not business purpose, 1% < interest_rate < 15%). FHA and VA medians use the same filters
// with loan_type 2 and 3. Medians and quartiles are exact at 0.001 percentage points (rates are binned in thousandths).
//
// Output (source/programmatic/hmda-2025-export.json), compact:
//   S[state].s  full state summary: n, all, types[1..4], jumbo, rate[p10,p25,p50,p75,p90], amt, pv, ltv, cost, inc, dti, fha, va, byLtv
//   S[state].c  counties with >= 100 such loans: [fips, n, all, conv, fha, va, usda, p25, p50, p75 (thousandths),
//               amt/1000, pv/1000, ltv*10, cost/100, income (thousands), fha p50, va p50, p50 by down payment a..d]
//   S[state].l  15 biggest lenders with >= 50 such loans: [names index, n, p25, p50, p75, cost/100, amt/1000]
//   names      [[lei, name]] from /v2/data-browser-api/view/filers
//   cn         county FIPS -> name, from the Data Browser's own county list
// National figures (hmda-2025-meta.json) come from a second pass that merges the rate histograms of every state.
//
// To refresh for a new year: change YEAR, paste this file into the console of a Data Browser tab, then
// `await runAll()` and save window.__hm.export.
const YEAR = 2025;
const STATES = 'AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY'.split(' ');

function add(m, k) { m.set(k, (m.get(k) || 0) + 1); }
function quantiles(m, ps) {
  let n = 0; for (const v of m.values()) n += v; if (!n) return null;
  const ks = [...m.keys()].sort((a, b) => a - b), out = []; let c = 0, i = 0;
  for (const p of ps) { const t = p * n; while (i < ks.length && c + m.get(ks[i]) < t) { c += m.get(ks[i]); i++; } out.push(ks[Math.min(i, ks.length - 1)]); }
  return out;
}
function group() { return { n: 0, all: 0, r: new Map(), amt: new Map(), pv: new Map(), ltv: new Map(), cost: new Map(), inc: new Map(), dti: {}, types: [0, 0, 0, 0, 0], fha: new Map(), va: new Map(), jumbo: 0, byLtv: { a: new Map(), b: new Map(), c: new Map(), d: new Map() } }; }
function summary(g) {
  const size = (h) => [...h.values()].reduce((a, b) => a + b, 0);
  const med = (h) => { const v = quantiles(h, [0.5]); return v ? v[0] : null; };
  const r = quantiles(g.r, [0.1, 0.25, 0.5, 0.75, 0.9]);
  const o = { n: g.n, all: g.all, types: g.types, jumbo: g.jumbo, amt: med(g.amt), pv: med(g.pv), cost: med(g.cost), inc: med(g.inc), dti: g.dti };
  if (r) o.rate = r.map((x) => x / 1000);
  const l = med(g.ltv); o.ltv = l == null ? null : l / 10;
  if (size(g.fha) >= 20) o.fha = med(g.fha) / 1000;
  if (size(g.va) >= 20) o.va = med(g.va) / 1000;
  o.byLtv = {}; for (const k of 'abcd') { const c = size(g.byLtv[k]); if (c >= 20) o.byLtv[k] = [med(g.byLtv[k]) / 1000, c]; }
  return o;
}
function split(line) {
  if (line.indexOf('"') < 0) return line.split(',');
  const out = []; let cur = '', q = false;
  for (const ch of line) { if (ch === '"') q = !q; else if (ch === ',' && !q) { out.push(cur); cur = ''; } else cur += ch; }
  out.push(cur); return out;
}
async function runState(st) {
  const res = await fetch(`/v2/data-browser-api/view/csv?states=${st}&years=${YEAR}&actions_taken=1&loan_purposes=1`);
  if (!res.ok) throw new Error('http ' + res.status);
  const rd = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let buf = '', hdr = null; const I = {}, S = group(), C = {}, L = {};
  const proc = (line) => {
    if (!line) return; const f = split(line);
    if (!hdr) { hdr = f; f.forEach((h, i) => (I[h] = i)); return; }
    const cty = f[I.county_code], lei = f[I.lei];
    const gs = [S]; if (/^\d{5}$/.test(cty)) gs.push(C[cty] || (C[cty] = group())); gs.push(L[lei] || (L[lei] = group()));
    const lt = +f[I.loan_type];
    for (const g of gs) { g.all++; if (lt >= 1 && lt <= 4) g.types[lt]++; }
    const ok = f[I.lien_status] === '1' && f[I.loan_term] === '360' && f[I.occupancy_type] === '1' && f[I['open-end_line_of_credit']] === '2' && f[I.reverse_mortgage] === '2' && f[I.business_or_commercial_purpose] === '2' && f[I.construction_method] === '1' && f[I.total_units] === '1';
    const ir = parseFloat(f[I.interest_rate]);
    if (!ok || !(ir > 1 && ir < 15)) return;
    const rk = Math.round(ir * 1000);
    if (lt === 2) { for (const g of gs) add(g.fha, rk); return; }
    if (lt === 3) { for (const g of gs) add(g.va, rk); return; }
    if (lt !== 1) return;
    const amt = +f[I.loan_amount], pv = +f[I.property_value], ltv = parseFloat(f[I.loan_to_value_ratio]), cost = parseFloat(f[I.total_loan_costs]), inc = parseFloat(f[I.income]), dti = f[I.debt_to_income_ratio];
    for (const g of gs) {
      g.n++; add(g.r, rk);
      if (amt > 0) add(g.amt, amt); if (pv > 0) add(g.pv, pv);
      if (ltv > 0 && ltv <= 110) { add(g.ltv, Math.round(ltv * 10)); add(g.byLtv[ltv <= 60 ? 'a' : ltv <= 80 ? 'b' : ltv <= 90 ? 'c' : 'd'], rk); }
      if (cost >= 0) add(g.cost, Math.round(cost / 100) * 100);
      if (inc > 0) add(g.inc, inc);
      if (dti && dti !== 'NA' && dti !== 'Exempt') g.dti[dti] = (g.dti[dti] || 0) + 1;
      if (f[I.conforming_loan_limit] === 'NC') g.jumbo++;
    }
  };
  for (;;) { const { value, done } = await rd.read(); if (done) break; buf += value; let i; while ((i = buf.indexOf('\n')) >= 0) { proc(buf.slice(0, i).replace(/\r$/, '')); buf = buf.slice(i + 1); } }
  proc(buf.replace(/\r$/, ''));
  const out = { st, state: summary(S), counties: {}, lenders: {} };
  for (const k in C) if (C[k].n >= 100) out.counties[k] = summary(C[k]);
  for (const k in L) if (L[k].n >= 50) out.lenders[k] = summary(L[k]);
  return out;
}
async function runAll() {
  const H = (window.__hm = { done: {} });
  for (const st of STATES) H.done[st] = await runState(st);
  H.filers = await fetch(`/v2/data-browser-api/view/filers?years=${YEAR}`).then((r) => r.json());
  return H;
}

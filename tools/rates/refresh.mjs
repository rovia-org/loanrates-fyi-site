// Reads each lender's published rate page and the official averages, and merges them into the last data.
// Used by fetch.mjs (writes data/rates.json) and by api/rates.mjs (the website's live rates, cached by Vercel).
// Rules: never make up a rate. A row we can't read, or that fails a sanity check, keeps its last good value and date;
// toSite() leaves rows off the site once they go STALE_DAYS without being confirmed.
import { cells, findRow, findText, asOfDate } from './extract.mjs';
import { SOURCES, BENCH_SERIES, MAX_MOVE, RANGE, STALE_DAYS } from './sources.mjs';

export async function refresh(prev, { timeout = 20000 } = {}) {
prev = prev || { rows: [], bench: [] };
const prevRow = new Map(prev.rows.map((r) => [r.key, r]));
const now = new Date();
const UA = 'Mozilla/5.0 (compatible; loanrates.fyi rate checker; +https://loanrates-fyi.vercel.app/rates)';
const ET = { timeZone: 'America/New_York' };
const day = (d) => d.toLocaleDateString('en-US', { ...ET, month: 'short', day: 'numeric', year: 'numeric' });
const isoDay = (d) => d.toLocaleDateString('en-CA', ET);
const pct = (n) => n.v.toFixed(Math.max(2, Math.min(3, n.dp ?? 2))) + '%';

async function get(url, accept = 'text/html,application/xhtml+xml') {
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), timeout);
  try {
    const r = await fetch(url, { headers: { 'User-Agent': UA, Accept: accept, 'Accept-Language': 'en-US,en;q=0.9' }, redirect: 'follow', signal: ctl.signal });
    return { status: r.status, text: r.ok ? await r.text() : '' };
  } catch (e) { return { status: 0, text: '', error: String(e.message || e) }; } finally { clearTimeout(t); }
}

// robots.txt: skip a page the site asks automated readers not to fetch.
const robotsCache = new Map();
async function allowed(url) {
  const u = new URL(url);
  if (!robotsCache.has(u.host)) {
    const r = await get(`${u.protocol}//${u.host}/robots.txt`, 'text/plain');
    const rules = []; let mine = false;
    for (const raw of (r.status === 200 ? r.text : '').split('\n')) {
      const line = raw.replace(/#.*/, '').trim(); const m = /^([a-z-]+)\s*:\s*(.*)$/i.exec(line); if (!m) continue;
      const k = m[1].toLowerCase(), v = m[2].trim();
      if (k === 'user-agent') mine = v === '*' || /loanrates/i.test(v);
      else if (mine && (k === 'disallow' || k === 'allow') && v) rules.push([k, v]);
    }
    robotsCache.set(u.host, rules);
  }
  const p = u.pathname + u.search; let best = null;
  for (const [k, v] of robotsCache.get(u.host)) {
    const re = new RegExp('^' + v.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\\\$$/, '$'));
    if (re.test(p) && (!best || v.length > best[1].length || (v.length === best[1].length && k === 'allow'))) best = [k, v];
  }
  return !best || best[0] === 'allow';
}

function shortName(l) { return l.replace(/ \(.*\)$/, '').replace(/ (Federal Credit Union|Credit Union|Investments)$/, '').replace(/^Digital Federal.*/, 'DCU'); }

const report = { run: now.toISOString(), sources: [], bench: [] };
const rows = [];
const pages = await Promise.all(SOURCES.map(async (s) => {
  if (!(await allowed(s.url))) return { status: 'skipped: robots.txt' };
  const r = await get(s.url);
  return { status: r.status === 200 ? 'ok' : `http ${r.status}${r.error ? ' ' + r.error : ''}`, text: r.status === 200 ? r.text : '' };
}));
for (const [si, s] of SOURCES.entries()) {
  const rep = { id: s.id, url: s.url, status: '', rows: {} };
  report.sources.push(rep);
  let cs = null;
  rep.status = pages[si].status;
  if (pages[si].text) cs = cells(pages[si].text);
  if (cs && cs.length < 30) { rep.status = 'page had almost no text (loaded by script?)'; cs = null; }
  const pageDate = cs ? asOfDate(cs) : null;
  for (const o of s.rows) {
    const key = `${s.id}/${o.id}`;
    const old = prevRow.get(key);
    let next = null, why = '';
    if (cs) {
      const hit = o.text ? findText(cs, o.text) : findRow(cs, { ...o, count: (o.take || ['apr']).length });
      if (!hit) why = 'row not found';
      else {
        const v = {}; (o.take || ['apr']).forEach((k, i) => { v[k] = hit.nums[i]; });
        const main = v.apr || v.rate; const [lo, hi] = RANGE[o.cat];
        if (!main) why = 'no rate in row';
        else if (o.term && (!v.term || v.term.v !== o.term)) why = `term ${v.term && v.term.v} is not ${o.term}`;
        else if ([v.rate, v.apr].some((n) => n && (n.v < lo || n.v > hi))) why = `value out of range ${lo}–${hi}`;
        else if (o.mono && hit.nums.some((n, i) => i && n.v + 0.001 < hit.nums[i - 1].v)) why = 'rates by term not in order (layout changed?)';
        else if (old && Math.abs(old.value - main.v) > MAX_MOVE[o.cat]) why = `moved ${(main.v - old.value).toFixed(2)} pts since last read; held for review`;
        else {
          const fees = v.points ? `${v.points.v.toFixed(v.points.dp || 3)} ${s.id.startsWith('nfcu') ? 'discount points' : 'points'}${o.fees ? '; ' + o.fees : ''}` : (o.fees || (o.cat === 'Investments' ? 'None' : 'None stated'));
          const range = main.hi ? `; range ${pct(main)}–${main.hi.toFixed(2)}%` : '';
          next = {
            key, cat: o.cat, lender: s.lender, channel: s.channel, loan: o.loan, type: o.type,
            rate: v.rate ? pct(v.rate) : '—', apr: v.apr ? pct(v.apr) : '—', fees, basis: o.basis + range,
            src: s.short || shortName(s.lender), url: s.url, checked: isoDay(now), value: main.v,
            pageDate: pageDate ? pageDate.toISOString().slice(0, 10) : undefined
          };
        }
      }
    } else why = rep.status;
    if (next) { rows.push(next); rep.rows[o.id] = old && old.value !== next.value ? `ok (was ${old.value})` : 'ok'; }
    else if (old) { rows.push(old); rep.rows[o.id] = `kept ${old.checked} value: ${why}`; }
    else rep.rows[o.id] = `missing: ${why}`;
  }
}
// Rows from the earlier hand-collected snapshot that no source above covers stay until they go stale.
for (const r of prev.rows) if (!rows.some((x) => x.key === r.key) && !SOURCES.some((s) => r.key.startsWith(s.id + '/'))) rows.push(r);

// Official averages (FRED CSV: observation_date,SERIES).
const bench = [];
const prevBench = new Map((prev.bench || []).map((b) => [b.key, b]));
const fred = await Promise.all(BENCH_SERIES.map((b) => get(`https://fred.stlouisfed.org/graph/fredgraph.csv?id=${b.series}`, 'text/csv')));
for (const [bi, b] of BENCH_SERIES.entries()) {
  const r = fred[bi];
  const last = r.status === 200 ? r.text.trim().split('\n').slice(1).map((l) => l.split(',')).filter((x) => x[1] && x[1] !== '.').pop() : null;
  const v = last ? parseFloat(last[1]) : NaN;
  if (last && v > 0 && v < 40) {
    const d = new Date(last[0] + 'T12:00:00Z');
    const ds = b.fmt === 'month' ? d.toLocaleDateString('en-US', { timeZone: 'UTC', month: 'short', year: 'numeric' }) : d.toLocaleDateString('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric', year: 'numeric' });
    bench.push({ key: b.key, label: b.label, value: v, src: b.src(ds), url: b.link || `https://fred.stlouisfed.org/series/${b.series}` });
    report.bench.push({ key: b.key, status: `ok ${last[0]} ${v}` });
  } else {
    if (prevBench.has(b.key)) bench.push(prevBench.get(b.key));
    report.bench.push({ key: b.key, status: `kept previous: http ${r.status}` });
  }
}
for (const b of prev.bench || []) if (!bench.some((x) => x.key === b.key)) bench.push(b);

const ORDER = ['Mortgage', 'HELOC', 'Auto', 'Personal', 'Investments', 'Student refi'];
rows.sort((a, b) => ORDER.indexOf(a.cat) - ORDER.indexOf(b.cat) || a.value - b.value);
const liveRows = report.sources.flatMap((s) => Object.values(s.rows)).filter((x) => x.startsWith('ok')).length;
// "Updated" on the site is the last time rates were actually read, not the last time the job ran.
const out = {
  updated: liveRows ? now.toISOString() : (prev.updated || now.toISOString()),
  asOf: liveRows ? now.toLocaleString('en-US', { ...ET, month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' }) + ' ET' : (prev.asOf || ''),
  rows, bench
};
return { out, report, liveRows };
}

// The shape the site logic uses (LROWS / BENCH arrays), leaving out rows not confirmed for STALE_DAYS.
export function toSite(d, nowMs = Date.now()) {
  const cutoff = nowMs - STALE_DAYS * 864e5;
  const fmt = (iso) => new Date(iso + 'T12:00:00Z').toLocaleDateString('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric', year: 'numeric' });
  const rows = d.rows.filter((r) => new Date(r.checked + 'T23:59:59Z').getTime() >= cutoff)
    .map((r) => [r.cat, r.lender, r.channel, r.loan, r.type, r.rate, r.apr, r.fees, r.basis, r.src, r.url, fmt(r.checked)]);
  const bench = (d.bench || []).map((b) => [b.key, b.label, b.value, b.src, b.url]);
  return { asOf: d.asOf, rows, bench };
}

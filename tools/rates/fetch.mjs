// Reads each lender's published rate page and the official averages, and writes data/rates.json.
// Usage: node tools/rates/fetch.mjs [data dir]   (default: data)
// Rules: never make up a rate. A row we can't read, or that fails a sanity check, keeps its last good value and date;
// build.mjs leaves rows off the site once they go STALE_DAYS without being confirmed.
import fs from 'node:fs';
import path from 'node:path';
import { cells, findRow, findText, asOfDate } from './extract.mjs';
import { SOURCES, BENCH_SERIES, MAX_MOVE, RANGE } from './sources.mjs';

const dir = process.argv[2] || 'data';
const file = path.join(dir, 'rates.json');
const prev = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : { rows: [], bench: [] };
const prevRow = new Map(prev.rows.map((r) => [r.key, r]));
const now = new Date();
const UA = 'Mozilla/5.0 (compatible; loanrates.fyi rate checker; +https://loanrates-fyi.vercel.app/rates)';
const ET = { timeZone: 'America/New_York' };
const day = (d) => d.toLocaleDateString('en-US', { ...ET, month: 'short', day: 'numeric', year: 'numeric' });
const isoDay = (d) => d.toLocaleDateString('en-CA', ET);
const pct = (n) => n.v.toFixed(Math.max(2, Math.min(3, n.dp ?? 2))) + '%';

async function get(url, accept = 'text/html,application/xhtml+xml') {
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 30000);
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
for (const s of SOURCES) {
  const rep = { id: s.id, url: s.url, status: '', rows: {} };
  report.sources.push(rep);
  let cs = null;
  if (!(await allowed(s.url))) rep.status = 'skipped: robots.txt';
  else {
    const r = await get(s.url);
    rep.status = r.status === 200 ? 'ok' : `http ${r.status}${r.error ? ' ' + r.error : ''}`;
    if (r.status === 200) cs = cells(r.text);
    if (cs && cs.length < 30) { rep.status = 'page had almost no text (loaded by script?)'; cs = null; }
  }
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
            src: shortName(s.lender), url: s.url, checked: isoDay(now), value: main.v,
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
for (const b of BENCH_SERIES) {
  const url = `https://fred.stlouisfed.org/graph/fredgraph.csv?id=${b.series}`;
  const r = await get(url, 'text/csv');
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
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(file, JSON.stringify(out, null, 1) + '\n');
fs.writeFileSync(path.join(dir, 'rates-report.json'), JSON.stringify(report, null, 1) + '\n');
console.log(`rates: ${liveRows} rows read live, ${rows.length} rows kept in total, ${bench.length} averages`);
for (const s of report.sources) console.log(`  ${s.id}: ${s.status}`, JSON.stringify(s.rows));

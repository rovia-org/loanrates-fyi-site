// Reads lenders' rate pages and writes data/rates.json and data/rates-report.json.
// Usage: node tools/rates/fetch.mjs [data dir]   (default: data)
import fs from 'node:fs';
import path from 'node:path';
import { refresh } from './refresh.mjs';

const dir = process.argv[2] || 'data';
const file = path.join(dir, 'rates.json');
const prev = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null;
const { out, report, liveRows } = await refresh(prev);
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(file, JSON.stringify(out, null, 1) + '\n');
fs.writeFileSync(path.join(dir, 'rates-report.json'), JSON.stringify(report, null, 1) + '\n');
console.log(`rates: ${liveRows} rows read live, ${out.rows.length} rows kept in total, ${out.bench.length} averages`);
for (const s of report.sources) console.log(`  ${s.id}: ${s.status}`, JSON.stringify(s.rows));

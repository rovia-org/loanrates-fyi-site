// Live lender rates for the Rates page. Vercel's CDN caches the answer for 3 hours, so lender pages are
// read at most a few times a day; between reads every visitor gets the cached copy.
// The last confirmed data (data/rates.json, built into the site) is the fallback for any row that can't be read.
import fs from 'node:fs';
import path from 'node:path';
import { refresh, toSite } from '../tools/rates/refresh.mjs';

export default async function handler(req, res) {
  const base = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data', 'rates.json'), 'utf8'));
  const { out, report } = await refresh(base, { timeout: 12000 });
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=10800, stale-while-revalidate=86400');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  const q = new URL(req.url, 'http://x').searchParams;
  res.status(200).send(JSON.stringify(q.has('report') ? report : toSite(out)));
}

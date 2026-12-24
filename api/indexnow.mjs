// Tells Bing and the other IndexNow search engines which pages changed. Bing's index also feeds Copilot.
// Vercel calls this once a day (crons in vercel.json). It reads the live sitemap and sends the pages whose
// <lastmod> falls in the last 3 days. /api/indexnow?since=2026-12-08 sends everything changed since that day.
// The key is public by design: IndexNow checks it against https://loanrates.fyi/<key>.txt (source/brand-root/).
const SITE = 'https://loanrates.fyi';
const KEY = 'b854fc46515bf69bf3cf163b93b4b4de';
const DAY = 864e5;

export default async function handler(req, res) {
  const since = new URL(req.url, 'http://x').searchParams.get('since');
  if (since !== null && (!/^20\d\d-\d\d-\d\d$/.test(since) || isNaN(Date.parse(since)))) return res.status(400).json({ error: 'since must look like 2026-12-08' });
  const from = since || new Date(Date.now() - 3 * DAY).toISOString().slice(0, 10);
  const map = await fetch(SITE + '/sitemap.xml');
  if (!map.ok) return res.status(502).json({ error: 'sitemap ' + map.status });
  const urlList = changedSince(await map.text(), from).slice(0, 10000); // IndexNow takes up to 10,000 per call
  let status = null;
  if (urlList.length) {
    const r = await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({ host: new URL(SITE).host, key: KEY, keyLocation: `${SITE}/${KEY}.txt`, urlList }),
    });
    status = r.status;
  }
  const ok = status === null || status === 200 || status === 202;
  // Repeat visits to the same address get the saved answer, so nobody can make us resend all day. The daily run is not cached.
  res.setHeader('Cache-Control', since && ok ? 'public, max-age=0, s-maxage=86400' : 'no-store');
  res.status(ok ? 200 : 502).json({ from, sent: urlList.length, indexnow: status });
}

export function changedSince(xml, from) {
  return xml.split('<url>').slice(1).map((u) => [(/<loc>([^<]+)<\/loc>/.exec(u) || [])[1], (/<lastmod>([^<]+)<\/lastmod>/.exec(u) || [])[1]])
    .filter(([loc, mod]) => loc && mod && mod.slice(0, 10) >= from).map(([loc]) => loc);
}

// Turns a lender's rate page into a flat list of text cells, then finds rate rows in it.
// No dependencies: the page is split at block and table-cell tags, so it works for <table> markup and for div layouts.

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', le: '≤', ge: '≥', reg: '®', trade: '™', dagger: '†', sup1: '¹', sup2: '²', sup3: '³', ast: '*' };
export function decode(s) {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+\d?);/gi, (m, e) => {
    if (e[0] === '#') return String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10));
    return ENT[e.toLowerCase()] ?? m;
  });
}

const BLOCK = 'td|th|tr|table|thead|tbody|caption|p|div|li|ul|ol|dt|dd|dl|h[1-6]|section|article|header|footer|nav|aside|main|br|hr|option|label|button|figcaption|summary|details';
export function cells(html) {
  let s = html
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(script|style|noscript|svg|template|iframe)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<sup\b[^>]*>[\s\S]*?<\/sup>/gi, '')
    .replace(new RegExp(`<\\/?(?:${BLOCK})\\b[^>]*>`, 'gi'), '\n')
    .replace(/<[^>]+>/g, '');
  s = decode(s).replace(/[   \t\r]+/g, ' ');
  return s.split('\n').map((x) => x.replace(/\s+/g, ' ').trim()).filter(Boolean);
}

// A cell that holds one rate: "6.750%", "as low as 5.24% APR", "5.380% (BM + 1.5%)", "0.750", "8.741".
const NUM = /^(?:(?:APRs?|rates?)\s*)?(?:as\s+low\s+as\s*:?\s*)?(\d{1,2}(?:\.\d{1,4})?)\s*%?\s*(?:APR\b.*|\(.*\)|[*†‡¹²³⁴⁵]+)?\s*$/i;
// A range: "3.75%–7.00%", "9.25% to 12.25% APR", "as low as 9.25% - 12.25%".
const RANGE = /^(?:as\s+low\s+as\s*)?(\d{1,2}\.\d{1,4})\s*%?\s*(?:-|–|—|to)\s*(\d{1,2}\.\d{1,4})\s*%?\s*(?:APR)?\s*[*†‡¹²³]*$/i;
const dp = (t) => (t.split('.')[1] || '').length;
export function num(cell) {
  let m = RANGE.exec(cell);
  if (m) return { v: parseFloat(m[1]), hi: parseFloat(m[2]), dp: dp(m[1]), dpHi: dp(m[2]) };
  m = NUM.exec(cell);
  if (m) return { v: parseFloat(m[1]), dp: dp(m[1]) };
  return null;
}

// Find a row: the cell matching `label` (after the section anchor `sec`, if given), then the numeric cells that follow it.
// opts: sec (RegExp), secEnd (RegExp: another section's heading), label (RegExp), nth (0-based, which label match after the anchor), span (cells to look through),
//       count (numbers wanted), stop (RegExp that ends the row), within (how far after the anchor the label may be)
// Cells that can sit inside a rate row without ending it.
const FILLER = /^(?:(?:base rate|benchmark|BM|prime)\b.*\d.*%|N\/?A|APRs?|as low as|[-–—*†]|see (?:lender|rates?)|variable|fixed)$/i;
export function findRow(cs, o) {
  const span = o.span ?? 8, within = o.within ?? 120, need = o.count ?? 1;
  let seen = 0;
  for (let i = 0; i < cs.length; i++) {
    if (!o.label.test(cs[i])) continue;
    if (o.sec) {
      // The row must sit under the section heading: the nearest heading above it, with no other section's heading in between.
      let ok = false;
      for (let j = i - 1; j >= 0 && j >= i - within; j--) {
        if (o.sec.test(cs[j])) { ok = true; break; }
        if (o.secEnd && o.secEnd.test(cs[j])) break;
      }
      if (!ok) continue;
    }
    const out = []; let gap = 0;
    for (let j = i + 1; j < cs.length && j <= i + span && out.length < need; j++) {
      if (o.stop && o.stop.test(cs[j])) break;
      if (o.label.test(cs[j])) break;
      const n = num(cs[j]);
      if (n) out.push(n);
      else if (!FILLER.test(cs[j]) && ++gap > (o.gap ?? 1)) break; // text that isn't part of a rate row: the row has ended

    }
    if (out.length >= need) { if (seen === (o.nth ?? 0)) return { at: i, label: cs[i], nums: out }; seen++; }
  }
  return null;
}

// A rate written inside a sentence: run a regex over the joined text; capture groups are the numbers.
export function findText(cs, re) {
  const m = re.exec(cs.join(' | '));
  return m ? { nums: m.slice(1).filter((x) => x != null).map((x) => ({ v: parseFloat(x), dp: dp(x) })) } : null;
}

const MON = 'Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec';
// "as of Dec 08, 2026", "Rates as of December 8, 2026", "effective 12/01/2026" -> Date (UTC) or null
export function asOfDate(cs, re) {
  const t = cs.join(' | ');
  const m = (re || new RegExp(`(?:as of|effective(?: date)?:?)\\s+(?:[A-Z][a-z]+day,\\s+)?((?:${MON})[a-z]*\\.?\\s+\\d{1,2},?\\s+\\d{4}|\\d{1,2}\\/\\d{1,2}\\/\\d{4})`, 'i')).exec(t);
  if (!m) return null;
  const d = new Date(m[1].replace(/\./g, '') + ' 12:00 UTC');
  return isNaN(d) ? null : d;
}

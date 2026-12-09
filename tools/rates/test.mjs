// Checks the page reader on small pages laid out like the lenders' real ones. Run: node tools/rates/test.mjs
import assert from 'node:assert/strict';
import { cells, findRow, findText, asOfDate, num } from './extract.mjs';
import { SOURCES } from './sources.mjs';
const src = (id) => SOURCES.find((s) => s.id === id);
const row = (sid, rid, html) => { const o = src(sid).rows.find((r) => r.id === rid); const cs = cells(html); return o.text ? findText(cs, o.text) : findRow(cs, { ...o, count: (o.take || ['apr']).length }); };

// Navy Federal mortgage: VA table first, then conventional; the nav menu also says "Conventional".
const nfcu = `<nav><a>Conventional Loans</a><a>VA Loans</a></nav><p>Rates as of Dec 08, 2026 ET</p>
<h3>VA Loans</h3><table><tr><th>Term</th><th>Interest Rate As Low As</th><th>Discount Points</th><th>APR As Low As</th></tr>
<tr><td>15 Year</td><td>6.000%</td><td>0.250</td><td>6.665%</td></tr><tr><td>30 Year</td><td>6.500%</td><td>0.500</td><td>6.944%</td></tr></table>
<h3>Conventional Fixed Rate</h3><table><tr><td>15 Year</td><td>6.125%</td><td>0.250</td><td>6.323%</td></tr><tr><td>15 Year Jumbo</td><td>6.625%</td><td>0.250</td><td>6.826%</td></tr>
<tr><td>30 Year</td><td>6.750%</td><td>0.750</td><td>6.924%</td></tr><tr><td>30 Year Jumbo</td><td>7.000%</td><td>0.750</td><td>7.176%</td></tr></table>
<table><tr><td>5/5 Conforming ARM</td><td>5.875%</td><td>0.250</td><td>6.532%</td></tr></table>`;
assert.deepEqual(row('nfcu-mortgage', 'm30', nfcu).nums.map((n) => n.v), [6.75, 0.75, 6.924]);
assert.deepEqual(row('nfcu-mortgage', 'm30j', nfcu).nums.map((n) => n.v), [7, 0.75, 7.176]);
assert.deepEqual(row('nfcu-mortgage', 'va30', nfcu).nums.map((n) => n.v), [6.5, 0.5, 6.944]);
assert.deepEqual(row('nfcu-mortgage', 'arm55', nfcu).nums.map((n) => n.v), [5.875, 0.25, 6.532]);
assert.equal(asOfDate(cells(nfcu)).toISOString().slice(0, 10), '2026-12-08');

// Alliant: term, APR, payment per $1,000 with no % signs; the same label on every personal loan row.
const alliant = `<table><tr><th>Term (months)</th><th>APR(%) (as low as)</th><th>Payment</th></tr><tr><td>New Vehicle Rate</td><td>60</td><td>5.391</td><td>19.05</td></tr></table>
<table><tr><td>Unsecured Rate</td><td>12</td><td>8.741</td><td>87.33</td></tr><tr><td>Unsecured Rate</td><td>24</td><td>9.741</td><td>46.03</td></tr><tr><td>Unsecured Rate</td><td>48</td><td>10.741</td><td>25.72</td></tr><tr><td>Unsecured Rate</td><td>60</td><td>11.741</td><td>22.11</td></tr></table>`;
assert.deepEqual(row('alliant', 'auto-new60', alliant).nums.map((n) => n.v), [60, 5.391]);
assert.deepEqual(row('alliant', 'pl24', alliant).nums.map((n) => n.v), [24, 9.741]);
assert.deepEqual(row('alliant', 'pl60', alliant).nums.map((n) => n.v), [60, 11.741]);

// Schwab: tier, "Base Rate + x%", effective rate.
const schwab = `<table><tr><td>$25,000–$49,999.99</td><td>Base Rate + 1.325%</td><td>11.575%</td></tr><tr><td>$100,000–$249,999.99</td><td>Base Rate + 0.325%</td><td>10.575%</td></tr></table>`;
assert.equal(row('schwab', 'mg25', schwab).nums[0].v, 11.575);
assert.equal(row('schwab', 'mg100', schwab).nums[0].v, 10.575);

// SECU: APR ranges in tables per vehicle age.
const secu = `<h4>New</h4><table><tr><td>36 mo</td><td>3.75% - 7.00%</td></tr><tr><td>60 mo</td><td>4.25% - 7.50%</td></tr></table>
<h4>Used, 0-5 years old</h4><table><tr><td>60 mo</td><td>5.00% - 9.00%</td></tr></table>`;
assert.deepEqual(row('secu', 'auto-new60', secu).nums[0], { v: 4.25, hi: 7.5, dp: 2, dpHi: 2 });
assert.equal(row('secu', 'auto-used60', secu).nums[0].v, 5);

// Connexus: the rate sits in a sentence.
assert.equal(row('connexus', 'pl', '<div><h3>Unsecured Loans</h3><p>Rates as low as 9.99% APR*</p></div>').nums[0].v, 9.99);
// IBKR: "5.380% (BM + 1.5%)"
assert.equal(num('5.380% (BM + 1.5%)').v, 5.38);
assert.equal(row('ibkr', 'mg0', '<table><tr><td>0 ≤ 100,000</td><td>5.380% (BM + 1.5%)</td></tr></table>').nums[0].v, 5.38);
// A row whose numbers are missing is not found rather than read from the next row.
assert.equal(row('golden1', 'auto-new', '<p>New Auto</p><p>View rates</p><p>Used Auto</p><p>5.49% APR</p>'), null);
console.log('rates reader: all checks passed');

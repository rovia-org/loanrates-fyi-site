// Search ad landing pages (/loan-against-equity, /margin-loans, /box-spread-loan and so on), one per ad group.
// Each one leads with cheaper interest, backs that with a dated rate table, and sends the visitor to Check my rate.
// They are kept out of search results (noindex) and the sitemap: the /blog guides are the pages meant to rank for these terms.
// Rates below are typed in from each firm's own page. After a Fed move, re-read the sources and update RATES and READ.
import fs from 'node:fs';
import path from 'node:path';
import { shell } from './static-pages.mjs';

const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const usd = (n) => '$' + Math.round(n).toLocaleString('en-US');
const pct = (n) => n.toFixed(3).replace(/0$/, '') + '%';
const READ = 'December 28, 2026';

// Yearly interest rates. Margin rates are [on $30,000, on $150,000, on $300,000], posted standard schedules.
const RATES = {
  margin: { Robinhood: [5.5, 5, 5], M1: [6.15, 6.15, 6.15], Fidelity: [11.825, 10.825, 10.575], 'Charles Schwab': [11.825, 10.825, 10.575], Vanguard: [12, 11, 10.5], 'E*TRADE': [12.45, 11.45, 10.95] },
  line: { Wealthfront: [5.22, 5.22], M1: [6.15, 6.15], Fidelity: [6.08, 7.28], 'Charles Schwab': [6.57, 8.57] },
  box: { '3 months': 4.61, '6 months': 4.81, '1 year': 5.01, '2 years': 5.1 },
};
const M = (b) => RATES.margin[b][1];
const BOX = RATES.box['1 year'];
const LOW = M('Robinhood'), HIGH = M('E*TRADE');
const LINE_LOW = RATES.line.Wealthfront[0], LINE_HIGH = RATES.line['Charles Schwab'][1];
const yr = (r, amt = 100000) => usd(amt * r / 100);

const SRC = {
  robinhood: ['Robinhood, margin rates (as of December 10, 2026)', 'https://robinhood.com/us/en/support/articles/margin-rates'],
  schwab: ['Charles Schwab, margin rates (last changed December 11, 2026)', 'https://www.schwab.com/margin/margin-rates-and-requirements'],
  fidelity: ['Fidelity, margin rates (effective December 11, 2026)', 'https://www.fidelity.com/trading/margin-loans/margin-rates'],
  vanguard: ['Vanguard, margin rates, standard schedule (base rate changed December 11, 2026)', 'https://investor.vanguard.com/client-benefits/margin'],
  etrade: ['E*TRADE, pricing and rates (effective December 14, 2026; read December 24)', 'https://us.etrade.com/what-we-offer/pricing-and-rates'],
  m1: ['M1, margin loans (as of December 10, 2026)', 'https://m1.com/borrow/margin-loans/'],
  wealthfront: ['Wealthfront, Portfolio Line of Credit (no date shown on the page)', 'https://www.wealthfront.com/portfolio-line-of-credit'],
  pal: ['Charles Schwab, Pledged Asset Line rates (as of December 21, 2026)', 'https://www.schwab.com/pledged-asset-line/rates'],
  sbloc: ['Fidelity, securities-backed line of credit (its published spreads plus the SOFR benchmark, 4.18% on December 18, 2026)', 'https://www.fidelity.com/lending/securities-backed-line-of-credit'],
  haven: ['Haven, box spread rates compared with Treasury yields (estimates for December 24, 2026; Haven sells box spread loans)', 'https://haven.finance/learn/box-spreads-vs-treasuries'],
  treasury: ['STQ Capital, US Treasury yields (December 24, 2026)', 'https://stqcap.com/box-spread-rates.html'],
  finra: ['FINRA, securities-backed lines of credit explained', 'https://www.finra.org/investors/insights/securities-backed-lines-credit'],
  sec: ['SEC Investor.gov, understanding margin accounts', 'https://www.investor.gov/introduction-investing/general-resources/news-alerts/alerts-bulletins/investor-bulletins-29'],
};
const S_MARGIN = ['robinhood', 'm1', 'fidelity', 'schwab', 'vanguard', 'etrade'];
const S_LINE = ['wealthfront', 'm1', 'sbloc', 'pal'];

const table = (caption, heads, rows, note) => `<div class="lp-t"><table class="t"><caption>${esc(caption)}</caption><thead><tr>${heads.map((h) => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead>
<tbody>${rows.map((r, i) => `<tr${i === 0 ? ' class="lo"' : ''}>${r.map((c, j) => j ? `<td>${esc(c)}</td>` : `<th scope="row">${esc(c)}</th>`).join('')}</tr>`).join('')}</tbody></table><p class="note">${note}</p></div>`;
const POSTED = `Standard posted rates, before any discount you negotiate. All can change. Read by ${READ}; sources are at the foot of the page.`;

const marginTable = () => table('A $150,000 margin loan for one year', ['Broker', 'Rate', 'Interest'],
  Object.keys(RATES.margin).map((b) => [b, pct(M(b)), yr(M(b), 150000)]), POSTED);
const sizeTable = () => table('Rate by loan size', ['Broker', '$30,000', '$150,000', '$300,000'],
  Object.entries(RATES.margin).map(([b, r]) => [b, ...r.map(pct)]), POSTED);
const range = (a, f) => a[0] === a[1] ? f(a[0]) : `${f(a[0])} to ${f(a[1])}`;
const lineTable = () => table('A $100,000 balance for one year', ['Provider', 'Rate', 'Interest'],
  Object.entries(RATES.line).map(([b, r]) => [b, range(r, pct), range(r, yr)]),
  `${POSTED} Bank lines price by size, so the smallest lines pay the highest rate. Wealthfront lends up to 30% of a portfolio.`);
const routes = () => table('Three ways to borrow $100,000 for one year', ['How you borrow', 'Rate', 'Interest'], [
  ['Margin loan at a broker', `${pct(LOW)} to ${pct(HIGH)}`, `${yr(LOW)} to ${yr(HIGH)}`],
  ['Portfolio line of credit', `${pct(LINE_LOW)} to ${pct(LINE_HIGH)}`, `${yr(LINE_LOW)} to ${yr(LINE_HIGH)}`],
  ['Box spread loan', `About ${pct(BOX)}`, `About ${yr(BOX)}`]],
  `Lowest and highest among the firms we compare. Margin and line rates can change at any time. The box spread rate is a market estimate for one year, before fees. Read by ${READ}; sources are at the foot of the page.`);
const boxVs = () => table('Borrow $100,000 for one year', ['Where', 'Rate', 'Cost'], [
  ['Box spread', `About ${pct(BOX)}`, `About ${yr(BOX)}`],
  ...['Robinhood', 'M1', 'Fidelity', 'Charles Schwab', 'Vanguard', 'E*TRADE'].map((b) => [`${b} margin`, pct(M(b)), yr(M(b))])],
  `The box rate is a market estimate for December 24, 2026, before fees, and is fixed for the year. Margin rates are standard posted rates and can change. Sources are at the foot of the page.`);
const boxTerms = () => table('Box spread rates by length of loan', ['Length', 'Estimated rate', 'Cost on $100,000'],
  Object.entries(RATES.box).map(([t, r]) => { const y = { '3 months': 0.25, '6 months': 0.5, '1 year': 1, '2 years': 2 }[t]; return [t, pct(r), usd(100000 * (Math.pow(1 + r / 100, y) - 1))]; }),
  'Market estimates for December 24, 2026, before fees. Cost is what you repay above the $100,000 you receive. The one-year US Treasury yield that day was 4.77%.');

const fall = (share) => Math.round((1 - share / 0.7) * 100) + '%';
const steps = (l) => `<ol class="lp-steps">${l.map(([a, b]) => `<li><b>${esc(a)}</b><span>${esc(b)}</span></li>`).join('')}</ol>`;
const RISK = 'If your investments fall far enough, the lender can ask you to repay part of the loan at once. If you can’t, it can sell your investments, sometimes without waiting for you. Borrow a small share of what you hold.';
// The plain facts of the loan, which Google's loan ad rules want in visible text: repayment period, highest APR, and a full-cost example.
const TOP_APR = 12.95; // E*TRADE, balances under $10,000: the highest posted rate among the firms compared
const T_OPEN = ['Time to repay', 'Margin loans and most credit lines have no set end date. You can repay any day. The lender can also ask for its money back at any time.'];
const T_BOX = ['Time to repay', 'You choose the date. Terms on this page run from 3 months to 2 years, and S&P 500 options are listed out to about 5 years.'];
const T_BOTH = ['Time to repay', 'Margin loans and most credit lines have no set end date, though the lender can ask for its money back at any time. With a box spread you choose a date, from 3 months to about 5 years away.'];
const A_MARGIN = ['Highest APR', `${pct(TOP_APR)}, the highest posted rate among the firms we compare (E*TRADE, for loans under $10,000).`];
const A_LINE = ['Highest APR', `${pct(LINE_HIGH)}, the highest published rate among the lines above (Schwab, $100,000 to under $250,000).`];
const A_BOX = ['Highest APR', `About ${pct(RATES.box['2 years'])}, the highest estimate above, before trading fees.`];
const example = (r, who) => ['Full cost, for example', `Borrow $100,000 for one year at ${pct(r)} (${who}). You pay ${yr(r)} in interest and repay ${usd(100000 * (1 + r / 100))} in total. Rates here can change during the year.`];
const X_BOX = ['Full cost, for example', `Borrow $100,000 for one year at about ${pct(BOX)}. You repay ${usd(100000 * (1 + BOX / 100))}, plus trading fees of about $3. That is a total cost of about ${usd(100000 * BOX / 100 + 3)}.`];
const Q = {
  tax: ['Do I pay tax when I borrow?', 'Borrowing isn’t a sale, so in the US it doesn’t trigger capital gains tax. You may owe tax later if investments are sold to repay the loan.'],
  ira: ['Can I use my IRA or 401(k)?', 'No. These loans use a regular taxable brokerage account. Pledging an IRA is treated as taking the money out.'],
  lender: ['Is loanrates.fyi a lender?', 'No. We compare what lenders and brokers publish. No lender pays to be listed here.'],
  check: ['What happens when I check my rate?', 'You enter your loan amount and rate, a few details about you and your email. We compare your rate with published ones and email you what we find. It’s free and takes about a minute.'],
  noloan: ['I don’t have a loan yet. Can I still check?', 'Yes. Use the amount you want to borrow and the rate your broker has quoted or posted for that size.'],
};

const PAGES = [
  { slug: 'loan-against-equity', facts: [T_BOTH, A_MARGIN, example(M('Fidelity'), 'Fidelity or Schwab margin')], name: 'Loan against equity', form: 'margin-loan', h1: 'Cheaper interest on a loan against equity',
    dek: `Borrow against the stocks and ETFs you own, without selling them. On $100,000, a year of interest runs from about ${yr(LOW)} to ${yr(HIGH)}, depending on where you borrow.`,
    desc: `Compare interest on a loan against your stocks and ETFs. Published rates run from about ${pct(LOW)} to ${pct(HIGH)}. See how yours compares.`,
    note: 'Equity here means shares and funds in a brokerage account, not your home.',
    h2: 'Same shares, very different interest', table: routes,
    body: `<h2>Why borrow instead of sell?</h2>
<p>Say you need $100,000 and your shares have doubled since you bought them. Half of what you sell is profit. At a 15% federal tax rate, that is <strong>$7,500 in tax</strong>, and you no longer own the shares if they rise.</p>
<p>Borrow instead and you keep the shares, with no sale to tax. You pay interest, and you carry the risk if the shares fall. That is why the interest rate matters so much.</p>`,
    faq: [['What is a loan against equity?', 'A loan secured by shares and funds you already own. You keep them, pay interest on what you borrow, and get them back free of the loan once you repay.'], Q.tax, Q.noloan, Q.lender],
    src: [...S_MARGIN, 'wealthfront', 'pal', 'haven', 'sec'], guide: ['How a loan against stocks works', '/blog/loan-against-stocks'] },

  { slug: 'portfolio-line-of-credit', facts: [T_OPEN, A_LINE, example(LINE_HIGH, 'Schwab’s Pledged Asset Line')], name: 'Portfolio line of credit', form: 'portfolio-line-of-credit', h1: 'Cheaper interest on a portfolio line of credit',
    dek: `Published rates run from ${pct(LINE_LOW)} to ${pct(LINE_HIGH)}. On a $100,000 balance, that gap is worth ${yr(LINE_HIGH - LINE_LOW)} a year.`,
    desc: `Portfolio line of credit rates from ${pct(LINE_LOW)} to ${pct(LINE_HIGH)}, side by side. See how your rate compares.`,
    h2: 'What each line costs', table: lineTable,
    body: `<h2>Two products share this name</h2>
<div class="lp-two"><div><b>From an online broker</b><p>Usually a margin loan. You can start with a portfolio of $2,000 to $25,000. No set payments, and interest is added to what you owe.</p></div>
<div><b>From a bank</b><p>A credit line secured by your investments. Schwab and Fidelity start at $100,000. You usually pay interest monthly, and you can’t use the money to buy more investments.</p></div></div>
<p>Many bank lines charge a benchmark rate plus a fixed extra. The extra is the lender’s part, so that is the number to compare and to ask about.</p>`,
    faq: [['What is a portfolio line of credit?', 'A credit line secured by your investments. You draw what you need, pay interest only on that amount, and repay when you like.'], ['Is the rate fixed?', 'Usually not. Most lines move with short-term interest rates. Some banks will fix the rate on a single draw.'], Q.ira, Q.check, Q.lender],
    src: [...S_LINE, 'finra'], guide: ['Portfolio lines of credit in full', '/blog/portfolio-line-of-credit'] },

  { slug: 'margin-loans', facts: [T_OPEN, A_MARGIN, example(M('Fidelity'), 'Fidelity or Schwab')], name: 'Margin loans', form: 'margin-loan', h1: 'Cheaper interest on margin loans',
    dek: `The same $150,000 margin loan costs ${yr(LOW, 150000)} a year at one large broker and ${yr(HIGH, 150000)} at another. Are you on the right side of that gap?`,
    desc: `Margin loan rates from ${pct(LOW)} to ${pct(HIGH)} on $150,000, broker by broker. See how your margin rate compares.`,
    h2: 'Margin rates, broker by broker', table: marginTable,
    body: `<h2>Three ways people cut their margin rate</h2>
${steps([['Ask your broker', 'Posted rates are often negotiable, more so on large balances. Bring a competitor’s rate.'], ['Move the account', 'A new broker can usually take over your shares and the loan together, with nothing sold.'], ['Know your number first', 'Your rate is in your broker’s app, under Margin or Balances. Check it before you call.']])}`,
    faq: [['How is margin interest charged?', 'It builds up daily on what you owe and is usually added to your balance once a month. There is no monthly bill, which is why it is easy to miss.'], ['Why are some brokers so much cheaper?', 'Each broker sets its own rate. The loan is backed by your shares either way, so a higher price doesn’t mean a safer loan.'], Q.noloan, Q.check, Q.lender],
    src: [...S_MARGIN, 'sec'], guide: ['Margin rates at 17 brokers', '/blog/margin-loan-rates'] },

  { slug: 'loan-against-portfolio', facts: [T_BOTH, A_MARGIN, example(M('Fidelity'), 'Fidelity or Schwab margin')], name: 'Loan against portfolio', form: 'margin-loan', h1: 'Cheaper interest on a loan against your portfolio',
    dek: `Raise cash and stay invested. A year of interest on $100,000 can cost ${yr(LOW)} or ${yr(HIGH)}. The portfolio is the same, only the lender changes.`,
    desc: `Borrow against your portfolio without selling. Compare published rates from about ${pct(LOW)} to ${pct(HIGH)} and see how yours measures up.`,
    h2: 'What it costs, three ways', table: routes,
    body: `<h2>How much is sensible to borrow?</h2>
<p>You can often borrow up to about half of a mixed portfolio. It is safer to stay well below that, because a smaller loan leaves more room for markets to fall.</p>
${table('How far your portfolio can fall before the lender steps in', ['You borrow', 'On $1 million', 'Room to fall'], [0.15, 0.3, 0.5].map((s) => [`${s * 100}% of it`, usd(1e6 * s), 'About ' + fall(s)]), 'Our calculation, for a lender that needs you to own at least 30% of the portfolio free of the loan. Some lenders ask for more.')}`,
    faq: [['Do I keep my dividends and growth?', 'Yes. The investments stay yours, so you keep the dividends and any rise in price. You also keep any losses.'], Q.tax, Q.ira, Q.noloan, Q.lender],
    src: [...S_MARGIN, 'wealthfront', 'pal', 'haven', 'finra'], guide: ['The full guide to borrowing against investments', '/blog/borrowing-against-investments'] },

  { slug: 'loan-against-investments', facts: [T_OPEN, A_MARGIN, example(M('Fidelity'), 'Fidelity or Schwab')], name: 'Loan against investments', form: 'margin-loan', h1: 'Cheaper interest on a loan against your investments',
    dek: `Your stocks, ETFs and funds can back a loan while you keep them. On $300,000, posted broker rates run from ${pct(RATES.margin.Robinhood[2])} to ${pct(RATES.margin['E*TRADE'][2])}. That gap is worth up to ${yr(RATES.margin['E*TRADE'][2] - RATES.margin.Robinhood[2], 300000)} a year.`,
    desc: `Compare interest on a loan against your investments by loan size, from ${pct(LOW)}. See how your rate compares.`,
    h2: 'Bigger loans usually get better rates', table: sizeTable,
    body: `<h2>What can back the loan?</h2>
<div class="lp-two"><div><b>Usually yes</b><p>Large company shares, broad ETFs, most mutual funds and bonds, held in a regular taxable account.</p></div>
<div><b>Usually no</b><p>IRAs and 401(k)s, very small companies, and shares you aren’t yet free to sell.</p></div></div>
<p>One big holding counts for less than a broad mix. Lenders see it as riskier, so they lend less against it.</p>`,
    faq: [['What can I use the money for?', 'With a margin loan, almost anything. With a bank credit line, almost anything except buying more investments.'], Q.tax, Q.noloan, Q.check, Q.lender],
    src: [...S_MARGIN, 'finra', 'sec'], guide: ['The full guide to borrowing against investments', '/blog/borrowing-against-investments'] },

  { slug: 'box-spread-lending', facts: [T_BOX, A_BOX, X_BOX], name: 'Box spread lending', form: 'margin-loan', h1: 'Cheaper interest with box spread lending',
    dek: `Large investors lend to you through the options market, at close to the rate the US government pays. In late December 2026 that was about ${pct(BOX)} for one year.`,
    desc: `Box spread lending cost about ${pct(BOX)} for one year in late December 2026. See how it works, the risks, and how your current rate compares.`,
    h2: 'What the market charges', table: boxTerms,
    body: `<h2>Who is lending to you?</h2>
${steps([['You sell a box', 'It is a set of four options on the S&P 500 index, placed as one order. The ups and downs of the four cancel out.'], ['An investor pays you cash today', 'You can withdraw it or use it. You make no monthly payments.'], ['You pay back a fixed amount', 'The amount and the date are set on day one, so the rate can’t change on you.']])}
<p>Investors compete to buy boxes because they work like a government bill: a fixed, safe return. That competition is what keeps the rate low.</p>`,
    risk: `${RISK} With a box there is one more: it must be set up correctly. Use index options that can’t be exercised early, such as those on the S&P 500 (SPX).`,
    faq: [['Is box spread lending legal and regulated?', 'Yes. The options trade on a regulated US exchange, and a central clearing house stands behind both sides.'], ['What do I need?', 'A taxable brokerage account with investments in it, margin turned on, and approval to trade option spreads.'], ['Can I repay early?', 'Yes, by buying the box back at that day’s price. That can cost a little more or less than you planned.'], Q.noloan, Q.lender],
    src: ['haven', 'treasury', 'sec'], guide: ['How a box spread works, step by step', '/blog/how-box-spreads-work'] },

  { slug: 'box-spread-loan', facts: [T_BOX, A_BOX, X_BOX], name: 'Box spread loan', form: 'margin-loan', h1: 'Cheaper interest with a box spread loan',
    dek: `Borrowing $100,000 for a year costs about ${yr(BOX)} with a box spread. The same loan on margin costs ${yr(M('Fidelity'))} at Fidelity or Schwab’s posted rate.`,
    desc: `A box spread loan cost about ${pct(BOX)} for one year in late December 2026, against ${pct(M('Fidelity'))} on margin at Fidelity or Schwab. Compare your rate.`,
    h2: 'Box spread or margin loan?', table: boxVs,
    body: `<h2>One loan, start to finish</h2>
${steps([['Today', 'You receive $100,000 in your brokerage account. Your investments stay where they are.'], ['During the year', 'Nothing to pay. The rate is fixed, whatever happens to interest rates.'], ['In one year', `You repay ${usd(100000 * (1 + BOX / 100))}. The extra ${yr(BOX)} is the whole cost, before small trading fees.`]])}
<h2>When it isn’t the cheaper choice</h2>
<p>If your broker already charges about 5%, a box saves you little. It is also a poor fit for a few weeks of borrowing, or if you may want to repay on any day you like. A margin loan is simpler there.</p>`,
    risk: `${RISK} With a box there is one more: it must be set up correctly. Use index options that can’t be exercised early, such as those on the S&P 500 (SPX).`,
    faq: [['What is a box spread loan?', 'A way to borrow through the options market instead of from a bank or broker. You get cash now and repay a fixed amount on a fixed date.'], ['Can I do it at my broker?', 'Fidelity, Schwab and Interactive Brokers customers do. You need margin and approval to trade option spreads, and rules differ by broker.'], Q.noloan, Q.check, Q.lender],
    src: ['haven', ...S_MARGIN], guide: ['The full box spread loan guide', '/blog/box-spread-loan'] },
];

const CSS = `.lp{padding-top:44px;padding-bottom:24px;max-width:1080px}.lp h1{font-size:clamp(36px,5.2vw,58px);line-height:1.05;margin:10px 0 16px;padding-bottom:3px}
.lp-hero{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:48px;align-items:center}.lp .dek{font-size:20px;color:#4A566B}
.lp-cta{display:inline-block;margin:26px 0 12px;font-size:18px;padding:15px 32px}.lp-sub{font-size:14.5px;line-height:1.5;color:#6B7280;margin:0}
.lp-calc h2{font-size:21px;font-weight:600;letter-spacing:-.01em;margin:0 0 16px}.lp-calc label{display:block;font-size:14.5px;color:#4A566B;margin-bottom:14px}
.lp-calc label span{display:flex;align-items:center;gap:6px;border:1px solid #CBD5E3;border-radius:12px;background:#fff;padding:0 14px;margin-top:6px}.lp-calc label span:focus-within{border-color:#9D7A33;outline:2px solid #E5D5AE}
.lp-calc input{border:0;outline:0;background:none;font:inherit;font-size:19px;font-weight:500;color:#26334B;padding:12px 0;width:100%;min-width:0}
.lp-calc dl{margin:4px 0 0}.lp-calc dl div{display:flex;justify-content:space-between;gap:14px;padding:11px 0;border-top:1px solid #F0EDE5;font-size:15.5px;line-height:1.4}.lp-calc dd{margin:0;font-weight:600;white-space:nowrap}
.lp-calc dl div.sv{background:#F7F1E1;border:0;border-radius:12px;padding:14px;font-size:17px;margin-top:4px}
.lp-body{max-width:760px;margin:0 auto}.lp-body h2{font-family:'CanelaDeck',Georgia,serif;font-weight:400;font-size:clamp(28px,3.6vw,36px);line-height:1.15;margin:60px 0 16px}
.lp-body p,.lp-body li{font-size:17px;line-height:1.65;color:#3D4A61}.lp-body p{margin:0 0 14px}
.lp-t{background:#fff;border:1px solid #E6EAF0;border-radius:20px;padding:22px 24px;margin:0 0 18px}.lp-t caption{text-align:left;font-weight:600;font-size:17px;padding-bottom:16px}
.lp-t table.t{font-size:16px}.lp-t table.t th{text-transform:none;letter-spacing:0;font-size:13.5px;color:#6B7280}.lp-t table.t tbody th{font-size:16px;color:#26334B;padding:13px 10px 13px 0;border-top:1px solid #F0EDE5}
.lp-t table.t td{padding:13px 0 13px 10px;font-variant-numeric:tabular-nums}.lp-t tr.lo th,.lp-t tr.lo td{font-weight:600!important}.lp-body .lp-t .note{font-size:13.5px;line-height:1.55;color:#6B7280;margin:14px 0 0}
.lp-two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin:0 0 18px}.lp-two>div{background:#fff;border:1px solid #E6EAF0;border-radius:16px;padding:18px 20px}.lp-two b{font-size:17px}.lp-two p{font-size:16px;margin:6px 0 0}
.lp-steps{list-style:none;margin:0 0 18px;padding:0;counter-reset:s}.lp-steps li{counter-increment:s;position:relative;padding:0 0 20px 50px}.lp-steps li::before{content:counter(s);position:absolute;left:0;top:0;width:34px;height:34px;border-radius:50%;background:#26334B;color:#fff;font-size:15px;font-weight:600;display:flex;align-items:center;justify-content:center}
.lp-steps b{display:block;color:#26334B}.lp-risk{background:#FBF1EE;border:1px solid #F0D6CE;border-radius:16px;padding:20px 22px;margin-top:44px}.lp-risk b{display:block;color:#A2482F;margin-bottom:6px;font-size:17px}.lp-body .lp-risk p{margin:0;font-size:16px}
.lp-facts{margin:0}.lp-facts div{display:grid;grid-template-columns:170px minmax(0,1fr);gap:16px;padding:14px 0;border-top:1px solid #E2DCCB;font-size:16px;line-height:1.6}.lp-facts dt{font-weight:600}.lp-facts dd{margin:0;color:#3D4A61}
.lp-faq details{border-top:1px solid #E2DCCB}.lp-faq summary{cursor:pointer;font-weight:600;font-size:17px;line-height:1.4;padding:16px 0}.lp-faq p{font-size:16px}
.lp .callout{margin-top:60px}.lp .callout .btn-gold{font-size:18px;padding:15px 32px}.lp .src{font-size:14px;line-height:1.6;padding-left:18px}.lp-body .src li{font-size:14px;line-height:1.6;word-break:break-word}.lp-more a{text-decoration:underline;text-decoration-color:#D7C397;text-underline-offset:3px}
.lp-body>.note{font-size:14px;line-height:1.6;color:#6B7280}
.lp-bar{display:none}
@media (max-width:860px){.lp-hero{grid-template-columns:minmax(0,1fr);gap:28px}}
@media (max-width:560px){.lp{padding-top:22px}.lp .dek{font-size:18px}.lp-cta{display:block;text-align:center;margin-top:20px}.lp-t{padding:18px 16px;border-radius:16px}.lp-t table.t,.lp-t table.t tbody th{font-size:14.5px}.lp-t table.t th{font-size:12.5px}.lp-t table.t td{padding-left:6px}
.lp-two{grid-template-columns:minmax(0,1fr)}.lp-facts div{grid-template-columns:minmax(0,1fr);gap:4px}.lp-body h2{margin-top:46px}.lp .callout .btn-gold{display:block;width:100%;text-align:center}
.lp-bar{display:block;position:fixed;left:0;right:0;bottom:0;z-index:20;padding:10px 16px calc(10px + env(safe-area-inset-bottom));background:#FAF9F6;border-top:1px solid #E2DCCB;transform:translateY(110%);visibility:hidden;transition:transform .2s,visibility .2s}.lp-bar.on{transform:none;visibility:visible}.lp-bar .btn-gold{display:block;text-align:center;font-size:17px;padding:14px}
footer{padding-bottom:110px}}
@media (prefers-reduced-motion:reduce){.lp-bar{transition:none}}`;

// The cheapest published rate the calculator compares with. Robinhood prices the whole balance by its size.
const LOWEST = {
  'margin-loan': { label: 'At Robinhood’s posted rate', tiers: [[50000, 5.5], [100000, 5.3], [1e6, 5], [1e7, 4.75], [5e7, 4.7], [null, 4.45]] },
  'portfolio-line-of-credit': { label: 'At Wealthfront’s posted rate', tiers: [[null, LINE_LOW]] },
  box: { label: 'At the one-year box spread rate', tiers: [[null, BOX]] },
};
const lowRate = (l, amt) => l.tiers.find(([max]) => max === null || amt < max)[1];

function page(p) {
  const url = '/' + p.slug, cta = '/check/' + p.form;
  const low = p.slug.startsWith('box') ? LOWEST.box : LOWEST[p.form];
  const amt = 100000, rate = p.form === 'portfolio-line-of-credit' ? LINE_HIGH : M('Fidelity'), lr = lowRate(low, amt);
  return { url, title: p.h1 + ' | loanrates.fyi', desc: p.desc, robots: 'noindex, follow', css: CSS, cls: 'lp', cta,
    main: `<div class="lp-hero"><div><div class="eyebrow">${esc(p.name)}</div>
<h1>${esc(p.h1)}</h1>
<p class="dek">${esc(p.dek)}</p>
<a class="btn-gold lp-cta" href="${cta}">Check my rate</a>
<p class="lp-sub">Free, about a minute. ${esc(p.note || 'We’re not a lender, and no lender pays to be listed.')}</p></div>
<form class="card lp-calc" onsubmit="return false"><h2>What could a lower rate save you?</h2>
<label for="lp-a">Amount you borrow<span>$<input id="lp-a" type="text" inputmode="numeric" autocomplete="off" value="${amt.toLocaleString('en-US')}"></span></label>
<label for="lp-r">Your interest rate<span><input id="lp-r" type="text" inputmode="decimal" autocomplete="off" value="${rate}">%</span></label>
<dl aria-live="polite"><div><dt>Your interest for one year</dt><dd id="lp-y">${yr(rate, amt)}</dd></div>
<div><dt>${low.label}, <span id="lp-lr">${pct(lr)}</span></dt><dd id="lp-l">${yr(lr, amt)}</dd></div>
<div class="sv"><dt>Difference</dt><dd id="lp-d">${yr(rate - lr, amt)} a year</dd></div></dl></form></div>
<div class="lp-body">
<h2>${esc(p.h2)}</h2>
${p.table()}
${p.body}
<h2>The loan in plain facts</h2>
<dl class="lp-facts">${p.facts.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>
<div class="lp-risk"><b>The risk to understand first</b><p>${esc(p.risk || RISK)}</p></div>
<h2>Common questions</h2>
<div class="lp-faq">${p.faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div>
</div>
<div class="callout"><div><h2 class="serif">Is your rate a good one?</h2><p>See how it compares with what others publish. Free, about a minute.</p></div><a class="btn-gold" href="${cta}">Check my rate</a></div>
<div class="lp-body"><p class="lp-more" style="margin-top:36px">Want the detail first? Read <a href="${p.guide[1]}">${esc(p.guide[0])}</a>.</p>
<h2 style="font-size:24px;margin-top:36px">Where these rates come from</h2>
<ul class="src">${p.src.map((k) => `<li><a href="${SRC[k][1]}" rel="noopener nofollow">${esc(SRC[k][0])}</a></li>`).join('')}</ul>
<p class="note">Rates checked by ${READ}. Interest is simple interest for one year on a balance that doesn’t change. Your own rate depends on the lender, the loan size and what you hold. This is general information, not advice or a loan offer.</p></div>
<div class="lp-bar"><a class="btn-gold" href="${cta}">Check my rate</a></div>
<script>(function(){var T=${JSON.stringify(low.tiers)},$=function(i){return document.getElementById(i)},a=$('lp-a'),r=$('lp-r');
function n(e){return parseFloat(e.value.replace(/[^0-9.]/g,''))}function u(x){return '$'+Math.round(x).toLocaleString('en-US')}
function run(){var A=n(a),R=n(r);if(!isFinite(A)||!isFinite(R))return;var l=T.filter(function(t){return t[0]===null||A<t[0]})[0][1],d=A*(R-l)/100;
$('lp-y').textContent=u(A*R/100);$('lp-lr').textContent=l.toFixed(3).replace(/0$/,'')+'%';$('lp-l').textContent=u(A*l/100);$('lp-d').textContent=Math.round(d)>0?u(d)+' a year':'You’re already at or below it'}
a.addEventListener('input',run);r.addEventListener('input',run);a.addEventListener('blur',function(){var A=n(a);if(isFinite(A))a.value=A.toLocaleString('en-US')});run();
var b=document.querySelector('.lp-bar'),c=document.querySelector('.lp-cta');if(window.IntersectionObserver)new IntersectionObserver(function(e){b.classList.toggle('on',!e[0].isIntersecting&&e[0].boundingClientRect.top<0)}).observe(c)})();</script>` };
}

export function buildLandingPages(out, head, body) {
  for (const p of PAGES) fs.writeFileSync(path.join(out, p.slug + '.html'), shell(page(p), head, body));
  return PAGES.length;
}

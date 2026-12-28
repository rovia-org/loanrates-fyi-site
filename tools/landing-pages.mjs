// Search ad landing pages (/loan-against-equity, /margin-loans, /box-spread-loan and so on), one per ad group.
// Each one leads with cheaper interest, backs that with a dated rate table, and has its own short form in the hero
// (amount, portfolio size, email, optional phone). It is separate from Check my rate on purpose: fewer questions, for ad visitors.
// They are kept out of search results (noindex) and the sitemap: the /blog guides are the pages meant to rank for these terms.
// Rates below are typed in from each firm's own page. After a Fed move, re-read the sources and update RATES and READ.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { shell } from './static-pages.mjs';

// Hero scenes, drawn by tools/landing-scenes.py.
const SCENES = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'source', 'landing');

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

// The rate these pages lead with, at Rovia's request (December 28, 2026). It is copied from their own offer page, which dates it December 4, 2026.
// net: yearly cost after tax savings on the 4-year term. gross: the box spread rate before any tax effect, lowest and highest.
const OFFER = { net: 2.82, gross: [5.2, 5.37], asOf: 'December 4, 2026', months: 44, pay: 2578, last: 419, total: 113857 };
// Yearly rate that turns those monthly payments back into the $100,000 received.
const OFFER_APR = (() => {
  let lo = 0, hi = 0.5;
  for (let i = 0; i < 60; i++) {
    const r = (lo + hi) / 2;
    let v = OFFER.last / (1 + r / 12) ** (OFFER.months + 1);
    for (let k = 1; k <= OFFER.months; k++) v += OFFER.pay / (1 + r / 12) ** k;
    if (v > 100000) lo = r; else hi = r;
  }
  return (lo * 100).toFixed(1) + '%';
})();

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
const T_OPEN = ['Repaying other loans', 'Margin loans and most credit lines have no set end date. You can repay any day. The lender can also ask for its money back at any time.'];
const T_BOX = ['Time to repay', 'You choose the date. Terms on this page run from 3 months to 2 years, and S&P 500 options are listed out to about 5 years.'];
const T_BOTH = ['Repaying other loans', 'Margin loans and most credit lines have no set end date, though the lender can ask for its money back at any time. With a box spread you choose a date, from 3 months to about 5 years away.'];
const A_MARGIN = ['Highest APR we list', `${pct(TOP_APR)}, the highest posted rate among the firms we compare (E*TRADE, for loans under $10,000).`];
const A_LINE = ['Highest APR we list', `${pct(LINE_HIGH)}, the highest published rate among the lines above (Schwab, $100,000 to under $250,000).`];
const A_BOX = ['Highest APR we list', `About ${OFFER_APR}, for the monthly payments above, before tax savings.`];
const F_OFFER = [
  [`What ${pct(OFFER.net)} means`, `An estimate of the yearly cost of a 4-year box spread loan after tax savings, for someone who pays the top 37% federal tax rate. It counts what your monthly payments earn while invested, assumed to be 3.9% a year. It is not an APR. Before tax savings, the box spread rate is ${pct(OFFER.gross[0])} to ${pct(OFFER.gross[1])}. Rates are as of ${OFFER.asOf}. Yours is set on the day you borrow.`],
  ['What you would pay', `Receive $100,000 and repay monthly: ${OFFER.months} payments of ${usd(OFFER.pay)} and one of ${usd(OFFER.last)}, about ${usd(OFFER.total)} in total. Before tax savings, that works out to an APR of about ${OFFER_APR}.`],
  ['Who is behind it', 'The estimate comes from a registered investment adviser connected to loanrates.fyi. It arranges the loan in a brokerage account in your name. The other rates on this page are what each firm publishes.'],
];
const example = (r, who) => ['Another loan, for example', `Borrow $100,000 for one year at ${pct(r)} (${who}). You pay ${yr(r)} in interest and repay ${usd(100000 * (1 + r / 100))} in total. Rates here can change during the year.`];
const X_BOX = ['Another loan, for example', `Borrow $100,000 for one year at about ${pct(BOX)}. You repay ${usd(100000 * (1 + BOX / 100))}, plus trading fees of about $3. That is a total cost of about ${usd(100000 * BOX / 100 + 3)}.`];
const Q = {
  tax: ['Do I pay tax when I borrow?', 'Borrowing isn’t a sale, so in the US it doesn’t trigger capital gains tax. You may owe tax later if investments are sold to repay the loan.'],
  ira: ['Can I use my IRA or 401(k)?', 'No. These loans use a regular taxable brokerage account. Pledging an IRA is treated as taking the money out.'],
  lender: ['Is loanrates.fyi a lender?', `No. We compare what lenders and brokers publish. The ${pct(OFFER.net)} estimate comes from a registered investment adviser connected to us, so weigh it against the other rates here.`],
  check: ['What happens when I check my rate?', 'You tell us how much you want to borrow, roughly what your investments are worth, and your email. We work out what you could pay and email it to you. It’s free, takes under a minute and doesn’t touch your credit score.'],
  noloan: ['Do I need to have a loan already?', 'No. You can check whether you want a new loan or a better rate on one you have.'],
};

const PAGES = [
  { slug: 'loan-against-equity', facts: [T_BOTH, A_MARGIN, example(M('Fidelity'), 'Fidelity or Schwab margin')], name: 'Loan against equity', form: 'margin-loan', h1: 'Cheaper interest on a loan against equity',
    dek: 'Borrow against the stocks and ETFs you own, without selling them.',
    versus: ['Margin loan', M('Fidelity'), 'Fidelity or Schwab'],
    desc: `Compare interest on a loan against your stocks and ETFs. Published rates run from about ${pct(LOW)} to ${pct(HIGH)}. See how yours compares.`,
    note: 'Equity here means shares and funds in a brokerage account, not your home.',
    h2: 'Same shares, very different interest', table: routes,
    body: `<h2>Why borrow instead of sell?</h2>
<p>Say you need $100,000 and your shares have doubled since you bought them. Half of what you sell is profit. At a 15% federal tax rate, that is <strong>$7,500 in tax</strong>, and you no longer own the shares if they rise.</p>
<p>Borrow instead and you keep the shares, with no sale to tax. You pay interest, and you carry the risk if the shares fall. That is why the interest rate matters so much.</p>`,
    faq: [['What is a loan against equity?', 'A loan secured by shares and funds you already own. You keep them, pay interest on what you borrow, and get them back free of the loan once you repay.'], Q.tax, Q.noloan, Q.lender],
    src: [...S_MARGIN, 'wealthfront', 'pal', 'haven', 'sec'], guide: ['How a loan against stocks works', '/blog/loan-against-stocks'] },

  { slug: 'portfolio-line-of-credit', facts: [T_OPEN, A_LINE, example(LINE_HIGH, 'Schwab’s Pledged Asset Line')], name: 'Portfolio line of credit', form: 'portfolio-line-of-credit', h1: 'Cheaper interest on a portfolio line of credit',
    dek: 'Draw cash against your portfolio and keep every share’s upside.',
    versus: ['Portfolio line of credit', LINE_HIGH, 'Schwab, smallest line'],
    desc: `Portfolio line of credit rates from ${pct(LINE_LOW)} to ${pct(LINE_HIGH)}, side by side. See how your rate compares.`,
    h2: 'What each line costs', table: lineTable,
    body: `<h2>Two products share this name</h2>
<div class="lp-two"><div><b>From an online broker</b><p>Usually a margin loan. You can start with a portfolio of $2,000 to $25,000. No set payments, and interest is added to what you owe.</p></div>
<div><b>From a bank</b><p>A credit line secured by your investments. Schwab and Fidelity start at $100,000. You usually pay interest monthly, and you can’t use the money to buy more investments.</p></div></div>
<p>Many bank lines charge a benchmark rate plus a fixed extra. The extra is the lender’s part, so that is the number to compare and to ask about.</p>`,
    faq: [['What is a portfolio line of credit?', 'A credit line secured by your investments. You draw what you need, pay interest only on that amount, and repay when you like.'], ['Is the rate fixed?', 'Usually not. Most lines move with short-term interest rates. Some banks will fix the rate on a single draw.'], Q.ira, Q.check, Q.lender],
    src: [...S_LINE, 'finra'], guide: ['Portfolio lines of credit in full', '/blog/portfolio-line-of-credit'] },

  { slug: 'margin-loans', facts: [T_OPEN, A_MARGIN, example(M('Fidelity'), 'Fidelity or Schwab')], name: 'Margin loans', form: 'margin-loan', h1: 'Cheaper interest on margin loans',
    dek: 'Get the cash a margin loan gives you, at a rate fixed from day one.',
    versus: ['Margin loan', M('Fidelity'), 'Fidelity or Schwab'],
    desc: `Margin loan rates from ${pct(LOW)} to ${pct(HIGH)} on $150,000, broker by broker. See how your margin rate compares.`,
    h2: 'Margin rates, broker by broker', table: marginTable,
    body: `<h2>Why can it cost less?</h2>
${steps([['Investors lend, not your broker', 'They compete to lend through the options market, so the rate stays close to what the US government pays.'], ['The rate is fixed', 'Margin rates can change on any day. This one is set when you borrow.'], ['There can be a tax saving', 'In the US the cost usually counts as an investment loss, which can lower your tax. How much depends on you.']])}`,
    faq: [['How is margin interest charged?', 'It builds up daily on what you owe and is usually added to your balance once a month. There is no monthly bill, which is why it is easy to miss.'], ['Why are some brokers so much cheaper?', 'Each broker sets its own rate. The loan is backed by your shares either way, so a higher price doesn’t mean a safer loan.'], Q.noloan, Q.check, Q.lender],
    src: [...S_MARGIN, 'sec'], guide: ['Margin rates at 17 brokers', '/blog/margin-loan-rates'] },

  { slug: 'loan-against-portfolio', facts: [T_BOTH, A_MARGIN, example(M('Fidelity'), 'Fidelity or Schwab margin')], name: 'Loan against portfolio', form: 'margin-loan', h1: 'Cheaper interest on a loan against your portfolio',
    dek: 'Raise cash and stay invested. Your portfolio keeps working for you.',
    versus: ['Margin loan', M('Fidelity'), 'Fidelity or Schwab'],
    desc: `Borrow against your portfolio without selling. Compare published rates from about ${pct(LOW)} to ${pct(HIGH)} and see how yours measures up.`,
    h2: 'What it costs, three ways', table: routes,
    body: `<h2>How much is sensible to borrow?</h2>
<p>You can often borrow up to about half of a mixed portfolio. It is safer to stay well below that, because a smaller loan leaves more room for markets to fall.</p>
${table('How far your portfolio can fall before the lender steps in', ['You borrow', 'On $1 million', 'Room to fall'], [0.15, 0.3, 0.5].map((s) => [`${s * 100}% of it`, usd(1e6 * s), 'About ' + fall(s)]), 'Our calculation, for a lender that needs you to own at least 30% of the portfolio free of the loan. Some lenders ask for more.')}`,
    faq: [['Do I keep my dividends and growth?', 'Yes. The investments stay yours, so you keep the dividends and any rise in price. You also keep any losses.'], Q.tax, Q.ira, Q.noloan, Q.lender],
    src: [...S_MARGIN, 'wealthfront', 'pal', 'haven', 'finra'], guide: ['The full guide to borrowing against investments', '/blog/borrowing-against-investments'] },

  { slug: 'loan-against-investments', facts: [T_OPEN, A_MARGIN, example(M('Fidelity'), 'Fidelity or Schwab')], name: 'Loan against investments', form: 'margin-loan', h1: 'Cheaper interest on a loan against your investments',
    dek: 'Your stocks, ETFs and funds back the loan, and you keep them.',
    versus: ['Margin loan', RATES.margin.Fidelity[2], 'Fidelity or Schwab, $300,000'],
    desc: `Compare interest on a loan against your investments by loan size, from ${pct(LOW)}. See how your rate compares.`,
    h2: 'Bigger loans usually get better rates', table: sizeTable,
    body: `<h2>What can back the loan?</h2>
<div class="lp-two"><div><b>Usually yes</b><p>Large company shares, broad ETFs, most mutual funds and bonds, held in a regular taxable account.</p></div>
<div><b>Usually no</b><p>IRAs and 401(k)s, very small companies, and shares you aren’t yet free to sell.</p></div></div>
<p>One big holding counts for less than a broad mix. Lenders see it as riskier, so they lend less against it.</p>`,
    faq: [['What can I use the money for?', 'With a margin loan, almost anything. With a bank credit line, almost anything except buying more investments.'], Q.tax, Q.noloan, Q.check, Q.lender],
    src: [...S_MARGIN, 'finra', 'sec'], guide: ['The full guide to borrowing against investments', '/blog/borrowing-against-investments'] },

  { slug: 'box-spread-lending', facts: [T_BOX, A_BOX, X_BOX], name: 'Box spread lending', form: 'margin-loan', h1: 'Cheaper interest with box spread lending',
    dek: 'Large investors lend to you through the options market, at close to the rate the US government pays.',
    versus: ['Margin loan', M('Fidelity'), 'Fidelity or Schwab'],
    desc: `Box spread lending cost about ${pct(BOX)} for one year in late December 2026. See how it works, the risks, and how your current rate compares.`,
    h2: 'What the market charges', table: boxTerms,
    body: `<h2>Who is lending to you?</h2>
${steps([['You sell a box', 'It is a set of four options on the S&P 500 index, placed as one order. The ups and downs of the four cancel out.'], ['An investor pays you cash today', 'You can withdraw it or use it. You make no monthly payments.'], ['You pay back a fixed amount', 'The amount and the date are set on day one, so the rate can’t change on you.']])}
<p>Investors compete to buy boxes because they work like a government bill: a fixed, safe return. That competition is what keeps the rate low.</p>`,
    risk: `${RISK} With a box there is one more: it must be set up correctly. Use index options that can’t be exercised early, such as those on the S&P 500 (SPX).`,
    faq: [['Is box spread lending legal and regulated?', 'Yes. The options trade on a regulated US exchange, and a central clearing house stands behind both sides.'], ['What do I need?', 'A taxable brokerage account with investments in it, margin turned on, and approval to trade option spreads.'], ['Can I repay early?', 'Yes, by buying the box back at that day’s price. That can cost a little more or less than you planned.'], Q.noloan, Q.lender],
    src: ['haven', 'treasury', 'sec'], guide: ['How a box spread works, step by step', '/blog/how-box-spreads-work'] },

  { slug: 'box-spread-loan', facts: [T_BOX, A_MARGIN, X_BOX], name: 'Box spread loan', form: 'margin-loan', h1: 'Cheaper interest with a box spread loan',
    dek: 'Borrow through the options market, at a rate fixed from day one, and keep your shares.',
    versus: ['Margin loan', M('Fidelity'), 'Fidelity or Schwab'],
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

const ICON = (d) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const I = {
  arrow: ICON('<path d="M5 12h14M13 6l6 6-6 6"/>'), shares: ICON('<path d="M4 16l5-5 4 4 7-8M15 7h5v5"/>'), tax: ICON('<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6zM9 12l2 2 4-4"/>'),
  date: ICON('<path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M9 15l2 2 4-4"/>'), swap: ICON('<path d="M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4"/>'),
};
// Grain laid over the blue gradient panels.
const GRAIN = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='1.1' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 1.5 -.62'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)' opacity='.5'/%3E%3C/svg%3E\")";
const CSS = `main.wrap.lp .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
main.wrap.lp{max-width:none;padding:0;overflow:hidden}
header.hd{position:absolute;top:0;left:0;right:0;z-index:5;background:none;border:0}
.lp-in{max-width:1120px;margin:0 auto;padding:0 24px}
.hd .mn{display:none}.hd .btn-gold{margin-left:auto}.lp-vs sup{font-size:.34em;vertical-align:top;position:relative;top:.35em;line-height:1}.lp-sub a{text-decoration:underline;text-underline-offset:2px}.lp-hero{position:relative;isolation:isolate;overflow:hidden;text-align:center;padding:132px 0 clamp(190px,26vw,340px);color:#26334B}
.lp-hero::before{content:"";position:absolute;z-index:-1;left:0;right:0;bottom:-4vw;aspect-ratio:1920/1200;background:var(--wide) center/100% 100%;-webkit-mask-image:linear-gradient(transparent,#000 24%);mask-image:linear-gradient(transparent,#000 24%)}
.lp h1{font-family:'CanelaDeck',Georgia,serif;font-weight:400;letter-spacing:-.02em;font-size:clamp(35px,5vw,60px);line-height:1.08;margin:0 auto 14px;max-width:19em;text-wrap:balance}
.lp .dek{font-size:18px;line-height:1.55;color:#4A566B;max-width:600px;margin:0 auto;text-wrap:balance}
.lp-vs{display:inline-flex;align-items:flex-end;text-align:left;margin:30px 0 28px}.lp-vs>div+div{border-left:1px solid #B4BCCB;margin-left:44px;padding-left:44px}
.lp-vs small{display:block;font-size:14px;line-height:1.4;color:#4A566B}.lp-vs>div:first-child small:first-child{font-weight:500;color:#26334B}
.lp-vs strong{display:block;font-family:'CanelaDeck',Georgia,serif;font-weight:400;letter-spacing:-.02em;line-height:1.08;color:#59637A;font-size:48px;margin:2px 0}.lp-vs>div:first-child strong{font-size:84px;color:#1F3F86}
.lp .btn-gold{display:inline-flex;align-items:center;justify-content:center;gap:12px;font-size:17px;padding:15px 32px}
.lp-sub{font-size:14px;line-height:1.5;color:#4A566B;margin:14px auto 0;max-width:640px;text-wrap:balance}
.lp-form{max-width:520px;margin:0 auto;box-sizing:border-box;background:rgba(255,255,255,.9);border:1px solid #fff;border-radius:24px;padding:22px 24px;box-shadow:0 14px 34px rgba(31,63,134,.14)}
.lp-form fieldset{border:0;margin:0;padding:0;min-width:0}.lp-form legend{width:100%;padding:0;margin:0 0 16px;font-size:18px;font-weight:500;outline:0}.lp-prog{display:flex;gap:6px;margin-bottom:18px}.lp-prog i{flex:1;height:4px;border-radius:4px;background:#DFE6F4}.lp-prog i.on{background:#C9AE6E}
.lp-opts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.lp-opts button{font:inherit;font-size:16px;font-weight:500;line-height:1.3;color:#26334B;background:#fff;border:1px solid #D3DAE7;border-radius:14px;min-height:54px;padding:8px 10px;cursor:pointer}.lp-opts button:hover,.lp-opts button[aria-pressed=true]{border-color:#9D7A33;background:#FCF8EC}.lp-form button:focus-visible,.lp-form input:focus-visible{outline:2px solid #3C5CA8;outline-offset:2px}
.lp-form input[type=email],.lp-form input[type=tel]{width:100%;box-sizing:border-box;font:inherit;font-size:17px;color:#26334B;background:#fff;border:1px solid #C3CCDC;border-radius:14px;padding:14px 16px;margin-bottom:12px}.lp-form input[aria-invalid]{border-color:#A2482F}.lp-form .btn-gold{width:100%;font-family:inherit;cursor:pointer}.lp-form .btn-gold:disabled{opacity:.6}.lp-form .lp-hp{position:absolute;left:-9999px}
#lp-err{color:#A2482F;font-size:14.5px;margin:10px 0 0}#lp-err:empty{display:none}.lp-ok{font-size:13px;line-height:1.5;color:#59637A;margin:12px 0 0}.lp-ok a{text-decoration:underline}.lp-done{font-size:16px;line-height:1.55;margin:0;overflow-wrap:anywhere}.lp-back{font:inherit;font-size:15px;color:#4A566B;background:none;border:0;padding:12px 16px 4px;cursor:pointer}
.lp-pts{display:inline-flex;list-style:none;margin:22px 0 0;padding:0;background:rgba(255,255,255,.66);border:1px solid rgba(255,255,255,.9);border-radius:999px;box-shadow:0 8px 24px rgba(38,51,75,.08);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}
.lp-pts li{display:flex;align-items:center;gap:9px;padding:10px 22px;font-size:14.5px;font-weight:500;text-align:left}.lp-pts li+li{border-left:1px solid #D5DBE6}.lp-pts svg{color:#1F3F86;flex:none;width:17px;height:17px}
.lp-s{padding-top:104px}.lp-s h2,.lp-end h2{font-family:'CanelaDeck',Georgia,serif;font-weight:400;font-size:clamp(28px,3.4vw,38px);line-height:1.16;letter-spacing:-.01em;margin:0 0 16px;text-wrap:balance}
.lp-s h2.lp-h{display:flex;align-items:center;justify-content:center;gap:26px;text-align:center;margin-bottom:34px}.lp-h::before,.lp-h::after{content:"";width:110px;height:1px;flex:none;background:linear-gradient(90deg,transparent,#8FA3D4)}.lp-h::after{transform:scaleX(-1)}
.lp-body{max-width:760px;margin:0 auto}.lp-body h2{text-align:center;margin:88px 0 24px}.lp-body h2:first-child{margin-top:0}
.lp-body p,.lp-body li{font-size:17px;line-height:1.65;color:#3D4A61}.lp-body p{margin:0 0 14px}
.lp-mesh{position:relative;border-radius:28px;background:${GRAIN},radial-gradient(60% 70% at 78% 28%,#4C6CBC,transparent),radial-gradient(60% 55% at 34% 4%,#7E9BDC,transparent),radial-gradient(48% 46% at 74% 84%,#F6F0DF,transparent),radial-gradient(50% 40% at 6% 34%,#EEF0F3,transparent),linear-gradient(150deg,#C6D4F0,#9FB1D6)}
.lp-calc{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px}.lp-calc>div:first-child{background:#fff;border-radius:28px;padding:36px}.lp-calc label{display:block;font-size:16px;font-weight:500}
.lp-calc label span{display:flex;align-items:center;gap:4px;border:1px solid #E6DFCD;border-radius:12px;background:#FCFAF4;padding:0 16px;margin-top:12px;font-family:'CanelaDeck',Georgia,serif;font-size:22px;font-weight:400}.lp-calc label span:focus-within{border-color:#9D7A33;outline:2px solid #E5D5AE}
.lp-calc input[type=text]{border:0;outline:0;background:none;font:inherit;color:#26334B;padding:12px 0;width:100%;min-width:0}
.lp-calc input[type=range]{-webkit-appearance:none;appearance:none;width:100%;height:28px;margin:18px 0 2px;background:none;cursor:pointer;--p:9%}
.lp-calc input::-webkit-slider-runnable-track{height:4px;border-radius:4px;background:linear-gradient(90deg,#3C5CA8 var(--p),#DFE6F4 var(--p))}.lp-calc input::-moz-range-track{height:4px;border-radius:4px;background:linear-gradient(90deg,#3C5CA8 var(--p),#DFE6F4 var(--p))}
.lp-calc input::-webkit-slider-thumb{-webkit-appearance:none;width:24px;height:24px;margin-top:-10px;border-radius:50%;background:#fff;border:2px solid #3C5CA8}.lp-calc input::-moz-range-thumb{width:20px;height:20px;border-radius:50%;background:#fff;border:2px solid #3C5CA8}
.lp-ends{display:flex;justify-content:space-between;font-size:14px;color:#6B7280;margin-bottom:28px}.lp-ends:last-child{margin:0}
.lp-res{padding:18px}.lp-res>div,.lp-card{background:rgba(255,255,255,.96);border-radius:18px}.lp-res>div{padding:26px 28px;height:100%;box-sizing:border-box;display:flex;flex-direction:column}
.lp-res p{margin:0;font-size:16px}.lp-res output{display:block;font-family:'CanelaDeck',Georgia,serif;font-size:clamp(38px,5vw,56px);line-height:1.15;letter-spacing:-.02em;color:#1F3F86;padding-bottom:16px}
.lp-res output.off{font-size:28px}.lp-res dl{margin:0 0 24px}.lp-res dl div{display:flex;justify-content:space-between;gap:14px;padding:12px 0;border-top:1px solid #E4E8F0;font-size:15.5px;line-height:1.45}.lp-res dt{color:#4A566B}.lp-res dd{margin:0;font-weight:600;white-space:nowrap}.lp-res .btn-gold{margin-top:auto}
.lp-t{background:#fff;border-radius:24px;padding:28px 32px;margin:0 0 18px}.lp-t caption{text-align:left;font-weight:500;font-size:17px;padding-bottom:16px}
.lp-t table.t{font-size:16px}.lp-t table.t th{text-transform:none;letter-spacing:0;font-size:13.5px;color:#6B7280}.lp-t table.t tbody th{font-size:16px;color:#26334B;padding:14px 10px 14px 0;border-top:1px solid #E9ECF2}
.lp-t table.t td{padding:14px 0 14px 10px;font-variant-numeric:tabular-nums}.lp-t tr.lo th,.lp-t tr.lo td{font-weight:600!important;color:#1F3F86!important}.lp-body .lp-t .note{font-size:13.5px;line-height:1.55;color:#6B7280;margin:14px 0 0}
.lp-two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;margin:0 0 20px}.lp-two>div{background:#fff;border-radius:20px;padding:22px 24px}.lp-two b{font-size:17px;font-weight:600}.lp-two p{font-size:16px;margin:6px 0 0}
.lp-steps{list-style:none;margin:0 0 18px;padding:0;counter-reset:s}.lp-steps li{counter-increment:s;position:relative;padding:0 0 22px 56px}.lp-steps li::before{content:counter(s);position:absolute;left:0;top:0;width:38px;height:38px;border-radius:12px;background:linear-gradient(160deg,#7E9BDC,#3C5CA8);color:#fff;font-size:16px;font-weight:500;display:flex;align-items:center;justify-content:center}.lp-steps b{display:block;color:#26334B}
.lp-how{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px 88px;align-items:center}.lp-how+.lp-how{margin-top:56px}.lp-how:nth-of-type(even)>div:first-child{order:2}
.lp-how h3{font-size:22px;font-weight:500;letter-spacing:-.01em;margin:0 0 8px}.lp-how p{margin:0;font-size:17px;line-height:1.6;color:#4A566B}.lp-how .lp-mesh{display:flex;align-items:center;justify-content:center;min-height:300px;padding:24px;box-sizing:border-box}
.lp-card{width:100%;max-width:320px;box-sizing:border-box;padding:12px 24px;box-shadow:0 14px 30px rgba(31,63,134,.2)}.lp-card div{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:13px 0;font-size:15px;color:#4A566B}.lp-card div+div{border-top:1px solid #E4E8F0}.lp-card b{font-family:'CanelaDeck',Georgia,serif;font-weight:400;font-size:22px;color:#26334B}.lp-card div:last-child b{color:#1F3F86}
.lp-zero{padding:44px;margin-top:104px}.lp-zero>div{background:rgba(255,255,255,.96);border-radius:22px;display:grid;grid-template-columns:minmax(0,.8fr) minmax(0,1fr);gap:40px;align-items:center;padding:56px}
.lp-0{font-family:'CanelaDeck',Georgia,serif;font-size:clamp(260px,38vw,440px);line-height:.95;text-align:center;background:linear-gradient(#86A1E0 18%,#1F3F86 84%);-webkit-background-clip:text;background-clip:text;color:transparent}
.lp-zero h2{font-family:'CanelaDeck',Georgia,serif;font-weight:400;font-size:clamp(36px,4.4vw,48px);line-height:1.1;margin:0 0 6px}.lp-zero p{margin:0 0 24px;font-size:17px;color:#4A566B}
.lp-zero ul{list-style:none;margin:0;padding:0}.lp-zero li{display:flex;gap:18px;align-items:center;border-top:1px solid #DFE3EB;padding:18px 0;font-size:16px;line-height:1.5;color:#4A566B}.lp-zero li b{display:block;font-weight:500;color:#26334B}.lp-zero li>i{flex:none;width:44px;height:44px;border-radius:12px;background:linear-gradient(160deg,#8FA9E4,#3C5CA8);color:#fff;display:flex;align-items:center;justify-content:center}
.lp-risk{background:#FBF1EE;border-radius:20px;padding:24px 26px;margin-top:28px}.lp-risk b{display:block;color:#A2482F;margin-bottom:6px;font-size:17px}.lp-body .lp-risk p{margin:0;font-size:16px}
.lp-facts{margin:0}.lp-facts div{display:grid;grid-template-columns:170px minmax(0,1fr);gap:16px;padding:16px 0;border-top:1px solid #E2DCCB;font-size:16px;line-height:1.6}.lp-facts div:last-child{border-bottom:1px solid #E2DCCB}.lp-facts dt{font-weight:600}.lp-facts dd{margin:0;color:#3D4A61}
.lp-end{padding:22px;margin-top:104px;text-align:center}.lp-end>div{background:rgba(255,255,255,.96);border-radius:16px;padding:56px 24px}.lp-end p{margin:0 0 26px;font-size:17px;color:#4A566B}
.lp-faq{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.6fr);gap:48px}.lp-faq details{border-bottom:1px solid #E2DCCB}.lp-faq summary{cursor:pointer;list-style:none;display:flex;justify-content:space-between;gap:16px;font-weight:500;font-size:17px;line-height:1.4;padding:20px 0}.lp-faq summary::-webkit-details-marker{display:none}.lp-faq summary::after{content:"+";color:#9D7A33;font-size:26px;line-height:.9;font-weight:400}.lp-faq details[open] summary::after{content:"−"}.lp-faq p{margin:0 0 20px;font-size:16px;line-height:1.65;color:#3D4A61}
.lp-src{padding-bottom:88px}.lp-src h2{font-size:24px;text-align:left}.lp-src ul{padding-left:18px;margin:0 0 14px}.lp-body.lp-src li,.lp-body.lp-src .note{font-size:14px;line-height:1.6;color:#6B7280;word-break:break-word}.lp-more a{text-decoration:underline;text-decoration-color:#D7C397;text-underline-offset:3px}
footer{margin-top:0;border:0;padding:64px 0;background:#0B1220;color:#98A2B5}footer .foot-links b{color:#fff}footer .foot-links a{color:#C3CAD8}footer .foot-links a:hover{color:#fff}
.lp-bar{display:none}
@media (max-width:860px){.lp-pts li{padding:10px 14px;font-size:13.5px}.lp-how{gap:20px 36px}.lp-zero{padding:24px}.lp-zero>div{padding:32px;gap:24px}.lp-faq{grid-template-columns:minmax(0,1fr);gap:12px}.lp-calc{grid-template-columns:minmax(0,1fr)}}
@media (max-width:560px){.lp-form{padding:18px 16px;border-radius:20px}.lp-prog{margin-bottom:14px}.lp-opts{gap:8px}.lp-opts button{font-size:15px}.lp-in{padding:0 20px}.lp-hero{padding:104px 0 66vw}.lp-hero::before{aspect-ratio:900/1301;bottom:-9vw;background-image:var(--tall)}.lp .dek{font-size:16.5px}
.lp-vs{margin:22px 0 22px}.lp-vs>div+div{margin-left:18px;padding-left:18px}.lp-vs strong{font-size:33px}.lp-vs>div:first-child strong{font-size:58px}.lp-vs small{font-size:13px}
.lp .btn-gold{display:flex}.lp-pts{display:block;border-radius:18px;width:100%;box-sizing:border-box;padding:4px 16px}.lp-pts li{padding:11px 4px;font-size:14.5px}.lp-pts li+li{border-left:0;border-top:1px solid #D5DBE6}
.lp-s{padding-top:76px}.lp-h::before,.lp-h::after{display:none}.lp-s h2.lp-h{margin-bottom:24px}.lp-body h2{margin-top:68px}.lp-calc{gap:16px}.lp-calc>div:first-child{padding:24px 18px;border-radius:22px}.lp-mesh{border-radius:22px}.lp-res{padding:14px}.lp-res>div{padding:22px 20px}
.lp-t{padding:20px 16px;border-radius:20px}.lp-t table.t,.lp-t table.t tbody th{font-size:14.5px}.lp-t table.t th{font-size:12.5px}.lp-t table.t td{padding-left:6px}
.lp-two,.lp-how{grid-template-columns:minmax(0,1fr)}.lp-how{gap:18px}.lp-how+.lp-how{margin-top:40px}.lp-how:nth-of-type(even)>div:first-child{order:0}.lp-how .lp-mesh{min-height:260px;padding:24px 14px}
.lp-zero{padding:14px;margin-top:76px}.lp-zero>div{grid-template-columns:minmax(0,1fr);padding:16px 20px 12px;gap:0;text-align:center}.lp-0{font-size:250px}.lp-zero li{text-align:left}
.lp-facts div{grid-template-columns:minmax(0,1fr);gap:4px}.lp-end{padding:14px;margin-top:76px}.lp-end>div{padding:40px 18px}.lp-faq h2{text-align:center}
.lp-bar{display:block;position:fixed;left:0;right:0;bottom:0;z-index:20;padding:10px 16px calc(10px + env(safe-area-inset-bottom));background:#FAF9F6;border-top:1px solid #E2DCCB;transform:translateY(110%);visibility:hidden;transition:transform .2s,visibility .2s}.lp-bar.on{transform:none;visibility:visible}
footer{padding-bottom:120px}}
@media (prefers-reduced-motion:reduce){.lp-bar{transition:none}}`;

// The short form. Answers go by email to the same inbox as Check my rate; tools/attribution.js adds the ad's tags to the message.
const ASK = [
  ['Amount wanted', 'How much would you like to borrow?', ['Under $50,000', '$50,000 to $250,000', '$250,000 to $1 million', 'Over $1 million']],
  ['Investments worth', 'Roughly what are your investments worth?', ['Under $100,000', '$100,000 to $500,000', '$500,000 to $2 million', 'Over $2 million']],
];
const formHtml = (p) => `<form class="lp-form" id="check" data-name="${esc(p.name)}" novalidate>
<div class="lp-prog" aria-hidden="true"><i class="on"></i><i></i><i></i></div>
${ASK.map(([k, q, opts], i) => `<fieldset data-k="${k}"${i ? ' hidden' : ''}><legend tabindex="-1">${q}</legend><div class="lp-opts">${opts.map((o) => `<button type="button">${o.replace(' million', '&nbsp;million')}</button>`).join('')}</div></fieldset>`).join('\n')}
<fieldset hidden><legend tabindex="-1">Where should we send your rate?</legend>
<label class="sr" for="lp-e">Email</label><input id="lp-e" type="email" autocomplete="email" inputmode="email" placeholder="you@example.com" aria-describedby="lp-err">
<label class="sr" for="lp-p">Phone (optional)</label><input id="lp-p" type="tel" autocomplete="tel" inputmode="tel" maxlength="30" placeholder="Phone (optional)">
<input class="lp-hp" type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
<button type="submit" class="btn-gold">Check my rate ${I.arrow}</button><p id="lp-err" role="alert"></p>
<p class="lp-ok">By checking, you agree we can email you about this rate and loan options, including from the company that runs this site. If you add a phone number, we may call you about it too. <a href="/privacy">Privacy</a></p></fieldset>
<fieldset hidden><legend tabindex="-1">Thank you. We have your details.</legend><p class="lp-done">We’ll work out what you could pay and email it to <b id="lp-to"></b>.</p></fieldset>
<button type="button" class="lp-back" hidden>Back</button></form>`;
const FORM_JS = `(function(){var f=document.getElementById('check'),S=f.querySelectorAll('fieldset'),P=f.querySelectorAll('.lp-prog i'),B=f.querySelector('.lp-back'),E=document.getElementById('lp-e'),X=document.getElementById('lp-err'),G=f.querySelector('[type=submit]'),at=0,ans={},busy=false;
function go(n){at=n;for(var i=0;i<S.length;i++)S[i].hidden=i!==n;for(i=0;i<P.length;i++)P[i].className=i<=n?'on':'';B.hidden=n===0||n===3;S[n].querySelector('legend').focus({preventScroll:true})}
f.addEventListener('click',function(e){var b=e.target.closest('.lp-opts button');if(!b)return;var s=S[at];ans[s.getAttribute('data-k')]=b.textContent.replace(/\\u00a0/g,' ');s.querySelectorAll('button').forEach(function(x){x.setAttribute('aria-pressed',x===b)});go(at+1)});
B.addEventListener('click',function(){go(at-1)});
f.addEventListener('submit',function(e){e.preventDefault();if(at!==2||busy)return;var m=E.value.trim();
if(!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(m)){X.textContent='Enter an email like you@example.com.';E.setAttribute('aria-invalid','true');E.focus();return}
X.textContent='';E.removeAttribute('aria-invalid');document.getElementById('lp-to').textContent=m;if(f.website.value){go(3);return}
busy=true;G.disabled=true;var name=f.getAttribute('data-name'),L=['loanrates.fyi rate check from an ad page: '+name,''];for(var k in ans)L.push(k+': '+ans[k]);var ph=document.getElementById('lp-p').value.trim();L.push('','Email: '+m,'Phone: '+(ph||'not given'),'Page: '+location.href);
fetch('https://api.emailjs.com/api/v1.0/email/send',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({service_id:'service_7zkod5r',template_id:'template_bri60vs',user_id:'IaFmI0mvchoLnhhaG',template_params:{to_name:'Team',from_name:'Ad page rate check: '+name,from_email:m,phone:ph,country:'United States',job_title:'',company:'loanrates.fyi',message:L.join('\\n')}})})
.then(function(r){if(!r.ok)throw 0;go(3)}).catch(function(){X.textContent='That didn’t send. Please try again.'}).then(function(){busy=false;G.disabled=false})});
document.addEventListener('click',function(e){var a=e.target.closest('a[href="#check"]');if(!a)return;e.preventDefault();f.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});if(at===2)E.focus({preventScroll:true});else S[at].querySelector('legend').focus({preventScroll:true})})})();`;

function page(p) {
  const url = '/' + p.slug, cta = '#check';
  const amt = 100000, rate = p.form === 'portfolio-line-of-credit' ? LINE_HIGH : M('Fidelity'), lr = OFFER.gross[1];
  const b = p.versus;
  const btn = (cls = '') => `<a class="btn-gold${cls}" href="${cta}">Check my rate ${I.arrow}</a>`;
  const how = (h, t, rows) => `<div class="lp-how"><div><h3>${h}</h3><p>${t}</p></div><div class="lp-mesh"><div class="lp-card">${rows.map(([k, v]) => `<div>${k}<b>${v}</b></div>`).join('')}</div></div></div>`;
  return { url, title: p.h1 + ' | loanrates.fyi', desc: p.desc, robots: 'noindex, follow', css: CSS, cls: 'lp', cta,
    main: `<section class="lp-hero" style="--wide:url(/landing/${p.slug}.webp);--tall:url(/landing/${p.slug}-m.webp)"><div class="lp-in">
<h1>${esc(p.h1)}</h1>
<p class="dek">${esc(p.dek)}</p>
<div class="lp-vs"><div><small>Your net cost, a year</small><strong>${pct(OFFER.net)}<sup>*</sup></strong><small>After tax savings, estimated</small></div><div><small>${esc(b[0])}</small><strong>${pct(b[1])}</strong><small>${esc(b[2])}</small></div></div>
${formHtml(p)}
<p class="lp-sub">*Not an APR. About ${pct(OFFER.gross[0])} to ${pct(OFFER.gross[1])} before tax savings. Assumes a 4-year box spread loan and the top 37% federal tax rate. The rate beside it is before any tax effect. <a href="#facts">See how it’s worked out</a>${p.note ? '. ' + esc(p.note) : ''}</p>
<ul class="lp-pts"><li>${I.shares}Keep your investments</li><li>${I.tax}No sale to tax</li><li>${I.date}Rate fixed from day one</li></ul>
</div></section>
<section class="lp-s lp-in"><h2 class="lp-h">What could a lower rate save you?</h2>
<form class="lp-calc" onsubmit="return false"><div>
<label for="lp-a">How much do you borrow?<span>$<input id="lp-a" type="text" inputmode="numeric" autocomplete="off" value="${amt.toLocaleString('en-US')}"></span></label>
<input id="lp-as" type="range" min="10000" max="1000000" step="10000" value="${amt}" aria-label="Amount you borrow"><div class="lp-ends"><span>$10,000</span><span>$1,000,000</span></div>
<label for="lp-r">What rate do you pay now?<span><input id="lp-r" type="text" inputmode="decimal" autocomplete="off" value="${rate}">%</span></label>
<input id="lp-rs" type="range" min="4" max="14" step="0.05" value="${rate}" aria-label="Your interest rate"><div class="lp-ends"><span>4%</span><span>14%</span></div></div>
<div class="lp-mesh lp-res"><div aria-live="polite"><p>You could save, a year, before any tax savings</p><output id="lp-d" for="lp-a lp-r">${yr(rate - lr, amt)}</output>
<dl><div><dt>Your interest for one year</dt><dd id="lp-y">${yr(rate, amt)}</dd></div>
<div><dt>At ${pct(lr)}, fixed</dt><dd id="lp-l">${yr(lr, amt)}</dd></div>
<div><dt>Net cost after tax savings*</dt><dd>${pct(OFFER.net)} a year</dd></div></dl>${btn()}</div></div></form></section>
<section class="lp-s lp-in"><h2 class="lp-h">${esc(p.h2)}</h2><div class="lp-body">
${p.table()}
${p.body}</div></section>
<section class="lp-s lp-in"><h2 class="lp-h">How checking your rate works</h2>
${how('Tell us what you need', 'Two taps and your email. No documents and no credit check.', [['You want', usd(amt)], ['Investments', '$400,000']])}
${how('We work out your rate', 'It depends on the amount, the length of the loan and your tax rate.', [['Fixed, before tax savings', pct(lr)], ['After, estimated*', pct(OFFER.net)]])}
${how('You decide', 'We email you what you could pay. There’s no obligation.', [['You pay now', yr(rate, amt) + ' a year'], ['You could pay', yr(lr, amt) + ' a year']])}
</section>
<div class="lp-in"><section class="lp-mesh lp-zero"><div><div class="lp-0" aria-hidden="true">0</div><div><h2><span class="sr">0 </span>shares sold.</h2><p>You raise the cash and stay invested.</p>
<ul><li><i>${I.shares}</i><span><b>You keep the ups and downs</b>Growth and dividends stay yours, and so do losses</span></li>
<li><i>${I.tax}</i><span><b>No capital gains tax to raise the cash</b>In the US, borrowing isn’t a sale</span></li>
<li><i>${I.swap}</i><span><b>You can still buy and sell</b>Within the limits your lender sets</span></li></ul></div></div></section></div>
<section class="lp-s lp-in" id="facts"><h2 class="lp-h">The loan in plain facts</h2><div class="lp-body">
<dl class="lp-facts">${[...F_OFFER, ...p.facts].map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
<div class="lp-risk"><b>The risk to understand first</b><p>${esc(p.risk || RISK)}</p></div></div></section>
<div class="lp-in"><section class="lp-mesh lp-end"><div><h2>What could you pay?</h2><p>Two taps and your email. Free, with no obligation.</p>${btn()}</div></section></div>
<section class="lp-s lp-in lp-faq"><h2>Common questions</h2>
<div>${p.faq.map(([q, t], i) => `<details${i ? '' : ' open'}><summary>${esc(q)}</summary><p>${esc(t)}</p></details>`).join('')}</div></section>
<section class="lp-s lp-in"><div class="lp-body lp-src"><h2>Where these rates come from</h2>
<ul>${p.src.map((k) => `<li><a href="${SRC[k][1]}" rel="noopener nofollow">${esc(SRC[k][0])}</a></li>`).join('')}</ul>
<p class="note">Broker and bank rates checked by ${READ}. Interest is simple interest for one year on a balance that doesn’t change. Your own rate depends on the lender, the loan size and what you hold. This is general information, not advice or a loan offer.</p>
<p class="lp-more">Want more detail? Read <a href="${p.guide[1]}">${esc(p.guide[0])}</a>.</p></div></section>
<div class="lp-bar">${btn()}</div>
<script>${FORM_JS}
(function(){var l=${lr},$=function(i){return document.getElementById(i)},a=$('lp-a'),r=$('lp-r'),as=$('lp-as'),rs=$('lp-rs'),o=$('lp-d');
function n(e){return parseFloat(e.value.replace(/[^0-9.]/g,''))}function u(x){return '$'+Math.round(x).toLocaleString('en-US')}
function fill(s){s.style.setProperty('--p',(s.value-s.min)/(s.max-s.min)*100+'%')}
function run(){var A=n(a),R=n(r);if(!isFinite(A)||!isFinite(R))return;var d=Math.round(A*(R-l)/100);
$('lp-y').textContent=u(A*R/100);$('lp-l').textContent=u(A*l/100);o.textContent=d>0?u(d):'You’re already at or below it';o.className=d>0?'':'off';fill(as);fill(rs)}
a.addEventListener('input',function(){as.value=n(a)||0;run()});r.addEventListener('input',function(){rs.value=n(r)||0;run()});
as.addEventListener('input',function(){a.value=(+as.value).toLocaleString('en-US');run()});rs.addEventListener('input',function(){r.value=String(+rs.value);run()});
a.addEventListener('blur',function(){var A=n(a);if(isFinite(A))a.value=A.toLocaleString('en-US')});run();
var b=document.querySelector('.lp-bar'),c=document.getElementById('check');if(window.IntersectionObserver)new IntersectionObserver(function(e){b.classList.toggle('on',!e[0].isIntersecting&&e[0].boundingClientRect.top<0)}).observe(c)})();</script>` };
}

export function buildLandingPages(out, head, body) {
  fs.cpSync(SCENES, path.join(out, 'landing'), { recursive: true });
  for (const p of PAGES) fs.writeFileSync(path.join(out, p.slug + '.html'), shell(page(p), head, body));
  return PAGES.length;
}

// Where each lender publishes its rates, and which rows to read from the page.
// Every row keeps a link to the page it came from. A row that cannot be read keeps its last good value and date.
// take: names for the numbers found after the row label, in page order (rate, apr, points, term, pay, x = ignore).

const AUTO = 'As low as APR for well-qualified borrowers';
const MARGIN = 'Rate for this debit balance; base rate plus the broker\'s spread. Variable.';

export const SOURCES = [
  {
    id: 'nfcu-mortgage', lender: 'Navy Federal Credit Union', channel: 'Credit union',
    url: 'https://www.navyfederal.org/loans-cards/mortgage/mortgage-rates.html',
    rows: [
      { id: 'm30', cat: 'Mortgage', loan: '30-yr fixed, conventional', type: 'Fixed', sec: /^Conventional/i, secEnd: /^(VA|FHA|Homebuyers|Military|Jumbo|Adjustable)\b/i, label: /^30[- ]Year$/i, take: ['rate', 'points', 'apr'], basis: '780 FICO, 25% down, up to the conforming limit' },
      { id: 'm15', cat: 'Mortgage', loan: '15-yr fixed, conventional', type: 'Fixed', sec: /^Conventional/i, secEnd: /^(VA|FHA|Homebuyers|Military|Jumbo|Adjustable)\b/i, label: /^15[- ]Year$/i, take: ['rate', 'points', 'apr'], basis: '720 FICO, 20% down, up to the conforming limit' },
      { id: 'm30j', cat: 'Mortgage', loan: '30-yr fixed, jumbo', type: 'Fixed', sec: /^Conventional/i, secEnd: /^(VA|FHA|Homebuyers|Military|Jumbo|Adjustable)\b/i, label: /^30[- ]Year Jumbo$/i, take: ['rate', 'points', 'apr'], basis: 'As low as rate; strong credit and down payment' },
      { id: 'va30', cat: 'Mortgage', loan: '30-yr fixed, VA', type: 'Fixed', sec: /^VA\b/i, secEnd: /^(Conventional|Homebuyers|Military|FHA|Adjustable)\b/i, label: /^30[- ]Year$/i, take: ['rate', 'points', 'apr'], basis: 'As low as rate for eligible service members and veterans' },
      { id: 'arm55', cat: 'Mortgage', loan: '5/5 ARM, conforming', type: 'Adjustable', label: /^5\/5 Conforming ARM$/i, take: ['rate', 'points', 'apr'], basis: '720 FICO, 30% down' }
    ]
  },
  {
    id: 'nfcu', lender: 'Navy Federal Credit Union', channel: 'Credit union',
    url: 'https://www.navyfederal.org/rates/',
    rows: [
      { id: 'auto-new60', cat: 'Auto', loan: 'New auto, 37–60 months', type: 'Fixed', label: /^New( Vehicles?)?$/i, take: ['x', 'apr', 'x', 'x'], mono: true, basis: AUTO },
      { id: 'auto-new72', cat: 'Auto', loan: 'New auto, 61–72 months', type: 'Fixed', label: /^New( Vehicles?)?$/i, take: ['x', 'x', 'apr', 'x'], mono: true, basis: AUTO },
      { id: 'auto-used60', cat: 'Auto', loan: 'Used auto, 37–60 months', type: 'Fixed', label: /^Used( Vehicles?)?$/i, take: ['x', 'apr', 'x', 'x'], mono: true, basis: AUTO },
      { id: 'pl36', cat: 'Personal', loan: 'Personal loan, up to 36 months', type: 'Fixed', sec: /^Personal Loans?$/i, secEnd: /^(Auto|Home Equity|Mortgage)/i, label: /^Up to 36 (mo|months)/i, take: ['apr'], basis: 'As low as APR; range up to 18.00%' },
      { id: 'pl60', cat: 'Personal', loan: 'Personal loan, 37–60 months', type: 'Fixed', sec: /^Personal Loans?$/i, secEnd: /^(Auto|Home Equity|Mortgage)/i, label: /^37\s*[-–]\s*60 (mo|months)/i, take: ['apr'], basis: 'As low as APR' },
      { id: 'heloc', cat: 'HELOC', loan: 'Home equity line', type: 'Variable', label: /^Home Equity Line$/i, take: ['apr'], basis: 'As low as APR; lines up to $500,000' },
      { id: 'he10', cat: 'HELOC', loan: 'Home equity loan, 10 years', type: 'Fixed', sec: /Home Equity Fixed/i, label: /^10 Years?$/i, take: ['apr'], basis: 'As low as APR; up to $500,000' }
    ]
  },
  {
    id: 'penfed', lender: 'PenFed Credit Union', channel: 'Credit union',
    url: 'https://www.penfed.org/mortgage/mortgage-rates',
    rows: [
      { id: 'm30', cat: 'Mortgage', loan: '30-yr fixed, conventional', type: 'Fixed', label: /^Conventional$/i, take: ['rate', 'apr', 'points'], fees: '1% origination, max $1,995', basis: '$400,000 loan, 760 credit score, 75% LTV, DTI 18% or less' },
      { id: 'fha30', cat: 'Mortgage', loan: '30-yr fixed, FHA', type: 'Fixed', label: /^FHA$/i, take: ['rate', 'apr', 'points'], fees: '1% origination, max $1,995', basis: '$400,000 loan, 760 credit score, 96.5% LTV' },
      { id: 'va30', cat: 'Mortgage', loan: '30-yr fixed, VA', type: 'Fixed', label: /^VA$/i, take: ['rate', 'apr', 'points'], fees: '$995 origination', basis: '$450,000 loan, 760 credit score, 95% LTV' },
      { id: 'arm76j', cat: 'Mortgage', loan: '7/6 ARM, jumbo', type: 'Adjustable', label: /^Jumbo ARM$/i, take: ['rate', 'apr', 'points'], fees: '1% origination, max $1,995', basis: '$1,009,000 loan, 760 credit score, 70% LTV' },
      { id: 'heloc', cat: 'HELOC', loan: 'HELOC, 10-yr draw', type: 'Variable', label: /^HELOC$/i, take: ['rate', 'apr'], fees: '$99 annual fee', basis: 'Prime + margin; up to 85% CLTV; $25,000–$500,000' }
    ]
  },
  {
    id: 'alliant', lender: 'Alliant Credit Union', channel: 'Credit union',
    url: 'https://www.alliantcreditunion.org/rates',
    rows: [
      { id: 'auto-new60', cat: 'Auto', loan: 'New auto, 60 months', type: 'Fixed', label: /^New Vehicle Rate$/i, take: ['term', 'apr'], term: 60, basis: AUTO },
      { id: 'auto-used60', cat: 'Auto', loan: 'Used auto, 60 months', type: 'Fixed', label: /^Used Vehicle Rate$/i, take: ['term', 'apr'], term: 60, basis: AUTO },
      { id: 'pl24', cat: 'Personal', loan: 'Personal loan, 24 months', type: 'Fixed', label: /^Unsecured Rate$/i, nth: 1, take: ['term', 'apr'], term: 24, basis: 'As low as APR' },
      { id: 'pl60', cat: 'Personal', loan: 'Personal loan, 60 months', type: 'Fixed', label: /^Unsecured Rate$/i, nth: 3, take: ['term', 'apr'], term: 60, basis: 'As low as APR' }
    ]
  },
  {
    id: 'dcu', lender: 'Digital Federal Credit Union (DCU)', channel: 'Credit union',
    url: 'https://www.dcu.org/about/rates.html',
    rows: [
      { id: 'heloc', cat: 'HELOC', loan: 'HELOC', type: 'Variable', sec: /Home Equity Line/i, label: /Variable/i, take: ['apr'], within: 40, basis: 'Prime minus 0.00%; floor 3.00%, cap 18%' },
      { id: 'pl60', cat: 'Personal', loan: 'Personal loan, up to 60 months', type: 'Fixed', label: /^Traditional Signature/i, take: ['apr'], span: 6, basis: 'As low as APR' }
    ]
  },
  {
    id: 'secu', lender: 'State Employees\' Credit Union (NC)', channel: 'Credit union',
    url: 'https://ncsecu.org/rates-fees/lending-rates',
    rows: [
      { id: 'auto-new60', cat: 'Auto', loan: 'New auto, 60 months', type: 'Fixed', sec: /^New/i, secEnd: /^Used/i, label: /^60( mo| months)?$/i, take: ['apr'], within: 30, basis: 'APR range by credit; lowest shown' },
      { id: 'auto-used60', cat: 'Auto', loan: 'Used auto (0–5 yrs old), 60 months', type: 'Fixed', sec: /^Used.*0\s*[-–]\s*5/i, secEnd: /^(New|Used.*6\s*[-–]\s*10)/i, label: /^60( mo| months)?$/i, take: ['apr'], within: 30, basis: 'APR range by credit; lowest shown' },
      { id: 'pl48', cat: 'Personal', loan: 'Personal loan, 48 months', type: 'Fixed', sec: /Closed[- ]End Fixed/i, label: /^48( mo| months)?$/i, take: ['apr'], within: 30, basis: 'APR range by credit; lowest shown' }
    ]
  },
  {
    id: 'firsttech', lender: 'First Tech Federal Credit Union', channel: 'Credit union',
    url: 'https://www.firsttechfed.com/rates/loans',
    rows: [
      { id: 'auto-new72', cat: 'Auto', loan: 'New auto, 72 months', type: 'Fixed', sec: /^New Auto Loan/i, secEnd: /^Used/i, label: /^72( months)?$/i, take: ['apr'], within: 30, basis: AUTO + '; 2025 and newer models' },
      { id: 'pl60', cat: 'Personal', loan: 'Personal loan, 60 months', type: 'Fixed', sec: /^Fixed[- ]Rate Loan/i, label: /^60( months)?$/i, take: ['apr'], within: 30, basis: 'As low as APR' }
    ]
  },
  {
    id: 'golden1', lender: 'Golden 1 Credit Union', channel: 'Credit union',
    url: 'https://www.golden1.com/manage-accounts/all-rates',
    rows: [
      { id: 'auto-new', cat: 'Auto', loan: 'New auto', type: 'Fixed', label: /^New Auto$/i, take: ['apr'], basis: AUTO + '; term not stated' },
      { id: 'auto-used', cat: 'Auto', loan: 'Used auto', type: 'Fixed', label: /^Used Auto$/i, take: ['apr'], basis: AUTO + '; term not stated' },
      { id: 'pl', cat: 'Personal', loan: 'Personal loan', type: 'Fixed', label: /^Personal Loan$/i, take: ['apr'], basis: 'As low as APR for existing members; higher for new members' }
    ]
  },
  {
    id: 'americafirst', lender: 'America First Credit Union', channel: 'Credit union',
    url: 'https://www.americafirst.com/rates/loan-rates.html',
    rows: [
      { id: 'm30', cat: 'Mortgage', loan: '30-yr fixed, conventional', type: 'Fixed', label: /^30[- ](yr|year)\.? Fixed/i, take: ['rate', 'apr'], basis: 'Utah pricing; rates vary by state' },
      { id: 'm15', cat: 'Mortgage', loan: '15-yr fixed, conventional', type: 'Fixed', label: /^15[- ](yr|year)\.? Fixed/i, take: ['rate', 'apr'], basis: 'Utah pricing; rates vary by state' },
      { id: 'auto6', cat: 'Auto', loan: 'Auto loan, 6 years', type: 'Fixed', label: /^6[- ](yr|year)/i, take: ['apr'], basis: AUTO }
    ]
  },
  {
    id: 'connexus', lender: 'Connexus Credit Union', channel: 'Credit union',
    url: 'https://www.connexuscu.org/loans/personal',
    rows: [
      { id: 'pl', cat: 'Personal', loan: 'Personal loan, 24–84 months', type: 'Fixed', text: /Unsecured Loans?\b[^%]{0,120}?(\d{1,2}\.\d{2,3})%\s*APR/i, basis: 'As low as APR with autopay and eStatement discounts; range to 18.49%' }
    ]
  },
  // Loans against investments: brokers' published margin rates.
  {
    id: 'schwab', lender: 'Charles Schwab', channel: 'Broker',
    url: 'https://www.schwab.com/margin/rates',
    rows: [
      { id: 'mg25', cat: 'Investments', loan: 'Margin loan, $25,000–$49,999', type: 'Variable', label: /^\$25,000(\.00)?\s*[-–]\s*\$49,999/i, take: ['rate'], basis: MARGIN },
      { id: 'mg100', cat: 'Investments', loan: 'Margin loan, $100,000–$249,999', type: 'Variable', label: /^\$100,000(\.00)?\s*[-–]\s*\$249,999/i, take: ['rate'], basis: MARGIN }
    ]
  },
  {
    id: 'fidelity', lender: 'Fidelity Investments', channel: 'Broker',
    url: 'https://www.fidelity.com/trading/margin-loans/margin-rates',
    rows: [
      { id: 'mg25', cat: 'Investments', loan: 'Margin loan, $25,000–$49,999', type: 'Variable', label: /^\$25,000\s*[-–]\s*\$49,999/i, take: ['rate'], basis: MARGIN },
      { id: 'mg100', cat: 'Investments', loan: 'Margin loan, $100,000–$249,999', type: 'Variable', label: /^\$100,000\s*[-–]\s*\$249,999/i, take: ['rate'], basis: MARGIN }
    ]
  },
  {
    id: 'vanguard', lender: 'Vanguard', channel: 'Broker',
    url: 'https://investor.vanguard.com/client-benefits/margin',
    rows: [
      { id: 'mg100', cat: 'Investments', loan: 'Margin loan, $100,000–$249,999', type: 'Variable', label: /^\$100,000\s*[-–]\s*\$249,999/i, take: ['rate'], span: 4, basis: 'Standard tier; base rate plus spread. Lower rates for Premier and Preferred clients.' }
    ]
  },
  {
    id: 'robinhood', lender: 'Robinhood', channel: 'Broker',
    url: 'https://robinhood.com/us/en/support/articles/margin-rates',
    rows: [
      { id: 'mg50', cat: 'Investments', loan: 'Margin loan, up to $50,000', type: 'Variable', label: /^Up to \$50,000$/i, take: ['rate'], basis: 'Rate on the full margin balance. Gold members pay no interest on the first $1,000.' },
      { id: 'mg100', cat: 'Investments', loan: 'Margin loan, $100,000–$1 million', type: 'Variable', label: /^\$100,000 up to \$1 million$/i, take: ['rate'], basis: 'Rate on the full margin balance. Variable.' }
    ]
  },
  {
    id: 'ibkr', lender: 'Interactive Brokers (IBKR Pro)', channel: 'Broker',
    url: 'https://www.interactivebrokers.com/en/trading/margin-rates.php',
    rows: [
      { id: 'mg0', cat: 'Investments', loan: 'Margin loan, up to $100,000', type: 'Variable', label: /^\$?0\s*(?:≤|<|-|–|to)\s*\$?100,000$/i, take: ['rate'], basis: 'IBKR Pro, USD; benchmark + 1.5%. Blended across balance tiers.' },
      { id: 'mg100', cat: 'Investments', loan: 'Margin loan, $100,000–$1 million', type: 'Variable', label: /^\$?100,000\s*(?:<|≤|-|–|to)\s*\$?1,000,000$/i, take: ['rate'], basis: 'IBKR Pro, USD; benchmark + 1%. Blended across balance tiers.' }
    ]
  }
];

// Official US averages from FRED (Federal Reserve Bank of St. Louis), free CSV downloads.
export const BENCH_SERIES = [
  { key: 'card', label: 'Credit card', series: 'TERMCBCCINTNS', src: (d) => `Federal Reserve G.19, accounts assessed interest, ${d}`, fmt: 'month' },
  { key: 'personal', label: 'Personal loan, 24 months', series: 'TERMCBPER24NS', src: (d) => `Federal Reserve G.19, commercial banks, ${d}`, fmt: 'month' },
  { key: 'auto', label: 'New car loan, 60 months', series: 'RIFLPBCIANM60NM', src: (d) => `Federal Reserve G.19, commercial banks, ${d}`, fmt: 'month' },
  { key: 'm30', label: '30-year fixed mortgage', series: 'MORTGAGE30US', src: (d) => `Freddie Mac PMMS, week of ${d}`, fmt: 'day', link: 'https://www.freddiemac.com/pmms' },
  { key: 'm15', label: '15-year fixed mortgage', series: 'MORTGAGE15US', src: (d) => `Freddie Mac PMMS, week of ${d}`, fmt: 'day', link: 'https://www.freddiemac.com/pmms' }
];

// Biggest one-day move we accept before treating a reading as a page-layout change rather than a rate change.
export const MAX_MOVE = { Mortgage: 0.75, HELOC: 1.0, Auto: 1.0, Personal: 2.0, Investments: 1.0, 'Student refi': 1.0 };
export const RANGE = { Mortgage: [2, 12], HELOC: [2, 18], Auto: [1.5, 20], Personal: [3, 36], Investments: [1, 16], 'Student refi': [2, 15] };
// Rows not confirmed for this many days are left off the site.
export const STALE_DAYS = 14;

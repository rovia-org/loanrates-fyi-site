/* Calculators used inside blog guides: <div data-calc="name"></div> in a post.
   tools/blog.mjs runs this file at build time to print the default result into the HTML
   (so it is readable without JavaScript) and inlines it on pages that use a calculator.
   Each entry: title, note, fields [id, label, default, unit ('$', '%' or a word)], run(values) -> rows [label, value]. */
var LRCALC = (function () {
  var usd = function (n) { return (n < 0 ? '−$' : '$') + Math.abs(Math.round(n)).toLocaleString('en-US'); };
  var pct = function (n, d) { return n.toFixed(d == null ? 1 : d) + '%'; };
  var bad = [['Check the numbers', 'One of the entries doesn’t work with the others']];
  return {
    'margin-interest': {
      title: 'Margin interest calculator',
      note: 'Simple daily interest on a flat balance over a 360-day year, the way most brokers charge it. Interest added to your balance makes the real cost slightly higher.',
      fields: [['bal', 'Margin balance', 100000, '$'], ['rate', 'Your margin rate', 10.825, '%'], ['alt', 'Rate to compare with', 5, '%'], ['days', 'Days you will owe it', 365, 'days']],
      run: function (v) {
        var a = v.bal * v.rate / 100 * v.days / 360, b = v.bal * v.alt / 100 * v.days / 360;
        return [['Interest at your rate', usd(a)], ['Per 30 days', usd(v.bal * v.rate / 100 * 30 / 360)], ['Interest at the other rate', usd(b)], [a >= b ? 'You would save' : 'You would pay more by', usd(Math.abs(a - b))]];
      }
    },
    'margin-call': {
      title: 'Margin call calculator',
      note: 'Assumes one loan against one portfolio with a single maintenance requirement. Your broker may set a different requirement for each holding, and can raise it.',
      fields: [['val', 'Portfolio value', 200000, '$'], ['loan', 'Margin loan', 60000, '$'], ['m', 'Maintenance requirement', 30, '%'], ['drop', 'Test a market fall of', 50, '%']],
      run: function (v) {
        if (v.val <= 0 || v.m >= 100) return bad;
        var m = v.m / 100, trig = v.loan / (1 - m), after = v.val * (1 - v.drop / 100), call = Math.max(0, m * after - (after - v.loan)), d = (1 - trig / v.val) * 100;
        return [['Margin call when the portfolio falls to', usd(trig)], ['That is a fall of', d > 0 ? pct(d) : 'You are already below it'], ['Equity after a ' + pct(v.drop, 0) + ' fall', usd(after - v.loan)], ['Cash needed to meet the call then', call ? usd(call) : 'None'], ['Or stock the broker would sell', call ? usd(Math.min(call / m, after)) : 'None']];
      }
    },
    'box-spread': {
      title: 'Box spread loan calculator',
      note: 'Annual rate, compounded yearly. SPX options have a $100 multiplier, so a box with strikes 1,000 points apart repays $100,000. Commissions and fees are not included.',
      fields: [['fv', 'Amount to repay at expiration', 100000, '$'], ['rate', 'Implied annual rate', 5, '%'], ['days', 'Days to expiration', 365, 'days'], ['alt', 'Margin rate to compare with', 10.825, '%']],
      run: function (v) {
        var y = v.days / 365, pv = v.fv / Math.pow(1 + v.rate / 100, y), alt = pv * (Math.pow(1 + v.alt / 100, y) - 1);
        return [['Cash you receive today', usd(pv)], ['Box price to look for (per 1 box, in points)', (pv / 100).toFixed(2)], ['Interest built into the box', usd(v.fv - pv)], ['Interest at the margin rate', usd(alt)], ['Difference', usd(alt - (v.fv - pv))]];
      }
    },
    'sbloc': {
      title: 'SBLOC payment and collateral calculator',
      note: 'Interest-only, on a flat balance. Assumes one advance rate for the whole portfolio; lenders set a rate for each holding.',
      fields: [['val', 'Pledged portfolio', 500000, '$'], ['adv', 'Advance rate', 65, '%'], ['draw', 'Amount you borrow', 200000, '$'], ['sofr', 'SOFR', 4.18, '%'], ['sp', 'Lender’s spread', 3.1, '%']],
      run: function (v) {
        if (v.val <= 0 || v.adv <= 0) return bad;
        var r = v.sofr + v.sp, trig = v.draw / (v.adv / 100), d = (1 - trig / v.val) * 100;
        return [['Most you could borrow', usd(v.val * v.adv / 100)], ['Your interest rate', pct(r, 2)], ['Interest per month', usd(v.draw * r / 1200)], ['Interest per year', usd(v.draw * r / 100)], ['Collateral call after a fall of about', d > 0 ? pct(d) : 'Borrowing more than the limit']];
      }
    },
    'buy-borrow-die': {
      title: 'Buy, borrow, die calculator',
      note: 'Compares selling once now with borrowing once now and never repaying. Interest is added to the loan. Heirs get a stepped-up basis in both cases. No estate tax, state tax, dividends tax or forced sales.',
      fields: [['val', 'Portfolio value', 2000000, '$'], ['basis', 'What you paid for it', 800000, '$'], ['need', 'Cash you need', 300000, '$'], ['g', 'Portfolio growth a year', 6, '%'], ['r', 'Loan rate', 6.5, '%'], ['t', 'Capital gains tax rate', 23.8, '%'], ['y', 'Years until death', 15, 'years']],
      run: function (v) {
        if (v.val <= 0 || v.need > v.val) return bad;
        var gp = Math.max(0, (v.val - v.basis) / v.val), sold = v.need / (1 - gp * v.t / 100), G = Math.pow(1 + v.g / 100, v.y), loan = v.need * Math.pow(1 + v.r / 100, v.y), a = (v.val - sold) * G, b = v.val * G - loan;
        return [['Tax if you sell now', usd(sold - v.need)], ['Heirs receive if you sell', usd(a)], ['Loan balance at the end', usd(loan)], ['Heirs receive if you borrow', usd(b)], [b >= a ? 'Borrowing wins by' : 'Selling wins by', usd(Math.abs(b - a))]];
      }
    },
    'interest-deduction': {
      title: 'Margin interest deduction calculator',
      note: 'Federal only, and only if you itemize. Leave qualified dividends and long-term gains out of investment income unless you elect to tax them as ordinary income.',
      fields: [['int', 'Margin interest paid on money used to buy investments', 8000, '$'], ['inc', 'Interest and non-qualified dividends', 5000, '$'], ['prev', 'Interest carried over from last year', 0, '$'], ['t', 'Your federal tax bracket', 32, '%']],
      run: function (v) {
        var tot = v.int + v.prev, d = Math.min(tot, v.inc);
        return [['Deductible this year', usd(d)], ['Carried to next year', usd(tot - d)], ['Federal tax saved', usd(d * v.t / 100)], ['Your interest cost after tax', usd(v.int - d * v.t / 100)]];
      }
    }
  };
})();

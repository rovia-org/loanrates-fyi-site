# US home purchase mortgage rates by state, county and lender (HMDA 2025)

What US home buyers actually paid on their mortgages in 2025, summarised from the public Home Mortgage Disclosure Act (HMDA) records. Built by loanrates.fyi, where you can explore the same numbers on maps and tables: https://loanrates.fyi/mortgage-rates

## Files
- `states.csv` - 51 rows (50 states + DC)
- `counties.csv` - 1,400 counties with at least 100 loans in the rate sample
- `lenders_by_state.csv` - up to the 15 biggest lenders in each state with at least 50 loans in the rate sample (754 rows)

## Rate sample
Rates, loan amounts, property values, loan-to-value, costs and income use home-purchase loans originated in 2025 that are 30-year fixed, conventional, first lien, owner-occupied, site-built, single-unit, not open-end, not reverse, not business purpose, with an interest rate between 1% and 15%. FHA and VA medians use the same filters with the FHA or VA loan type. `all_home_purchase_loans` and the conventional/fha/va/usda counts cover every originated home-purchase loan of any term.

## Columns
- `loans_in_rate_sample` - loans that meet the rate-sample filters above
- `rate_p10` ... `rate_p90` - interest rate percentiles in percent (`rate_median` is the typical rate: half of buyers paid less)
- `median_loan_amount`, `median_property_value` - US dollars (HMDA reports these rounded to the nearest $10,000 midpoint)
- `median_ltv` - loan-to-value ratio in percent
- `median_total_loan_costs` - HMDA total loan costs at closing in US dollars (points, origination and other lender and third-party costs)
- `median_income_thousands` - borrower income in thousands of US dollars
- `fha_median_rate`, `va_median_rate` - blank where there were too few loans
- `lender_lei` - Legal Entity Identifier of the lender as filed with HMDA

## Source and method
FFIEC HMDA Data Browser, 2025 snapshot dataset, retrieved December 10, 2026. Only summaries were kept; no loan-level rows are included. Medians and quartiles are exact to 0.001 percentage points. Builder-owned lenders often show low rates because of builder buydowns. Full methodology: https://loanrates.fyi/methodology

## License
CC BY 4.0. Please credit "loanrates.fyi" and link to https://loanrates.fyi/mortgage-rates

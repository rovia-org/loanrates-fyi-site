---
license: cc-by-4.0
pretty_name: US Conforming Loan Limits by County 2027
language:
- en
tags:
- finance
- mortgages
- loan-limits
- fhfa
- jumbo-loans
- united-states
size_categories:
- 1K<n<10K
configs:
- config_name: conforming_loan_limits_by_county_2027
  data_files: conforming_loan_limits_by_county_2027.csv
---

# US conforming loan limits by county, 2027

The 2027 Fannie Mae and Freddie Mac loan limits for 1 to 4 unit homes in all 3,235 US counties and county-equivalents, with each county's 2026 one-unit limit and the change. A loan above the limit is a jumbo loan. Rates for your state are on [loanrates.fyi](https://loanrates.fyi/mortgage-rates?utm_source=dataset&utm_medium=data_catalog).

![US conforming loan limits by county, 2027](https://huggingface.co/datasets/LoanRates/us-conforming-loan-limits-by-county-2027/resolve/main/chart.png)

## Key numbers

- Baseline one-unit limit: **$855,400** in 2027, up from $832,750 (+2.7%).
- High-cost ceiling: $1,283,100 (2026: $1,249,125).
- 164 counties and county-equivalents sit above the baseline, most in Alaska, Colorado, Virginia, California, Tennessee and New Jersey (Alaska, Hawaii, Guam and the US Virgin Islands have their own higher baseline).

## Files

- `conforming_loan_limits_by_county_2027.csv`

## Columns

| Column | Meaning |
|---|---|
| state, state_name, county_fips, county_name, cbsa | Where the limit applies (cbsa blank when outside a metro area) |
| one_unit_limit_2027 … four_unit_limit_2027 | 2027 limits in dollars |
| one_unit_limit_2026 | 2026 one-unit limit |
| one_unit_change_usd, one_unit_change_pct | 2027 vs 2026 |
| high_cost_area | yes when the one-unit limit is above $855,400 |
| loanrates_page | State page on loanrates.fyi |

## Source

Federal Housing Finance Agency (FHFA), Conforming Loan Limit Values for 2027 and 2026 (fhfa.gov). Pulled December 2026.

## License

CC BY 4.0. The underlying government data is public domain; please credit loanrates.fyi and link to https://loanrates.fyi/mortgage-rates?utm_source=dataset&utm_medium=data_catalog

More open data on what Americans pay to borrow: [huggingface.co/LoanRates](https://huggingface.co/LoanRates) · [loanrates.fyi](https://loanrates.fyi/?utm_source=dataset&utm_medium=data_catalog)

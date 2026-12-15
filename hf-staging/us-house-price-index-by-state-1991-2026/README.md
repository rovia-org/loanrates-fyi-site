---
license: cc-by-4.0
pretty_name: US House Price Index by State Quarterly 1991–2026
language:
- en
tags:
- finance
- housing
- home-prices
- fhfa
- time-series
- united-states
size_categories:
- 1K<n<10K
configs:
- config_name: house_price_index_by_state_quarterly
  data_files: house_price_index_by_state_quarterly.csv
---

# US house price index by state, quarterly, 1991–2026

FHFA's purchase-only house price index for every state and DC, every quarter from 1991 to Q3 2026, seasonally adjusted and not, with 1-year and 5-year change. Pair it with mortgage rates in your state at [loanrates.fyi](https://loanrates.fyi/mortgage-rates?utm_source=dataset&utm_medium=data_catalog).

![US house price index by state, quarterly, 1991–2026](https://huggingface.co/datasets/LoanRates/us-house-price-index-by-state-1991-2026/resolve/main/chart.png)

## Key numbers

- 5 years to Q3 2026: Connecticut and New Jersey +47%, Wisconsin +43%, New York +42%; DC −5% is the only fall.
- Past year: Alaska +8.2% leads; DC −4.2%, Washington −0.4% and Oregon −0.1% fell.

## Files

- `house_price_index_by_state_quarterly.csv`

## Columns

| Column | Meaning |
|---|---|
| state, state_name | Where |
| year, quarter | Period |
| index_nsa, index_sa | Index (1991 Q1 = 100), not and seasonally adjusted |
| change_1yr_pct, change_5yr_pct | Percent change in the index over 1 and 5 years, as FHFA reports it |
| low_transaction_volume | Flag carried from FHFA where few sales back the estimate |
| loanrates_page | State page on loanrates.fyi |

## Source

Federal Housing Finance Agency, House Price Index, purchase-only indexes by state (fhfa.gov). Pulled December 2026.

## License

CC BY 4.0. The underlying government data is public domain; please credit loanrates.fyi and link to https://loanrates.fyi/mortgage-rates?utm_source=dataset&utm_medium=data_catalog

More open data on what Americans pay to borrow: [huggingface.co/LoanRates](https://huggingface.co/LoanRates) · [loanrates.fyi](https://loanrates.fyi/?utm_source=dataset&utm_medium=data_catalog)

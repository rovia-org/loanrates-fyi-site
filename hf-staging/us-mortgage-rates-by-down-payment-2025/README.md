---
license: cc-by-4.0
pretty_name: US Mortgage Rates by Down Payment 2025 (State and County)
language:
- en
tags:
- finance
- mortgages
- interest-rates
- hmda
- down-payment
- united-states
size_categories:
- 1K<n<10K
configs:
- config_name: rate_by_down_payment_by_state
  data_files: rate_by_down_payment_by_state.csv
- config_name: rate_by_down_payment_by_county
  data_files: rate_by_down_payment_by_county.csv
---

# US mortgage rates by down payment, state and county, 2025

The median interest rate on 2025 home-purchase mortgages, split by how much the buyer put down (from the loan-to-value ratio), for every state and DC and for 1,400 counties. 1.68 million loans. Compare your own quote with buyers in your county at [loanrates.fyi](https://loanrates.fyi/mortgage-rates?utm_source=dataset&utm_medium=data_catalog).

![US mortgage rates by down payment, state and county, 2025](https://huggingface.co/datasets/LoanRates/us-mortgage-rates-by-down-payment-2025/resolve/main/chart.png)

## Key numbers

- Middle state median: 6.49% with 40%+ down, 6.50% with 20–40% down, 6.62% with 10–20% down and 6.62% with under 10% down.
- The gap between small and large down payments is about an eighth of a point in most states.

## Files

- `rate_by_down_payment_by_state.csv`
- `rate_by_down_payment_by_county.csv`

## Columns

| Column | Meaning |
|---|---|
| state, state_name (and county_fips, county_name in the county file) | Where the property is |
| loans_in_rate_sample | First-lien, site-built, home-purchase loans with a reported rate |
| median_rate_all | Median note rate, % |
| median_rate_40pct_plus_down … median_rate_under_10pct_down | Median rate by down payment band (LTV ≤60, 60–80, 80–90, >90) |
| loans_40pct_plus_down … loans_under_10pct_down | Loans in each band |
| median_ltv_pct | Median loan-to-value, % |
| loanrates_page | State or county page on loanrates.fyi |

## Source

CFPB / FFIEC Home Mortgage Disclosure Act (HMDA) data, 2025 Snapshot National Loan-Level Dataset, via the FFIEC HMDA Data Browser API (ffiec.cfpb.gov). Pulled December 2026.

## Caveats

HMDA rates are note rates at closing and do not include points paid.

## License

CC BY 4.0. The underlying government data is public domain; please credit loanrates.fyi and link to https://loanrates.fyi/mortgage-rates?utm_source=dataset&utm_medium=data_catalog

More open data on what Americans pay to borrow: [huggingface.co/LoanRates](https://huggingface.co/LoanRates) · [loanrates.fyi](https://loanrates.fyi/?utm_source=dataset&utm_medium=data_catalog)

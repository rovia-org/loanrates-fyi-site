---
license: cc-by-4.0
pretty_name: US Home Buyer Debt-to-Income Ratios by State 2025
language:
- en
tags:
- finance
- mortgages
- debt-to-income
- hmda
- affordability
- united-states
size_categories:
- n<1K
configs:
- config_name: debt_to_income_by_state
  data_files: debt_to_income_by_state.csv
---

# Debt-to-income of US home buyers by state, 2025

How stretched 2025 home buyers were: the count of home-purchase mortgages at each debt-to-income (DTI) ratio reported in HMDA, for every state, DC and the US, with the share under 36%, 36–43% and 44% or more. 1.67 million loans. See what buyers pay in your state at [loanrates.fyi](https://loanrates.fyi/mortgage-rates?utm_source=dataset&utm_medium=data_catalog).

![Debt-to-income of US home buyers by state, 2025](https://huggingface.co/datasets/LoanRates/us-mortgage-debt-to-income-by-state-2025/resolve/main/chart.png)

## Key numbers

- US: 38.4% of buyers under 36% DTI, 31.9% at 36–43%, **29.7% at 44% or more**.
- Most stretched: Hawaii (41.1% at 44%+), California 36.6%, Florida 36.6%, Nevada 35.7%, Utah 34.1%.
- Least: West Virginia 21.1%, North Dakota 21.7%, DC 22.4%.
- 49% DTI alone holds 7.6% of all loans, just under the 50% cap many lenders use.

## Files

- `debt_to_income_by_state.csv`

## Columns

| Column | Meaning |
|---|---|
| state, state_name | Two-letter code and name; US row = national total |
| loans_with_dti_reported | Loans with a DTI value |
| count_dti_under_20 … count_dti_over_60 | Loans in each DTI value or band, exactly as HMDA reports them (single values from 36 to 49) |
| share_under_36_pct, share_36_to_43_pct, share_44_plus_pct | Shares of loans_with_dti_reported |
| loanrates_page | State page on loanrates.fyi |

## Source

CFPB / FFIEC Home Mortgage Disclosure Act (HMDA) data, 2025 Snapshot National Loan-Level Dataset, via the FFIEC HMDA Data Browser API (ffiec.cfpb.gov). Pulled December 2026.

## Caveats

First-lien home-purchase loans only.

## License

CC BY 4.0. The underlying government data is public domain; please credit loanrates.fyi and link to https://loanrates.fyi/mortgage-rates?utm_source=dataset&utm_medium=data_catalog

More open data on what Americans pay to borrow: [huggingface.co/LoanRates](https://huggingface.co/LoanRates) · [loanrates.fyi](https://loanrates.fyi/?utm_source=dataset&utm_medium=data_catalog)

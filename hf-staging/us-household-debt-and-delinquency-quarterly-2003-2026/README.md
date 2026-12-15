---
license: other
license_name: new-york-fed-terms-of-use
license_link: https://www.newyorkfed.org/terms-of-use
pretty_name: US Household Debt and Delinquency Quarterly 2003–2026
language:
- en
tags:
- finance
- household-debt
- delinquency
- macroeconomics
- time-series
- united-states
size_categories:
- n<1K
configs:
- config_name: household_debt_and_delinquency_quarterly
  data_files: household_debt_and_delinquency_quarterly.csv
---

# US household debt and delinquency, quarterly, 2003–2026

Total US household debt by type, in trillions of dollars, and the share of each type 90+ days delinquent, every quarter from 2003 to Q3 2026. State detail: [debt per person by state](https://huggingface.co/datasets/LoanRates/us-household-debt-per-person-by-state-2003-2025). What it all costs: [loanrates.fyi/report](https://loanrates.fyi/report?utm_source=dataset&utm_medium=data_catalog).

![US household debt and delinquency, quarterly, 2003–2026](https://huggingface.co/datasets/LoanRates/us-household-debt-and-delinquency-quarterly-2003-2026/resolve/main/chart.png)

## Key numbers

- Q3 2026: **$19.1 trillion** in total, $13.4 trillion of it mortgages.
- 12.9% of card balances and 10.9% of student loan balances are 90+ days late.

## Files

- `household_debt_and_delinquency_quarterly.csv`

## Columns

| Column | Meaning |
|---|---|
| quarter | YYYY-Qn |
| *_trillion_usd | Balance by type, trillions of dollars |
| *_90plus_pct | Percent of that balance 90+ days delinquent |

## Source

Federal Reserve Bank of New York, Household Debt and Credit Report (Q3 2026 data), New York Fed Consumer Credit Panel / Equifax. Pulled December 2026.

## License

Published under the New York Fed's terms of use (newyorkfed.org/terms-of-use), not CC BY. Cite: "Source: New York Fed Consumer Credit Panel / Equifax". Compilation and cleaning by loanrates.fyi, https://loanrates.fyi/report?utm_source=dataset&utm_medium=data_catalog

More open data on what Americans pay to borrow: [huggingface.co/LoanRates](https://huggingface.co/LoanRates) · [loanrates.fyi](https://loanrates.fyi/?utm_source=dataset&utm_medium=data_catalog)

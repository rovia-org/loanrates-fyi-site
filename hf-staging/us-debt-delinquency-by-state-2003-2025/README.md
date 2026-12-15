---
license: other
license_name: new-york-fed-terms-of-use
license_link: https://www.newyorkfed.org/terms-of-use
pretty_name: US Debt Delinquency (90+ Days) by State 2003–2025
language:
- en
tags:
- finance
- delinquency
- credit-risk
- credit-cards
- student-loans
- time-series
- united-states
size_categories:
- 1K<n<10K
configs:
- config_name: debt_90plus_delinquent_by_state_2003_2025
  data_files: debt_90plus_delinquent_by_state_2003_2025.csv
---

# Share of debt 90+ days late by state, 2003–2025

The percent of each kind of debt that is 90 or more days delinquent, for every state, DC, Puerto Rico and the US, at the end of each year from 2003 to 2025: auto loans, credit cards, mortgages and student loans. If you are behind, our guide [When you can't make your payments](https://loanrates.fyi/blog/cant-make-your-payments?utm_source=dataset&utm_medium=data_catalog) covers the options.

![Share of debt 90+ days late by state, 2003–2025](https://huggingface.co/datasets/LoanRates/us-debt-delinquency-by-state-2003-2025/resolve/main/chart.png)

## Key numbers

- US 2025: credit cards **12.4%** of balances 90+ days late, student loans 8.3%, auto 5.2%, mortgages 0.9%.
- Mortgage delinquency peaked at 8.7% in 2009.
- Student-loan delinquency fell below 1% in 2020–2024 because of the federal payment pause and reporting rules, then jumped back to 8.3% in 2025.

## Files

- `debt_90plus_delinquent_by_state_2003_2025.csv`

## Columns

| Column | Meaning |
|---|---|
| state, state_name | Two-letter code; US = national |
| year | Q4 of each year |
| auto_loan_90plus_pct, credit_card_90plus_pct, mortgage_90plus_pct, student_loan_90plus_pct | Percent of balance 90+ days delinquent |
| loanrates_page | State page on loanrates.fyi |

## Source

Federal Reserve Bank of New York, Household Debt and Credit Report, state-level data (area_report_by_year.xlsx), from the New York Fed Consumer Credit Panel / Equifax. Pulled December 2026.

## License

Published under the New York Fed's terms of use (newyorkfed.org/terms-of-use), not CC BY. Cite: "Source: New York Fed Consumer Credit Panel / Equifax". Compilation and cleaning by loanrates.fyi, https://loanrates.fyi/report?utm_source=dataset&utm_medium=data_catalog

More open data on what Americans pay to borrow: [huggingface.co/LoanRates](https://huggingface.co/LoanRates) · [loanrates.fyi](https://loanrates.fyi/?utm_source=dataset&utm_medium=data_catalog)

---
license: other
license_name: new-york-fed-terms-of-use
license_link: https://www.newyorkfed.org/terms-of-use
pretty_name: US Household Debt per Person by State 2003–2025
language:
- en
tags:
- finance
- household-debt
- credit-cards
- student-loans
- auto-loans
- time-series
- united-states
size_categories:
- 1K<n<10K
configs:
- config_name: debt_per_person_by_state_2003_2025
  data_files: debt_per_person_by_state_2003_2025.csv
---

# US household debt per person by state, 2003–2025

23 years of debt per adult with a credit report, for every state, DC, Puerto Rico and the US: mortgage, auto loan, credit card, student loan and total, at the end of each year. A panel version of our [2025 snapshot](https://huggingface.co/datasets/LoanRates/us-household-debt-per-person-by-state). See what borrowing costs where you live at [loanrates.fyi/report](https://loanrates.fyi/report?utm_source=dataset&utm_medium=data_catalog).

![US household debt per person by state, 2003–2025](https://huggingface.co/datasets/LoanRates/us-household-debt-per-person-by-state-2003-2025/resolve/main/chart.png)

## Key numbers

- US total per person: $32,840 in 2003, $52,010 at the 2008 peak, **$63,200 in 2025**.
- Student debt per person grew five-fold, $1,060 to $5,460; card debt $2,960 to $4,350.
- DC is highest in 2025 ($102,400 per person), Mississippi among the lowest ($41,450).

## Files

- `debt_per_person_by_state_2003_2025.csv`

## Columns

| Column | Meaning |
|---|---|
| state, state_name | Two-letter code; US = national |
| year | Balance at year end (Q4) |
| auto_loan_usd, credit_card_usd, mortgage_usd, student_loan_usd | Balance per person with a credit report, dollars |
| total_debt_usd | All debt including home-equity lines and other |
| loanrates_page | State page on loanrates.fyi |

## Source

Federal Reserve Bank of New York, Household Debt and Credit Report, state-level data (area_report_by_year.xlsx), from the New York Fed Consumer Credit Panel / Equifax. Pulled December 2026.

## License

Published under the New York Fed's terms of use (newyorkfed.org/terms-of-use), not CC BY. Cite: "Source: New York Fed Consumer Credit Panel / Equifax". Compilation and cleaning by loanrates.fyi, https://loanrates.fyi/report?utm_source=dataset&utm_medium=data_catalog

More open data on what Americans pay to borrow: [huggingface.co/LoanRates](https://huggingface.co/LoanRates) · [loanrates.fyi](https://loanrates.fyi/?utm_source=dataset&utm_medium=data_catalog)

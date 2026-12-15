---
license: cc-by-4.0
pretty_name: US Consumer Loan Interest Rates Quarterly 1994–2026
language:
- en
tags:
- finance
- interest-rates
- credit-cards
- auto-loans
- personal-loans
- time-series
- united-states
size_categories:
- n<1K
configs:
- config_name: consumer_loan_rates_quarterly
  data_files: consumer_loan_rates_quarterly.csv
---

# US consumer loan interest rates, quarterly, 1994–2026

Average interest rates on credit cards, new-car loans and 24-month personal loans at US commercial banks, plus finance-company car loan rates, terms and amounts, every quarter from late 1994 to Q3 2026. Compare today's rates at [loanrates.fyi/rates](https://loanrates.fyi/rates?utm_source=dataset&utm_medium=data_catalog).

![US consumer loan interest rates, quarterly, 1994–2026](https://huggingface.co/datasets/LoanRates/us-consumer-loan-interest-rates-quarterly-1994-2026/resolve/main/chart.png)

## Key numbers

- Q3 2026: credit cards **22.4%** on accounts charged interest (21.2% on all accounts), 24-month personal loans 11.9%, 60-month new-car loans 7.5%.
- Card rates were about 13% in 2013 and rose above 20% from 2023.
- Finance-company new-car loans average 66.6 months and $42,734.

## Files

- `consumer_loan_rates_quarterly.csv`

## Columns

| Column | Meaning |
|---|---|
| quarter, year, q | Period |
| new_car_60mo_bank_pct, new_car_72mo_bank_pct | Commercial bank new-car loan rates |
| credit_card_all_accounts_pct, credit_card_accounts_assessed_interest_pct | Card rates on all accounts and on accounts charged interest |
| personal_loan_24mo_bank_pct | 24-month personal loan rate |
| new_car_finance_company_pct, _term_months, _amount_financed_usd | Auto finance company new-car loans |

## Source

Board of Governors of the Federal Reserve System, G.19 Consumer Credit release, Terms of Credit (Data Download Program). Pulled December 2026.

## Caveats

Some series start later than 1994 or were discontinued; blanks mean no value that quarter. Finance-company series are reported at a lag.

## License

CC BY 4.0. The underlying government data is public domain; please credit loanrates.fyi and link to https://loanrates.fyi/rates?utm_source=dataset&utm_medium=data_catalog

More open data on what Americans pay to borrow: [huggingface.co/LoanRates](https://huggingface.co/LoanRates) · [loanrates.fyi](https://loanrates.fyi/?utm_source=dataset&utm_medium=data_catalog)

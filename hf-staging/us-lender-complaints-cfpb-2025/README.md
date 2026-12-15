---
license: cc-by-4.0
pretty_name: US Lender Complaints to the CFPB 2025
language:
- en
tags:
- finance
- consumer-protection
- complaints
- mortgages
- credit-cards
- cfpb
- united-states
size_categories:
- 1K<n<10K
configs:
- config_name: complaints_by_company
  data_files: complaints_by_company.csv
- config_name: complaints_by_state
  data_files: complaints_by_state.csv
- config_name: complaints_by_issue
  data_files: complaints_by_issue.csv
- config_name: company_responses
  data_files: company_responses.csv
---

# Complaints about lenders to the CFPB, 2025

Every complaint the Consumer Financial Protection Bureau received in 2025 about mortgages, vehicle loans, student loans, personal and payday loans and credit cards, counted by company, state, issue and how the company responded. Know your rights before you borrow: [Borrower rights and loan scams](https://loanrates.fyi/blog/borrower-rights-and-loan-scams?utm_source=dataset&utm_medium=data_catalog).

![Complaints about lenders to the CFPB, 2025](https://huggingface.co/datasets/LoanRates/us-lender-complaints-cfpb-2025/resolve/main/chart.png)

## Key numbers

- 2025 complaints: credit cards 89,978; mortgages 24,697; student loans 21,275; vehicle loans and leases 20,768; personal, payday and title loans 13,137.
- Most mortgage complaints were about trouble during the payment process.

## Files

- `complaints_by_company.csv`
- `complaints_by_state.csv`
- `complaints_by_issue.csv`
- `company_responses.csv`

## Columns

| Column | Meaning |
|---|---|
| product | CFPB product category |
| company / state / issue / company_response | The split used in each file |
| complaints_2025 | Complaints received in 2025 |
| timely_response_pct | Share the company answered on time (company file) |
| share_of_product_complaints_pct | Company share of that product's complaints |

## Source

Consumer Financial Protection Bureau, Consumer Complaint Database (consumerfinance.gov/data-research/consumer-complaints), complaints received January 1 to December 31, 2025. Pulled December 2026.

## Caveats

Complaints are not verified by the CFPB. Raw counts grow with a company's size, so do not read a high count as a high complaint rate. Mortgage servicers attract complaints for loans they service, not only loans they made.

## License

CC BY 4.0. The underlying government data is public domain; please credit loanrates.fyi and link to https://loanrates.fyi/blog/borrower-rights-and-loan-scams?utm_source=dataset&utm_medium=data_catalog

More open data on what Americans pay to borrow: [huggingface.co/LoanRates](https://huggingface.co/LoanRates) · [loanrates.fyi](https://loanrates.fyi/?utm_source=dataset&utm_medium=data_catalog)

---
license: cc-by-4.0
pretty_name: US Mortgage Approval and Denial Rates by State 2025
language:
- en
tags:
- finance
- mortgages
- lending
- hmda
- credit-access
- united-states
size_categories:
- n<1K
configs:
- config_name: outcomes_by_state_and_purpose
  data_files: outcomes_by_state_and_purpose.csv
- config_name: outcomes_by_state_and_loan_type
  data_files: outcomes_by_state_and_loan_type.csv
---

# US mortgage approval and denial rates by state, 2025

How every 2025 mortgage application ended, in each state and DC: originated, approved but not taken, denied, withdrawn or closed as incomplete. Split two ways: by loan purpose (home purchase, refinance, cash-out refinance, home improvement, other) and by loan type (conventional, FHA, VA, USDA). Built from the full HMDA 2025 filing by [loanrates.fyi](https://loanrates.fyi/mortgage-rates?utm_source=dataset&utm_medium=data_catalog).

![US mortgage approval and denial rates by state, 2025](https://huggingface.co/datasets/LoanRates/us-mortgage-approval-denial-rates-by-state-2025/resolve/main/chart.png)

## Key numbers

- US home-purchase denial rate: **13.4%** of 5.3 million applications.
- Highest home-purchase denial rates: Mississippi 25.0%, Louisiana 24.3%, West Virginia 20.7%, Kentucky 19.8%, New Mexico 19.6%.
- Lowest: Alaska 6.5%, North Dakota 7.2%, Nebraska 7.3%, Idaho 7.8%, Minnesota 8.0%.
- Refinances are denied more often (20.4%, cash-out 30.1%); home-improvement loans 34.8%.
- By loan type (all purposes): conventional 23.2%, FHA 21.8%, VA 16.1%, USDA 12.6%.

## Files

- `outcomes_by_state_and_purpose.csv`
- `outcomes_by_state_and_loan_type.csv`

## Columns

| Column | Meaning |
|---|---|
| state, state_name | Two-letter code and name; US row = national total |
| loan_purpose / loan_type | The split used in that file |
| applications | All applications with a final action in 2025 (purchased loans and preapprovals excluded) |
| originated, approved_not_accepted, denied, withdrawn, incomplete | Count of applications by final action |
| denial_rate_pct | denied ÷ (originated + approved_not_accepted + denied) |
| originated_share_of_applications_pct | originated ÷ applications |
| loanrates_page | The state page on loanrates.fyi |

## Source

CFPB / FFIEC Home Mortgage Disclosure Act (HMDA) data, 2025 Snapshot National Loan-Level Dataset, via the FFIEC HMDA Data Browser API (ffiec.cfpb.gov). Pulled December 2026.

## Caveats

Denial rate leaves out withdrawn and incomplete files, which is the convention CFPB uses. A loan type split counts all purposes together.

## License

CC BY 4.0. The underlying government data is public domain; please credit loanrates.fyi and link to https://loanrates.fyi/mortgage-rates?utm_source=dataset&utm_medium=data_catalog

More open data on what Americans pay to borrow: [huggingface.co/LoanRates](https://huggingface.co/LoanRates) · [loanrates.fyi](https://loanrates.fyi/?utm_source=dataset&utm_medium=data_catalog)

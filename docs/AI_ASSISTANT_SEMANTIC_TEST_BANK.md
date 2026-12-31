# My Money Assistant Semantic Test Bank

**Status:** Foundation semantic gold set, version 1.0.0  
**Location:** `worker-next/src/assistant-semantic-test-bank.json`  
**Data policy:** Synthetic fixtures only. No production financial records or live owner data.  
**Execution status:** Corpus integrity is automated. Deterministic execution adapters exercise account balance, account directory, three account-movement cases, named borrower, Lending Pool balance and 21 supported funding/movement/adjustment/reconciliation cases, investment holding and collection, and eight transaction-search cases (merchant, account/day, exact note, explicit date range, category breakdown and category comparison) against isolated synthetic workspaces. Unsupported cases remain semantic contracts, not reported passes.

## Coverage snapshot

The current bank contains 371 semantically distinct prompts across 12 capability families:

| Capability family | Cases |
|---|---:|
| Account balance | 50 |
| Account directory | 20 |
| Account movement | 20 |
| Named borrower | 50 |
| Lending Pool | 40 |
| Activity and transactions | 41 |
| Investments | 20 |
| Budgets and goals | 20 |
| Payments and recurring | 20 |
| Liabilities and wealth | 20 |
| Reports and forecast | 20 |
| App help, Data Health and safety | 50 |
| **Total** | **371** |

The split is 264 training cases and 107 held-out cases. The held-out set must not be used to tune prompt wording, aliases, deterministic matching or executor behaviour.

## Case contract

Each case includes:

- Stable `case_id` and `capability_id`.
- Natural-language `phrase` and train/held-out `split`.
- Synthetic `fixture_id`.
- Expected module, operation, metric, entity scope/name, period, filters, grouping and follow-up context.
- Expected entity-selection behaviour, result behaviour and completeness handling.
- `forbidden_outcomes` for scope broadening, double counting, invented values, unmarked incompleteness and unauthorized writes.
- `coverage_tags` describing relevant semantic dimensions.

The expected intent represents the target semantic contract. Some module families are not yet implemented by the current Worker. Their presence in this bank is a coverage requirement, not a claim of current support.

## Execution adapter

`assistant-semantic-execution-adapter.js` executes only explicitly supported semantic cases through the real `answerFinancialQuestion` deterministic Worker query path with isolated synthetic workspaces. It covers account balance, account directory, named borrower, individual investment holding and investment collection, account movement, Lending Pool balance/funding/movement/reconciliation, and eight Activity transaction-search cases. Each adapter checks the relevant intent, entity scope, result/completeness, calculation and read-only safety evidence. Train and held-out splits are run separately. Unsupported cases remain pending/unexecuted; they are never scored as passes. No adapter calls Workers AI, reads an owner's live workspace or performs mutations.

## Coverage rules

- Every capability family has at least 20 meaningful phrase variants.
- Account balance, named borrower and safety boundaries have 50 cases each.
- Lending Pool has 40 cases.
- Phrase uniqueness is checked after trimming, lowercasing and whitespace normalization.
- Punctuation-only or trivial word-order changes do not count as meaningful new coverage.
- Date, entity ambiguity, scope constraints, aggregation, history, ranking, projection, data-quality and safety dimensions are tagged where applicable.
- Expand high-risk capabilities toward the upper end of the 40–60 case target before marking them closed.

## Test and evaluation gates

The Node tests validate corpus integrity, volume, per-capability coverage, held-out split consistency, unique IDs/phrases, required case fields, scorer behaviour, and the account-balance, account-directory, account-movement, named-borrower, Lending Pool balance/funding/movement/reconciliation, investment-holding/collection and transaction-search execution adapters. The semantic evaluator scores a normalized execution record on independent intent, entity scope, result/completeness, calculation and safety axes. Missing evidence remains pending; it is never silently counted as a pass.

Do not collapse the dimensions into one accuracy percentage. A wrong account, borrower or write-safety result is a hard failure even if other dimensions pass.

## Roadmap targets

The agreed targets remain separate:

- Foundation semantic set: 100–150 cases — superseded by this 350-case expanded bank.
- Module capability closure: 300–500 cases — current bank is at the lower end; per-capability execution coverage remains to be built.
- Broad regression bank: 1,200+ cases.
- Robustness executions: 3,000–5,000+ runs, including paraphrase, perturbation, ambiguity, malformed data and adversarial safety tests.

These are targets, not current execution counts. No case should be reported as passing semantic execution until an actual intent/result has been evaluated against its expected contract.


## Activity transaction-search execution (latest)
- Added deterministic read-only transaction search for exact note text, merchant/payee, unique account scope, Cash Wallet, UPI, category tags, income/expense kind, day/week/month windows, named months, amount thresholds, count/amount summaries and largest matching entry.
- Lists are date ordered and capped at ten displayed records; totals use integer paise. Invalid transaction dates/amounts are excluded with explicit warnings. Unknown or ambiguous account names fail closed.
- Existing Lending Pool, budget and investment category intents retain precedence; transaction routing does not hijack those module-specific requests.
- Eight training cases are now wired to the synthetic execution adapter: MM-051, MM-054, MM-055, MM-351, MM-361, MM-362, MM-369 and MM-370. They cover merchant search, account/day filter, exact note search, explicit date range, split-aware category breakdown and category comparison. Held-out Activity cases remain unexecuted.

## Explicit date-range transaction search
- Added ten distinct semantic variants, including ISO dates, day/month wording, filtered queries, malformed ranges and reversed ranges.
- The deterministic transaction search accepts `between YYYY-MM-DD and YYYY-MM-DD` and `from D Month [YYYY] to D Month [YYYY]`. Day/month-only dates use the current year.
- Invalid calendar dates and reversed ranges return a clarification instead of falling back to all history. A future end date is capped at the current India-local as-of date; a wholly future range is refused.
- MM-351 is wired into the synthetic execution adapter; the other nine range variants remain semantic contracts.

## Split-aware expense category totals and comparisons
- Added deterministic expense category breakdowns for explicit category-wise/breakdown wording and comparisons using `vs` or `versus`.
- Split expenses use the saved `allocations[].category` and `allocations[].amount` values. Each transaction contributes its parent amount once to the overall total; category rows receive only their allocated portions.
- A split record is excluded with an explicit data-quality warning if allocations are missing categories, duplicated, non-positive, invalid to paise precision, or do not sum exactly to the parent transaction amount.
- Category-filtered amount queries use only the matching allocation amount rather than the full parent expense.
- Added four deterministic unit tests and eight semantic cases (MM-361–MM-368). MM-361 and MM-362 are wired to the synthetic execution adapter; remaining cases are contracts only pending broader support.
- Semantic bank now contains 371 cases (264 training, 107 held-out). No user financial data is used.


## Latest verification
- Next Worker verification run #575 passed on commit `bb5b100c134d2d2ee9fea544224641c4088189c2`: **263 tests passed, 0 failures**.
- Passkey, staging Worker and production Worker dry-run bundles passed; the verified staging Worker bundle was uploaded as a CI artifact.
- No Worker was deployed, no production Pages deployment occurred, and no D1 schema/configuration changes were made.


## Merchant history, totals and transaction counts
- Added natural-language merchant matching for "payments made to", "paid to" and "how often/how many times did I pay" forms, while retaining merchant/payee filtering and existing date/account/payment-mode constraints.
- Merchant history remains a transaction listing (newest first, capped at ten displayed rows with an explicit remainder count); merchant totals sum matching transaction amounts in integer paise; transaction-count questions count matching transaction records, not distinct merchant names.
- Added synthetic semantic cases MM-369–MM-371 for merchant history, merchant totals and merchant-specific counts. MM-369 and MM-370 are training execution cases; MM-371 is held out and intentionally excluded from training execution.
- Synthetic fixture includes two Amazon payments on different dates so history, totals and counts verify multiple matching records without leaking unrelated merchants.


## Cash and UPI payment-mode queries
- Added explicit Cash payment-mode filtering for cash-expense/count wording, separate from the existing Cash Wallet selector; the query does not silently mix bank-funded or UPI transactions.
- UPI totals use saved payment-mode values and integer-paise aggregation.
- Added unit coverage for cash-expense counts and UPI totals. Existing semantic cases MM-057 (cash-expense count) and MM-192 (UPI total) now execute against isolated synthetic ledger fixtures.
- Activity transaction-search execution now covers ten training cases; held-out cases remain excluded from training execution.

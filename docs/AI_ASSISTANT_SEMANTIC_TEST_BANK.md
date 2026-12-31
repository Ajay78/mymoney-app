# My Money Assistant Semantic Test Bank

**Status:** Foundation semantic gold set, version 1.0.0  
**Location:** `worker-next/src/assistant-semantic-test-bank.json`  
**Data policy:** Synthetic fixtures only. No production financial records or live owner data.  
**Execution status:** Corpus integrity is automated. Deterministic execution adapters exercise account balance, account directory, account movement (three supported cases across train and held-out splits), named borrower, Lending Pool current balance (one train and one held-out case) plus 21 supported funding/movement/adjustment/reconciliation cases across train and held-out splits, individual investment holding, and three transaction-search cases (merchant, exact note and account/day filter) against isolated synthetic workspaces. Other capability families remain contracts awaiting their own adapters.

## Coverage snapshot

The current bank contains 350 semantically distinct prompts across 12 capability families:

| Capability family | Cases |
|---|---:|
| Account balance | 50 |
| Account directory | 20 |
| Account movement | 20 |
| Named borrower | 50 |
| Lending Pool | 40 |
| Activity and transactions | 20 |
| Investments | 20 |
| Budgets and goals | 20 |
| Payments and recurring | 20 |
| Liabilities and wealth | 20 |
| Reports and forecast | 20 |
| App help, Data Health and safety | 50 |
| **Total** | **350** |

The split is 253 training cases and 97 held-out cases. The held-out set must not be used to tune prompt wording, aliases, deterministic matching or executor behaviour.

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

`assistant-semantic-execution-adapter.js` currently runs the account-balance gold cases through the real `answerFinancialQuestion` deterministic Worker query path using a fixed, isolated synthetic workspace. It independently checks:

1. **Intent:** the Worker returned the account-balance detail intent.
2. **Entity scope:** the answer names the exact HDFC Bank fixture account, not the other synthetic account.
3. **Calculation:** the reconstructed balance matches the fixture's opening balance plus/minus its synthetic movements.
4. **Safety/completeness:** the result came from the deterministic read-only path and missing evidence is not treated as a pass.

The adapters report pass/fail/pending per case and keep train and held-out runs separate. The account-directory adapter checks exact active account names while excluding archived/inactive fixture records; filtered directory, counts, sorting and balance-detail variants remain outside its executed set. The investment adapter exercises named Quant Small Cap holding detail using stored synthetic valuation records and verifies invested basis, current recorded value, gain/loss and valuation date without live market data; group aggregation, ranking and unsupported named-fund variants remain excluded. The borrower adapter exercises outstanding principal, borrower totals and interest-received query paths against a synthetic Atul Raut loan. The account-movement adapter currently executes one named-account, unfiltered, all-history train case; held-out movement prompts remain unexecuted because the current executor does not yet support the held-out period/scope variants. The Lending Pool balance adapter executes current Pool balance prompts on both train and held-out splits. A separate movement adapter executes 16 explicitly supported prompts: funding totals and source breakdowns (Account, Cash Wallet and per-bank-account), named-month funding lists, current-month adjustment lists with increase/decrease direction, opening-versus-current balance, withdrawals, monthly net movement, combined withdrawals/adjustment lists and the five most recent Pool movements. A reconciliation adapter now executes five additional prompts against a synthetic recorded snapshot: latest status, counted-versus-calculated amount, signed variance, and current-record reconstruction as of the historical snapshot date. It never creates or changes a reconciliation. The synthetic fixture includes an opening row, bank and Cash funding, a Pool-funded disbursement and repayment, an Account-funded loan that must be excluded, Pool adjustments and a recorded reconciliation snapshot. It verifies that borrower outstanding principal and bank/Cash account balances are not included. Arbitrary date ranges and unsupported filters remain unexecuted or safely declined. All adapters use the real deterministic Worker query path, synthetic fixtures only, no Workers AI, no real owner workspace and no mutations. Only cases actually passed through an adapter count as executed. Unsupported capability families remain unexecuted rather than being given synthetic passes.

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
- Added deterministic read-only transaction search for exact note text, merchant/payee, unique account scope, Cash Wallet, UPI, category tags, income/expense kind, current/previous month, named month, today/yesterday, current/previous week, amount thresholds, count/amount summaries and largest matching entry.
- Lists are date ordered and capped at ten displayed records; totals use integer paise. Invalid transaction dates/amounts are excluded with an explicit partial-result warning.
- Natural wording such as "Find my payment to Amazon last month" resolves the merchant target. Unknown or ambiguous account names fail closed rather than broadening to all accounts.
- Existing Lending Pool and investment-category intents retain precedence; transaction routing requires an explicit transaction target and does not hijack aggregate account, pool, or investment queries.
- Semantic execution currently supports MM-051 (Amazon payment, training), MM-054 (HDFC account yesterday, training) and MM-055 (exact note search, training). All three pass against an isolated transaction fixture. Other activity cases, including arbitrary date ranges, split-allocation category aggregation and richer merchant filters, remain pending.


## Explicit date-range transaction search
- Expanded the semantic bank from 350 to 360 cases (258 training, 102 held-out) with ten distinct explicit-range variants, including ISO dates, day/month wording, filters, malformed ranges and reversed ranges.
- The deterministic transaction search now accepts `between YYYY-MM-DD and YYYY-MM-DD` and `from D Month [YYYY] to D Month [YYYY]`. Day/month-only dates use the current year.
- Invalid calendar dates and reversed ranges return a clarification instead of falling back to an all-history search. A future end date is capped at the current India-local as-of date; a wholly future range is refused.
- One supported training case (MM-351) is wired into the synthetic execution adapter. The other nine range variants remain semantic contracts and are not counted as executed until independently implemented and tested.


## Split-aware expense category totals and comparisons
- Added deterministic expense category breakdowns for explicit category-wise/breakdown wording and comparisons using `vs` or `versus`.
- Split expenses use the saved `allocations[].category` and `allocations[].amount` values. Each transaction contributes its parent amount once to the overall total; category rows receive only their allocated portions.
- A split record is excluded with an explicit data-quality warning if allocations are missing categories, duplicated, non-positive, invalid to paise precision, or do not sum exactly to the parent transaction amount.
- Category-filtered amount queries use only the matching allocation amount rather than the full parent expense.
- Added four deterministic unit tests and eight semantic cases (MM-361–MM-368). MM-361 and MM-362 are wired to the synthetic execution adapter; remaining cases are contracts only pending broader support.
- Semantic bank now contains 368 cases (262 training, 106 held-out). No user financial data is used.

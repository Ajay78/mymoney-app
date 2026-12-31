# Assistant Semantic Execution — Process and Status

**Status date:** 2026-12-31  
**Workstream:** PR #415 — Assistant: establish synthetic semantic test bank  
**Branch:** `assistant/semantic-test-bank-foundation`  
**Current verified head before this documentation update:** `58b50aab62a6f3af7cffa376fd9183b4ad7d2bcd`

This is the working record of what the semantic-testing process contains, what is implemented and executable today, and what remains planned or incomplete. It deliberately distinguishes test-bank contracts from capabilities actually executed by the Worker.

## 1. Purpose and operating principles

The semantic bank is intended to measure whether the assistant understands natural-language financial questions and returns correct, complete, safe answers. It is not a prompt-example collection and it is not evidence that every listed capability is implemented.

- The Worker remains the authority for financial data, deterministic calculations, scope resolution and safety.
- Tests use synthetic workspace fixtures only. No production financial data is used.
- The assistant is read-only. No test or implementation in this workstream authorizes assistant-created financial writes.
- Money calculations use integer paise and stored app records; no live market data is required.
- Missing evidence is **pending**, not a pass.
- Held-out cases are kept separate from training cases to reduce overfitting.
- Authentication, owner isolation, consent, write guards, feature flags and environment separation must not be weakened.
- CI bundle steps are dry runs. Passing CI is not a deployment.

## 2. Semantic bank inventory

The bank currently contains **371 cases across 12 capability families**:

| Capability family | Cases |
|---|---:|
| Accounts — balance | 50 |
| Accounts — directory | 20 |
| Accounts — movement | 20 |
| Lending — borrower | 50 |
| Lending — pool | 40 |
| Activity — transactions | 38 |
| Investments — holding | 20 |
| Budgets and goals | 20 |
| Payments and recurring | 20 |
| Liabilities and wealth | 20 |
| Reports and forecast | 20 |
| Help, health and safety | 50 |
| **Total** | **371** |

**Split:** 264 training cases and 107 held-out cases.

Each case records a stable ID, natural-language phrase, capability family, split, synthetic fixture ID, expected intent fields, expected selection/result/completeness, forbidden outcomes and coverage tags. Phrase uniqueness is checked after trimming, lowercasing and whitespace normalization.

The bank's coverage tags represent semantic dimensions such as time period, scope constraints, entity ambiguity, count, amount metric, listing/history, comparison/movement, ranking, projection/schedule, write safety, data quality/provenance, lending semantics and money boundaries.

The counts above describe the bank only. They do **not** mean all 371 cases are executable or passing.

## 3. Test and evaluation process

1. **Author the case.** Give it a stable ID, a realistic phrase, capability, split, fixture and expected semantic/result contract.
2. **Validate the bank.** Check required fields, unique IDs and phrases, valid splits, capability minimums and required coverage tags.
3. **Provide a synthetic fixture.** Include only the records needed to prove the behavior; avoid production data.
4. **Connect a supported execution adapter.** An adapter invokes the deterministic implementation against the fixture and converts the observed result into evidence.
5. **Score independently.** The evaluator scores intent, entity scope, result/completeness, calculation and safety. Missing evidence remains pending.
6. **Keep held-out cases isolated.** Do not silently promote held-out phrases into training execution.
7. **Run CI.** Unit tests and Worker/D1 checks run, then passkey, staging and production Worker bundles are built as dry runs. A staging bundle artifact may be uploaded by CI; this is not a deployment.
8. **Record the result accurately.** State the exact head, run, pass/fail counts, executable case IDs, held-out status and deployment state.

## 4. Implemented deterministic query slices

### Accounts
- Account balance and account directory semantic adapters exist.
- Account movement detail supports exact/unique account resolution, date windows, income/expense, transfers, cash adjustments and supported account-linked lending movements.
- Ambiguous or unmatched accounts request clarification rather than guessing.
- Malformed linked records produce a partial-result warning.
- Lending Pool funding is included in account movement only when the saved payment/source mode is Account.

### Lending Pool
- Read-only balance, funding, movement, adjustment, withdrawal and reconciliation-summary logic exists.
- Account funding and Cash Wallet funding are kept separate; Cash Wallet is not treated as a bank account.
- Opening balance is kept separate from later funding.
- Reconciliation reads recorded snapshots, validates the stored difference, reconstructs the ledger as of the snapshot date and reports later drift.
- It does not create or modify reconciliation records.
- The semantic adapter executes the supported funding/movement/reconciliation cases against synthetic data.

### Investments
- Investment collection queries support explicit listing, stored-category scope, grouping when category labels exist, comparison/ranking and valuation-date questions.
- Archived holdings are excluded by the existing totals logic.
- Calculations use stored app values, not live market prices.
- Missing category labels are not fabricated; incomplete or stale valuation data is disclosed.
- The semantic adapter currently executes MM-200 through MM-206 (7 cases: 5 training and 2 held-out).

### Activity and transaction search
The deterministic transaction-search helper supports:
- Exact note and merchant/payee searches.
- Account, Cash Wallet, Cash payment-mode and UPI payment-mode filters.
- Category tags, income/expense kind and split-aware category allocations.
- Current/previous month, named month, today/yesterday, current/previous week, rolling windows and explicit date ranges.
- Amount thresholds, matching-record counts, amount totals and largest matching entry.
- Newest-first listings capped at ten records.
- Malformed dates, amounts and split allocations excluded with explicit partial-result warnings.
- Ambiguous account names fail closed.
- Transaction routing is guarded so Lending Pool, investment and budget questions are not hijacked by a generic category or payment word.

Cash payment mode is distinct from the Cash Wallet selector. UPI and cash totals use saved payment-mode records and integer-paise arithmetic. Split-category totals use the saved allocation amounts; the parent transaction is not double-counted.

The current Activity adapter executes these **10 training cases**:
- MM-051
- MM-054
- MM-055
- MM-057
- MM-192
- MM-351
- MM-361
- MM-362
- MM-369
- MM-370

MM-371 remains a held-out merchant-frequency case and is not included in the training execution slice.

## 5. Current CI verification

The latest recorded verification for head `58b50aab62a6f3af7cffa376fd9183b4ad7d2bcd` is:

- Workflow: **Next Worker verification**
- Run: **#587** (run ID `52999591153`)
- Result: **success**
- Worker/D1 test summary: **265 passed, 0 failed**, across 40 suites.
- Auth-check, staging and production Worker bundle builds completed as **dry runs**.
- Staging Worker bundle artifact uploaded successfully by CI.

This run verifies the cash/UPI updates that were newer than run #576. It does not mean all 371 semantic bank cases execute. The test count is the repository's CI test count, not the number of semantic phrases.

## 6. Pending work

### Semantic coverage still to implement
- Connect more bank cases to real deterministic execution adapters; do not count contract-only cases as executed.
- Expand Activity beyond the current ten executable training cases, including additional filters, time-period variants, category and merchant semantics, and robust held-out validation.
- Close remaining semantic families incrementally: borrower-specific and multi-loan edge cases, account movement variants, investment holding variants, budgets/goals, recurring payments, liabilities/wealth and reports/forecast.
- Increase meaningful language variation and adversarial ambiguity coverage. Punctuation-only changes do not count as distinct semantic variants.

### Cross-cutting architecture gaps
- The planner currently validates structured intent fields, but the deterministic execution path still relies substantially on canonical query text. Typed fields need to drive a validated Worker-owned dispatch path before the typed contract can be considered fully implemented.
- General entity-group/category aggregation is incomplete.
- Shared period, filter, grouping and sorting semantics are not yet consistently implemented across modules.
- A common result envelope for completeness, provenance and data-quality warnings is not yet universal.
- Follow-up resolution is still more lending-specific than a reusable cross-module resolver.
- Workspace reads should be narrowed to the minimum required collections where practical.
- Indirect/adversarial write-blocking tests need broader coverage.

### Scale and quality targets
These are roadmap targets, not current completion claims:
- Foundation: 100–150 meaningful semantic cases.
- Module closure: 300–500 cases.
- Broad regression: 1,200+ executions.
- Robustness: 3,000–5,000+ executions.
- High-risk and frequent capabilities should have larger variant sets and held-out coverage.

## 7. Explicitly out of scope / not yet authorized

- No assistant financial write or mutation workflow.
- No production Worker or Pages deployment from this PR.
- No D1 schema migration or Cloudflare configuration change.
- No change to auth, passkey, consent, owner-isolation or write-safety controls.
- No claim that a passing synthetic test proves production data correctness.
- No merge or deployment authorization is implied by documentation or CI success.

## 8. PR #415 completion checklist

- [x] Semantic bank schema and 371-case inventory established.
- [x] Training/held-out split and uniqueness/coverage validation established.
- [x] Independent semantic evaluator established; missing evidence remains pending.
- [x] Synthetic execution adapters added for supported account, lending, investment and Activity slices.
- [x] Activity merchant, cash and UPI slice connected to ten executable training cases.
- [x] Latest CI run #587 passed 265 tests with zero failures.
- [x] Staging and production Worker bundle dry runs passed; staging artifact uploaded.
- [ ] Expand actual execution coverage beyond the current supported slices.
- [ ] Implement the remaining cross-module typed dispatch and shared semantic contracts.
- [ ] Expand adversarial, ambiguity, data-quality and held-out regression coverage.
- [ ] Complete review of the full PR diff and documentation consistency.
- [ ] User review and explicit merge authorization.
- [ ] Any staging/production deployment separately reviewed and explicitly authorized.

**Current PR state:** draft, open and unmerged. No deployment has been performed by this workstream.

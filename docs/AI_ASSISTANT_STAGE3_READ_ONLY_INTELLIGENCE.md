# Stage 3 — Read-only Financial Intelligence

## Scope and release boundary

Stage 3 adds one explicit, revocable, read-only permission for the authenticated owner's financial workspace. The permission is off by default, is sent with each opted-in message, and resets when the assistant panel closes.

This branch is a staging-first implementation. The staging Worker feature flag is enabled in `worker-next/wrangler.jsonc`; the production config is unchanged and has no Stage 3 enablement flag. No production deployment or production financial access has been activated.

## Supported deterministic question families

| Area | Supported answers | Source collections |
|---|---|---|
| Transactions and Reports | Current month, previous month or explicit YYYY-MM income, expenses, net cash flow, top expense categories | transactions |
| Accounts | Reconstructed bank, Cash Wallet and other account balances, including dated transactions, transfers, cash adjustments and supported lending/pool account movements | accounts, transactions, cashAdjustments, lendingLoans, lendingPoolFunds |
| Budgets | Monthly planned amount versus recorded expenses by matching category | budgets, transactions |
| Savings Goals | Saved balance, target and remaining gap using the goal ledger | goals, goalEntries |
| Payments and Calendar | Known upcoming one-time commitments, saved recurring occurrences and each active recurring template's next due date | paymentCommitments, recurringTemplates, recurringOccurrences |
| Cash-flow Forecast | Next 30 days of future transactions, recurring income/expenses and one-time commitments | transactions, paymentCommitments, recurringTemplates, recurringOccurrences |
| Personal Lending | Principal outstanding, stored interest due/received/write-offs and estimated current interest using the app's monthly-rate and anniversary-tolerance rules | lendingLoans |
| Loans and Liabilities | Recorded outstanding balances and monthly EMI totals | liabilities |
| Investments | Active holdings, invested basis, stored valuation, gain/loss and valuation-age warning | investmentHoldings, investmentValuations, investmentContributions, investmentBasisAdjustments |
| Wealth and Net Worth | Bank/Cash, investments, principal lent and manual assets less liabilities; Lending Pool cash is not counted as a separate asset and investment accounts are excluded to avoid double counting | accounts, transactions, cashAdjustments, lendingLoans, lendingPoolFunds, investment collections, liabilities, manualAssets |
| Financial Overview | Combined snapshot across the above areas | Relevant workspace collections |

All money calculations use integer paise internally and display INR. Transfers are not counted as income or spending. Investment contributions are not treated as expenses. Future-dated transactions are excluded from as-of calculations. Stored investment valuations are used; no live market data is fetched.

## Important calculation limits

- Account balances are reconstructed from opening balances and supported dated movements. Invalid or missing source information is surfaced as a data-quality warning; a clean total is not implied.
- Lending interest includes stored repayment interest and a deterministic current accrual estimate based on the existing monthly rate and anniversary tolerance rules. It does not invent a missing rate.
- Goal progress uses the saved/opening amount and recorded goal entries. It does not create or infer goal contributions from unrelated transactions.
- Budget actuals match transaction categories to the current/selected month's budget categories.
- Upcoming payments use saved one-time commitments, saved recurring occurrences and each template's next due date. The 30-day forecast expands supported weekly/monthly/quarterly/yearly templates over the next 30 days and includes future-dated transactions; it is an estimate, not a guaranteed balance or full future amortisation engine.
- Liability balances and EMI totals use stored liability records; they are not lender-confirmed balances or a future payoff simulation.
- Investment values are the latest stored valuations. Old or undated valuations are flagged; they are not live prices.
- Net worth is an estimate from recorded assets and liabilities. It excludes planned future commitments and does not separately add Lending Pool cash.

## Data boundary and privacy

- The principal comes only from the verified passkey session. The client cannot provide a principal or workspace ID.
- The Worker resolves and verifies the single owner workspace server-side.
- The current read boundary obtains a consistent workspace snapshot inside the Worker. Raw records, names, descriptions, notes, identifiers and account/borrower/holding details never leave the Worker and are never sent to Gemma.
- Supported financial questions are answered directly by deterministic Worker calculations. The model is bypassed for those answers.
- Unsupported questions fall back to the existing app-help assistant; financial records are not read unless the per-message permission is present and the feature flag is enabled.
- The route remains authenticated, same-origin, no-store and rate-limited.
- No financial writes, exports, restores, conversation history, third-party AI provider or paid model fallback are introduced.

## Validation

Synthetic Worker tests cover each supported question family, transfer treatment, account movements, budget matching, goal ledger progress, recurring and one-time commitments, lending principal/interest, liability balances, stored investment valuations, net worth, combined overview, unsupported-intent refusal, consent routing, no raw-record model exposure and production fail-closed behaviour.

End-to-end staging verification is still required before any production rollout. Production stays app-help-only until a separate explicit production rollout authorization and deployment.

# Stage 3 — Read-only Financial Intelligence

## Scope and release boundary

Stage 3 introduces carefully scoped answers based on the authenticated owner's My Money workspace. The first implementation slice is a **staging-only foundation**. It does not enable personal-record reads in the assistant, does not add a chat route, and does not deploy anything.

The user confirmed the preceding assistant deployment is complete and approved Stage 3 design and implementation as a staging-only prototype. Production remains unchanged.

## Approved first question families

| Intent | Authoritative calculation owner | Source collections |
|---|---|---|
| Monthly spending | Deterministic server calculation aligned with existing expense semantics | transactions |
| Net worth | Existing Wealth domain projection | accounts, transactions, holdings/valuations/contributions/basis adjustments, lending loans, liabilities, manual assets |
| Money lent | Existing lending-interest domain calculation | lendingLoans |
| Liability balances | Deterministic server calculation | liabilities |

The Lending Pool is not treated as money lent or a bank account. Planned commitments are not actual transactions. Transfers between own accounts must not be counted as income or spending. Investment contributions must not be double-counted as expenses. Incomplete or invalid source data must be reported as partial, not presented as a clean total.

## Data boundary

- Authentication must continue to derive the principal only from the verified passkey session.
- Resolve the single owner workspace server-side; never accept a principal or workspace ID from the chat body.
- Query only collections required by the selected intent, using the existing workspace membership authorization model.
- Calculate totals on the Worker with deterministic domain logic and integer minor units.
- The language model may receive only a minimal aggregate: metric label, INR amount in minor units, explicit period/as-of date, completeness, bounded limitations, and calculation version.
- Never send raw records, account/borrower/holding names, notes, identifiers, transaction descriptions, phone numbers, or backup contents to the model.
- No conversation history, writes, exports, restore actions, third-party provider, or new paid model.
- Read responses are no-store and rate-limited.

## Consent and activation

The foundation is fail-closed. The feature flag is recognised only when both `ENVIRONMENT=staging` and `ASSISTANT_FINANCIAL_INTELLIGENCE_ENABLED=true`. The monthly-spending route additionally requires `financialAccessConsent: true` on that single request. The feature flag remains unset by this PR, and the client must not send consent until a user-facing disclosure and opt-in control are implemented. No production enablement is permitted without separate approval.

## Implementation slice

- Added an allowlisted intent registry for the first four read-only question families.
- Added strict aggregate validation that rejects arbitrary fields and row-level data.
- Added a compact formatter that sends only validated aggregate facts to the model.
- Added tests for disabled-by-default behaviour, production fail-closed behaviour, allowlisted intents, safe integer amounts, period/as-of completeness, and row-data rejection.

## Remaining Stage 3 work

1. Audit exact canonical record semantics and reuse the existing domain calculations; do not duplicate formulas by guesswork.
2. Implement intent parsing and a server-side, workspace-authorized read path that fetches only required collections.
3. Add explicit in-app opt-in and clear data disclosure.
4. Add synthetic fixtures for edge cases: transfers, cash wallet, historical entries, partial repayments, investment valuation freshness, liabilities, and invalid/incomplete ledgers.
5. Validate staging end-to-end with the user before any production release.
6. Keep production assistant app-help-only until separately approved and deployed.

## Non-goals

No financial advice, recommendations to buy/sell, forecasting, transaction creation/edit/deletion, financial data mutation, schema migration, D1 binding changes, secret changes, production Worker/Pages deployment, or automatic market-data refresh.
\n\n## Monthly spending backend slice\n\n- Added a single-intent, single-turn, explicit-consent path for current-month recorded expenses.\n- Workspace identity comes from the verified passkey principal; the request cannot supply a principal or workspace ID.\n- The Worker reads only the `transactions` collection and computes INR paise server-side. Income, transfers, investments, non-balance-affecting entries, prior-month entries, and future-dated entries are excluded.\n- Invalid stored records make the aggregate explicitly incomplete. Raw transaction rows are never added to model context.\n- The staging feature gate remains disabled until the visible consent UI and staging configuration are in place. No production configuration is changed.\n
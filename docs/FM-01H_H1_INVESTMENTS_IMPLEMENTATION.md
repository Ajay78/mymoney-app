# FM-01H H1 Investments — implementation slice 1

Status: In progress · staging-only · synthetic-data only.

## Delivered in this slice
- Canonical holding, manual valuation, explicitly linked contribution and non-cash invested-basis adjustment contracts.
- Date-effective manual valuation replacement (one observation per holding/date).
- Position derivation preserves undated opening valuations and adds only explicitly linked contributions after the latest valuation. Same-day ordering uses creation timestamps; ambiguous ordering is rejected for review.
- Integer-paise domain amounts using the existing FM-01E money primitives; impossible calendar dates and non-positive linked contributions are rejected.
- Persisted workspace collections for holdings, valuations, contribution links and basis corrections, with backwards-compatible defaults for existing workspace snapshots.
- Audit history records create/update/delete changes to each investment record collection.
- User-facing Investments workspace reachable from More: create/edit holdings, inspect portfolio totals, save dated valuations, correct invested basis independently, and explicitly link an existing Investment transaction.
- Synthetic test holdings for Mutual Funds, EPF/PPF and Stocks, with dated valuations and explicitly linked sample Activity transactions in the isolated `?testData=1` workspace.
- Wealth domain selector distinguishes bank/Cash, broker cash, holdings, manual assets, lending receivables and liabilities; unclear Investment-account balances make the result partial rather than silently counting them.

## Financial safety and behavior
- Existing Activity transactions are never heuristically linked. Linking is an explicit action and does not create a second transaction or account posting.
- Invested-basis corrections are non-cash adjustments and do not alter Activity or account balances.
- Manual valuation is a current-value observation, not a transaction or contribution.
- No live market prices are fetched.
- Existing workspace snapshots without the new investment collections load with empty investment collections; original saved data is not cleared or rewritten by a migration.

## Explicit boundaries
This slice does not yet add liability payoff simulation, recurring EMI relationships, full Wealth UI integration, a schema migration, market data, Worker, D1, OAuth, Drive or production integration. Exact-head CI run `51983886829` passed TypeScript, ESLint, 40 test files / 376 tests and production build at `685c213610289d8a81dbf43962dcf76c3e482b14`. Isolated Pages preview succeeded at `https://feat-fm01h-h1-investment-dom.mymoney-staging.pages.dev` (successful deployment commit `95f235fee3108c4d54e58dfb68e51341801d00a7`, same source tree as the later CI-trigger commit). H1 remains In Progress pending user iPhone acceptance and explicit staging merge.

## Regression coverage
Domain tests cover undated opening values, explicit contribution ordering, same-day valuation replacement, non-cash basis corrections, broker-cash/holding separation, invalid calendar dates, ambiguous same-day ordering and non-positive contributions. Store persistence and App-level UI regression tests cover the saved workspace and a complete create-holding/update-valuation flow. Exact-head CI and staging Pages preview have passed; user iPhone acceptance remains required.

# FM-01H H1 Investments — implementation slice 1

Status: In progress · staging-only · synthetic-data only.

## Delivered in this slice
- Canonical holding, manual valuation, explicitly linked contribution and non-cash invested-basis adjustment contracts.
- Date-effective manual valuation replacement (one observation per holding/date).
- Position derivation preserves undated opening valuations and adds only explicitly linked contributions after the latest valuation. Same-day ordering uses creation timestamps.
- Wealth domain selector distinguishes bank/Cash, broker cash, holdings, manual assets, lending receivables and liabilities; unclear Investment-account balances make the result partial rather than silently counting them.
- Integer-paise domain amounts using the existing FM-01E money primitives.

## Explicit boundaries
This slice does not yet add persisted workspace collections, UI workflows, liability payoff simulation, recurring EMI relationships, migration, market data, or production integration. Existing Investment transactions remain untouched and are not heuristically linked. H1 follow-up work must integrate atomic store operations and a user-facing holding workspace before acceptance.

## Regression coverage
Tests cover undated opening values, explicit contribution ordering, same-day valuation replacement, non-cash basis corrections and broker-cash/holding separation. Exact-head CI and a staging Pages preview remain required before device acceptance.

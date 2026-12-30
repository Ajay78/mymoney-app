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
- Category-aware holding details: Mutual Funds (scheme, AMC, folio reference, plan/option, units, NAV); Stocks (company, ticker, exchange, quantity, average buy price, broker); EPF/PPF (account kind, masked member reference, employer, employee/employer contribution); Gold (form, purity, weight/unit, storage/provider); Other (category, provider, masked reference, description). These are optional descriptive fields and do not alter valuation math.
- Mobile detail refinement: one contextual action panel at a time (valuation, basis correction, Activity link or history) instead of stacking every form; responsive category detail summary and dark-mode states.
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


## Category-aware entry and mobile UX follow-up — 26 December 2026

The H1 workspace now stores optional category-specific holding metadata separately from valuation inputs. Switching category resets the previous category form values so a stock symbol cannot accidentally become a folio reference. All category metadata remains descriptive only; the existing integer-paise valuation and contribution calculations are unchanged. Sensitive identifiers should be masked references only. On a holding detail, contextual tabs show one operation at a time, reducing the long stacked form on small screens. Added App regression coverage for Mutual Fund metadata display and switching the form to Stocks.


## Compact portfolio and category naming refinement — 26 December 2026
- The primary holding-name field is now category-specific: Fund / scheme name, Company / security name, Account name, Gold holding name, or Asset name. This is the canonical display name in the holdings list; duplicate scheme/company fields are not requested again.
- Optional category metadata is grouped in a collapsed “More details” disclosure so the basic create/edit flow stays short.
- Mobile layout uses a compact three-metric portfolio summary, tighter holding rows, denser detail metrics and smaller contextual action controls while retaining readable touch targets.
- Design inspiration: Groww's uncluttered information hierarchy and portfolio filtering/organisation; INDmoney's consolidated holdings and performance-at-a-glance. My Money remains manual-tracking only; no broker sync, market prices or trading actions are added.
- No financial calculation, contribution-link, valuation-date or basis-correction rule changed.


## Free on-demand valuation refresh — 29 December 2026
- Mutual funds can refresh on demand using MFapi.in's free scheme-search and latest-NAV endpoints. The refresh requires an exact unique scheme-name match and positive units; ambiguous or partial matches are skipped rather than guessed.
- The current value is latest published NAV × recorded units. The provider's NAV effective date, scheme, NAV and units are retained in the valuation note and history source label.
- Refresh is user-triggered only. It does not change units, invested basis, linked contributions, transactions or account balances. Failed lookups retain the previous valuation.
- Same-day manual and provider valuations remain distinct source observations; the latest timestamp drives the current position.
- Stock and digital-gold market-price sources are not enabled in this slice. They remain manual until a free source can be validated for correct instrument matching, timestamps and (for CRED/SafeGold gold) a defensible sell-side valuation.

## FM-01H follow-up batch — contribution, return and archive safeguards (30 December 2026)

- Added an explicit **Record contribution** holding action. The user supplies amount, date and paying account; the workflow creates one Investment transaction and its holding-contribution link in one workspace commit.
- Uses the existing transaction validation and dated account-balance guard. An insufficient source balance rejects the save before either collection changes. Contribution dates are limited to today or earlier.
- Contribution linking remains explicit; historical Activity transactions are not auto-matched. The existing “Link activity” action remains available for transactions already recorded elsewhere.
- Added invested-basis return percentage to the portfolio and holding detail, with a neutral empty state when invested basis is zero.
- Added holding archive with a confirmation preview of current value, invested basis and linked contribution count. Archive retains the holding, valuations, contribution links, underlying Activity transactions and audit history; it removes the archived holding from active Investments and Wealth totals.
- Holding detail now identifies the latest valuation source (AMFI, MFapi.in, NSE delayed LTP/close, indicative gold benchmark or manual/opening value).
- Added domain and store regression coverage for return percentage, atomic contribution posting and insufficient-balance rejection.
- Merged to `main` on 30 December 2026 as `891e7d61bc49a1fcee9f3fa3a378a91c973d421a`. Exact-head verification run #1655 passed typecheck, lint, unit tests and production build. This merge did not trigger a production deployment. Consolidated iPhone staging acceptance remains pending; no Worker/D1/auth/configuration change or real-data migration was included.
- The broader Wealth projection and liability tests remain unchanged; investment-type account balances continue to be excluded from the net-worth sum to prevent double counting.

# FM-01E D2 — Money and date-only utilities

**Status:** Merged to `staging-next` via PR #163; included in D2 closeout review. See [FM-01E D2 closeout](FM-01E_D2_CLOSEOUT.md).
**Approved phase:** D2, user instruction “Proceed” after PR #162 merged.
**Base:** staging-next at 49839e7f9a58627fc91c9125429f294e58818571.
**Related decisions:** DEC-036, DEC-048, DEC-049, revised DEC-050.
**Scope:** Pure TypeScript money and date-only primitives. No UI integration or persisted-data migration.

## 1. Purpose

Establish the shared primitive boundary for later FM-01E domain calculations. New domain calculations use integer minor units (paise for INR) and validated date-only values. Existing source records continue to use their current rupee-number and YYYY-MM-DD representations until a separately reviewed adapter/integration step uses these primitives.

This slice must not change any existing screen, transaction validation, balance calculation, stored record, workspace schema or browser storage.

## 2. Money contract

### 2.1 Internal representation
- MinorUnits is a branded TypeScript number validated as a safe integer.
- INR values are represented as integer paise.
- Arithmetic helpers validate inputs and detect safe-integer overflow.
- Negative values are supported for signed effects and corrections; transaction-specific positivity rules remain with the relevant command/validator.

### 2.2 Explicit legacy adapters
- rupeesToMinorUnits accepts only a finite number or plain decimal string, with optional decimal exponent.
- Conversion uses decimal-string/BigInt arithmetic, not binary floating-point multiplication.
- Values exactly representable in paise are accepted. Extra trailing zeroes are harmless (1.2300 → 123 paise); any non-zero sub-paise precision is rejected.
- Empty strings, whitespace, currency-formatted strings, malformed values, non-finite numbers, unsupported input types and unsafe amounts are rejected.
- No implicit rounding, truncation or Number(value) || 0 coercion is performed.
- minorUnitsToRupees returns an exact two-decimal string.
- minorUnitsToRupeeNumber is the explicit compatibility adapter for existing numeric persistence and rejects values that do not round-trip exactly through a JavaScript number.

Important compatibility boundary: the D1 audit identified legacy malformed values and family-specific rounding. These primitives do not decide how malformed historical records are repaired, nor do they impose a universal rounding rule. Import/repair policy and family-specific calculations remain separate reviewed work.

## 3. Date-only contract

- DateOnly is a validated Gregorian calendar date in canonical YYYY-MM-DD form, years 0001–9999.
- Validation rejects impossible dates, non-padded dates, timestamps and invalid leap days.
- Comparison uses validated calendar-date strings; it does not parse them as instants.
- Calendar-day arithmetic uses UTC calendar components internally to avoid dependence on the device timezone. The returned value remains a date-only string.
- dateOnlyFromInstant requires an explicit IANA timezone. It must never infer the user's timezone from the host environment.
- A date-only effective date must not be converted through UTC. An audit timestamp is an instant and requires an explicit timezone when a calendar date is needed.

## 4. Tests and D1 reference coverage

The initial tests cover:
- rupee↔paise conversion, exact decimal strings and exponent notation;
- rejection of sub-paise precision, malformed/non-finite values and unsafe integers;
- safe addition/subtraction/summation and exact legacy number round-trips;
- Gregorian validation, leap years, impossible dates and canonical formatting;
- calendar-day arithmetic across month/year/leap-day boundaries;
- India local-midnight conversion (Asia/Kolkata) and explicit UTC contrast;
- explicit non-India timezone conversion and invalid timezone/instant rejection.

The D1 reference oracle remains a test-only legacy source baseline. These D2 tests establish the utility contracts; they do not yet prove account-balance parity or implement DEC-050. Later D2 work must add differential tests for pure domain calculations once those functions exist.

## 5. Explicit non-goals

- No changes to transactions/ledger.ts, TransactionsWorkspace.tsx, store, UI, forms or existing calculations.
- No account postings, account balance selector, Lending/Pool/Recurring domain, tax/interest logic or global rounding policy.
- No schema changes, browser storage writes, sample-data changes or real-data migration.
- No Worker, D1, OAuth, Google Drive, backup, Cloudflare configuration or production deployment.
- No changes to main.

## 6. Exit criteria for this slice

- TypeScript typecheck, ESLint, unit tests and production build pass.
- Money/date edge cases above have executable coverage.
- Existing transaction workspace tests remain unchanged and pass.
- PR documents exact test evidence and any limitations.
- User reviews the PR; only after approval can it merge to staging-next.
- Staging verification uses synthetic data only. D3 remains a separate step after this slice is accepted.

## 7. Observed CI evidence — 24 December 2026

The frontend verification workflow completed successfully for code commit 3a849618f96fdb461333e405b6057efe82af9f6a:
- TypeScript typecheck: passed.
- ESLint: passed.
- Unit tests: **9 test files, 89 tests passed**. The new money suite contributed 7 tests and the date suite 6 tests; all existing transaction, store, audit, app and design-system suites also passed.
- Production build: passed.

Both Cloudflare Pages PR preview projects completed successfully for that same code commit:
- mymoney-next-staging preview: https://2019a98d.mymoney-next-staging.pages.dev
- mymoney-staging preview: https://cc870d22.mymoney-staging.pages.dev

The commits after 3a84961 only reconcile documentation; the money/date implementation and test files are unchanged. The previews are PR previews, not production deployments. No Worker preview, backend, D1, OAuth, Drive, or Cloudflare configuration change was part of this slice.

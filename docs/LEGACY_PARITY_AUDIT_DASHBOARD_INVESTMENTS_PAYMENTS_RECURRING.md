# Legacy parity audit — Dashboard, Investments, Payments & Recurring

**Audit baseline:** `main` after PR #362 (Dashboard integration) and PR #360 (on-demand valuation refresh)  
**Legacy reference:** `main:index.html`  
**Current implementation reviewed:** `frontend-next/src/dashboard/DashboardPrototype.tsx`, `frontend-next/src/dashboard/selectors.ts`, `frontend-next/src/transactions/InvestmentsWorkspace.tsx`, `frontend-next/src/transactions/PaymentsWorkspace.tsx`, plus the existing FM-01F legacy audit/design record.  
**Purpose:** Record observed parity, improvements and remaining gaps before further UI work. This is a source-code and documented-behaviour audit, not a side-by-side device screenshot review.

## 1. Executive summary

| Module | Assessment | Main finding |
|---|---|---|
| Dashboard | Improved, not fully at legacy parity | Portfolio current value and upcoming commitments are now surfaced, but goal/budget progress and full wealth context are not represented as a complete financial overview. |
| Investments | Stronger valuation foundation; workflow parity incomplete | Dated valuations, source labels and free on-demand refresh are improvements. The holding-level contribution/SIP journey is less direct than legacy; return percentage and safe archive/delete affordance need review. |
| Payments | Core planning and linked payment behaviour present; presentation gaps remain | One-time commitments support partial linked payments and explicit posting. The list does not clearly separate overdue, due-soon and future items, and payment-level history is not prominent. |
| Recurring | Broad functional parity, with stronger occurrence/payment safety | Templates, frequencies, end conditions, pause/resume, partial payments, missed states and SIP linking exist. Verify lifecycle parity around editing/deleting linked Activity transactions, next-due advancement and the legacy transaction title/category semantics. |

Do not interpret a feature being present in the route or component as proof of complete parity. The acceptance checks in this document still require preview validation.

## 2. Dashboard

### Legacy behaviour observed
- Period selector and financial totals for income, expenses and investment contributions.
- Account cash/bank balances, investment value, assets, lending receivable, liabilities and net worth in the wider Wealth overview.
- Recent transactions and separate lending movements.
- Financial-health information including savings/expense rates and budget health.
- Savings-goal progress, including target, saved, remaining, monthly plan, required monthly amount, estimated completion and ahead/behind-plan status.
- Upcoming commitment view built from unpaid one-time commitments and active recurring Expense templates, with a monthly committed total.
- Wealth upcoming commitments are planning signals, not actual balance movements.

### Current implementation observed
- Dashboard period summaries, account balance projection, income/expense/investment totals, trend and spending-category summaries.
- PR #362 added a separate total for active investment holdings using their latest saved valuations. This is kept separate from investment-account balances to avoid double counting.
- PR #362 replaced the placeholder upcoming section with unpaid one-time commitments and active recurring reminders, including remaining amounts for partially paid commitments.
- The upcoming section is a limited dashboard preview (first six items), not a complete payment-management view.
- Hidden-balance behaviour is retained.

### Parity assessment
| Capability | Current status | Assessment |
|---|---|---|
| Period-based income/expense/investment summaries | Present | Preserved |
| Account balances | Present as date-effective projection | Preserved/improved |
| Portfolio current value | Separate holdings valuation total | Improved |
| Recent activity | Recent transactions and selected lending movements | Validate full legacy event coverage and ordering |
| Upcoming commitments | One-time and recurring items | Improved, but preview-only |
| Budget health/progress | Not represented as a full live budget section in current Dashboard data model | Gap |
| Savings-goal progress and plan status | Not represented as a full live goal section | Gap |
| Full net-worth/wealth picture | Dashboard account-balance hero is not the legacy Wealth net-worth overview | Distinction/gap; do not label account balance as net worth |

### Dashboard follow-up
1. Add a compact, live Goals and Budget progress projection or explicitly retain it as a deliberate product-scope change after user review.
2. Make the upcoming preview clearly indicate overdue/due-soon/upcoming and provide a route to the complete Payments & Recurring workspace.
3. Validate recent activity against legacy transaction and lending event types; ensure no duplicate representation.
4. Keep account balances, investment holdings, lending receivables and liabilities semantically separate. Do not double-count holdings or treat reminders as liabilities.
5. Confirm all summary cards respect hidden-balance mode.

## 3. Investments

### Legacy behaviour / product expectation
- Track holdings across Mutual Funds, Stocks, EPF/PPF, Gold and other assets.
- Show invested amount, current value, gain/loss and return percentage.
- Add and edit holdings, update current valuations and review holding information.
- Legacy SIP/contribution journey could create an Investment transaction from the holding workflow and connect the contribution to the investment.
- Preserve account-side transaction and cash-balance effects when a real contribution is recorded.

### Current implementation observed
- Active holdings are calculated using opening invested/current values, explicitly linked contributions, valuation records and basis adjustments.
- Summary shows current value, invested amount and absolute gain/loss; percentage return is not shown in the headline summary.
- Holding details include latest valuation date, category-specific details, valuation update, invested-basis correction, linking an existing Activity Investment transaction and valuation history.
- Mutual funds refresh using official AMFI NAV × units; NSE stocks refresh on demand using delayed LTP/latest close; generic digital gold refresh uses an indicative benchmark.
- CRED/SafeGold provider redemption values are not supplied by the generic benchmark. Current UI guidance says to enter the provider's sell-back value manually. Provider identification must be verified against both provider fields and holding name so a CRED/SafeGold holding cannot be overwritten by a generic benchmark.
- Linking an existing Activity transaction avoids duplicate postings, but the current holding workflow does not visibly offer a complete create-contribution-and-post-to-account journey.

### Parity assessment
| Capability | Current status | Assessment |
|---|---|---|
| Holding categories | MF, stocks, EPF/PPF, gold and other assets | Preserved |
| Invested/current/gain-loss summary | Present | Preserved |
| Return percentage | Not shown in summary | Presentation gap |
| Manual dated valuation and history | Present | Improved |
| Basis correction without cash movement | Present with reason | Improved |
| On-demand free valuation refresh | AMFI/NSE/indicative gold sources | New capability; source limitations must remain explicit |
| Record a contribution from a holding | Existing transaction linking is supported | Workflow parity gap |
| Safe holding removal/archive | No clear archive/delete action in reviewed holding detail | UX/lifecycle gap to validate |
| Provider-specific digital-gold sell-back value | Manual provider quote entry | Honest limitation; protect from benchmark overwrite |

### Investments follow-up
1. Restore a clear **Record contribution / SIP** flow from a holding. It must create or link exactly one Activity Investment transaction and update invested basis exactly once, with account selection and balance validation.
2. Keep an explicit **Link existing transaction** path for contributions already entered in Activity.
3. Add gain/loss percentage and clearer latest valuation date/source labels.
4. Add a safe archive/remove flow with an impact preview; never silently delete contribution links, valuation history or Activity transactions.
5. Match CRED/SafeGold by provider metadata and holding name before applying generic gold benchmarks. Keep provider redemption amount manual unless a verified free provider-specific source becomes available.
6. Validate that valuation refresh changes the holding value and Dashboard portfolio total, but never changes account balances or creates transactions.

## 4. Payments — one-time commitments

### Legacy behaviour observed
- Commitment fields include name, amount, due date, category, account, notes, pending/paid status, paid date and linked transaction reference.
- Pending commitments are shown as planned obligations; they are not actual expenses.
- The commitment row has an explicit **Mark paid** action. Using it records the actual payment as one linked Expense transaction with the selected account/category, then changes the commitment to paid. This is an intentional user action; merely saving or reaching the due date does not post an expense.
- Pending items can be edited/deleted; actual transaction history is not deleted when a planning reminder is removed.
- Upcoming commitments are used in Wealth/forecast summaries without being treated as liabilities or cash movements.

### Current implementation observed
- One-time commitments support name, amount, due date, category, optional account and notes.
- Saving a commitment is planning-only; it does not create a transaction or change account balance.
- Recording a payment creates a linked Activity transaction. Partial payments are supported, and the form defaults to the remaining amount.
- Payment can be reversed through the planning workspace; the linked transaction and planned amount are updated together.
- Commitments with linked payments cannot simply be deleted; linked payments must be reversed first.
- The list is sorted by due date, but the reviewed UI does not clearly group or label overdue, due-soon and future commitments. Payment-level history is not prominent in the commitment list.

### Parity assessment
| Capability | Current status | Assessment |
|---|---|---|
| Commitment details | Name, amount, due date, category, account, notes | Preserved |
| Planning-only creation | No posting on save | Preserved |
| **Mark paid** action | Explicitly posts one linked Expense transaction and marks the commitment paid | Preserved; confirm the current UI exposes the same clear one-tap action and linked details |
| Exactly-once posting / reversal | Central planned-payment action and linked reversal | Improved safety; verify with tests |
| Partial payment | Supported through **Record payment** | Improvement over basic paid/unpaid model |
| Due/overdue grouping | Chronological list, limited status distinction | UX gap |
| Payment history per commitment | Aggregate paid amount and latest undo affordance | Visibility gap |
| Safe deletion | Requires reversing linked payments first | Preserves history; more restrictive but safe |

### Payments follow-up
1. Retain a clear **Mark paid** action for a one-time commitment. It must create exactly one linked Expense transaction, set paid status/date, and show the linked payment; saving/editing a pending commitment must never post.
2. Show amount paid, remaining amount and a payment-history drill-down with dates, accounts and linked Activity entries.
3. Group commitments into **Overdue**, **Due soon**, **Upcoming** and **Paid/completed** without changing financial meaning.
4. Keep partial payments and exactly-once posting. Reversal must update the commitment, transaction, account balance and Activity view atomically.
5. Confirm account deletion/reassignment guards for commitments with account references.
6. Ensure dashboard and forecast projections count only unpaid remaining commitment amounts, not original amounts already paid.

## 5. Recurring reminders and occurrences

### Legacy behaviour observed
- Template fields include name, transaction title, amount, kind (Income/Expense/Investment), category, account, frequency, next due date, start date, end mode/duration/date, notes and active state.
- Frequencies: weekly, monthly, quarterly and yearly. Month/year advancement clamps to the last valid day of shorter months.
- End conditions: ongoing, fixed duration or end date; end-date inclusivity and duration bounds are part of the domain rules.
- Pause/resume affects future generated occurrences while retaining existing occurrence and payment history.
- Occurrences distinguish upcoming, overdue, partially paid, paid and missed.
- Each due occurrence has an explicit **Record payment** action. The user records the actual payment; multiple partial payments can be linked to one occurrence. The occurrence remains partial until the scheduled amount is fully covered; next due advances only after full payment.
- Each actual payment creates a linked transaction. A reminder becoming due never creates a transaction automatically.
- A user can explicitly mark an eligible due occurrence missed without a transaction or balance change.
- An SIP already recorded in Activity can be linked to the occurrence without a duplicate Investment transaction.
- Editing/deleting linked Activity transactions must recompute occurrence state and maintain the template next-due pointer. Deleting a template must not delete actual transactions or related liabilities.

### Current implementation observed
- Templates support Expense, Income and Investment, weekly/monthly/quarterly/yearly frequencies, next due date, category, optional account, notes, pause/resume and ongoing/duration/date end conditions.
- Duration inputs have frequency-specific bounds.
- Recurring occurrence history displays paid, partial and missed items.
- Record payment creates a linked Activity transaction; partial payment is supported.
- Eligible overdue occurrences can be explicitly marked missed without a transaction.
- An existing Investment transaction can be explicitly linked to an SIP occurrence after confirmation, without a second posting.
- Linked payment reversal is handled through the planning workspace. The design record states Activity protects system-managed planned-payment transactions from ordinary direct edits/deletes and uses a controlled reverse-and-rerecord flow.
- The reviewed template form stores a single name field and category text input; compare this with legacy's distinct template name/transaction title and category selection. Preserve legacy raw fields and semantics even if the modern UI intentionally combines them.
- Full Data Health recurring/payment findings and complete lifecycle regression remain pending in the existing FM-01F record.

### Parity assessment
| Capability | Current status | Assessment |
|---|---|---|
| Expense/Income/Investment types | Present | Preserved |
| Weekly/monthly/quarterly/yearly | Present | Preserved |
| End conditions and duration bounds | Present | Preserved/improved |
| Pause/resume | Present; history retained | Preserved |
| **Record payment** action and partial occurrence payments | Present | Preserved; verify the action is discoverable from each due occurrence |
| Missed occurrence | Explicit action | Preserved |
| SIP existing-transaction linking | Present with confirmation | Preserved |
| Transaction lifecycle recomputation | Controlled reversal/rerecord path | Safety improvement; full lifecycle validation required |
| Distinct template name vs transaction title | Current form appears to use one name field | Potential data/UX parity gap |
| Per-occurrence payment history | Occurrence history shows totals/status; inspect linked transaction detail for completeness | Validation needed |
| Next-due advancement/month-end/leap-year rules | Domain behaviour must be tested end-to-end | Validation required |

### Recurring follow-up
1. Confirm the recurrence engine matches legacy month-end, leap-year, end-date-inclusive and missed/partial/paid pointer rules.
2. Preserve legacy `name` and `title` fields losslessly. If the UI combines them, document the mapping and verify Activity transaction titles remain correct.
3. Retain a clear **Record payment** action on each eligible occurrence. It must support full or partial amounts, create/link exactly one Activity transaction per payment, and update the occurrence status and remaining amount.
4. Show each occurrence's scheduled amount, paid amount, remaining amount, due date/status and linked payment history.
5. Validate editing, reversing and re-recording partial/full payments, including next-due rewind/advance behaviour and no orphaned transaction references.
6. Confirm pausing/resuming and template deletion never erase existing occurrences, transactions, liabilities or repayment records.
7. Verify SIP linking is idempotent and never changes the account balance a second time.

## 6. Cross-module invariants

- A planned commitment or recurring reminder is not an actual transaction, account balance movement, asset or liability.
- Only explicit payment recording creates an Activity transaction; each payment posts exactly once.
- Partial payments reduce the outstanding planned amount and do not prematurely mark a commitment/occurrence paid.
- Investment holding value is separate from investment-account balance. Linking a pre-existing Investment transaction must not create a second posting.
- Dashboard portfolio totals use the latest saved holding valuations and never mutate the holding or transaction records.
- Dashboard upcoming-payment summaries use remaining unpaid amounts and active recurring schedules only; no double counting between a commitment, occurrence and linked transaction.
- All amounts remain integer-paise internally; dates remain date-only and use India-local calendar interpretation.
- Existing account references must be protected from unsafe deletion or silently orphaned links.
- Preserve unknown legacy fields and linked IDs during import, edit, migration and round-trip serialization.
- Keep production, live financial data and Cloudflare configuration untouched during this audit and preview work.

## 7. Consolidated preview acceptance checklist

### Dashboard
- [ ] Account balance, portfolio holdings, lending and liabilities remain separately represented.
- [ ] Dashboard portfolio total equals the sum of active holding current values and does not double-count investment accounts.
- [ ] Upcoming one-time commitments show only unpaid remaining amounts.
- [ ] Active recurring Expense schedules appear once for the correct due window; paused templates do not appear.
- [ ] Goals/Budget parity decision is implemented or explicitly accepted as a scope change.
- [ ] Hidden-balance mode applies consistently.

### Investments
- [ ] Add/edit MF, stock, EPF/PPF, gold and other holding; verify opening value and invested amount.
- [ ] Refresh MF NAV and NSE stock valuation; verify holding and Dashboard update without account balance movement.
- [ ] CRED/SafeGold name-only provider detection prevents generic benchmark overwrite.
- [ ] Manual provider sell-back valuation remains dated and visible in history.
- [ ] Record contribution and link existing contribution both result in exactly one Activity transaction and one contribution effect.
- [ ] Basis correction does not create cash movement; archive/remove preserves history safely.

### Payments
- [ ] Create/edit/delete an unpaid commitment without creating a transaction.
- [ ] Record full and partial payment; verify linked Activity transaction, account balance and remaining amount.
- [ ] Reverse a payment; verify all linked views and amounts reconcile.
- [ ] Overdue/due-soon/upcoming states are accurate and clear.
- [ ] Paid commitment cannot be deleted in a way that discards actual payment history.

### Recurring
- [ ] Test weekly/monthly/quarterly/yearly generation including month-end and leap-year dates.
- [ ] Test ongoing, duration and end-date modes and boundaries.
- [ ] Pause/resume without losing occurrence history.
- [ ] Record multiple partial payments; confirm status and next due only advance when fully covered.
- [ ] Mark missed; verify no transaction or account balance change.
- [ ] Link an existing SIP transaction; verify no duplicate transaction or balance movement.
- [ ] Reverse/re-record linked payments; verify occurrence totals, references and next-due pointer.
- [ ] Delete a template; verify actual transactions and related records remain intact.

## 8. Scope and delivery guidance

This document records the audit and proposed acceptance criteria only. It does not authorize implementation, schema changes, production deployment or a merge. Bundle approved parity fixes into a coherent implementation PR rather than repeated documentation-only or micro PRs. Use a reviewable PR preview for user testing; do not merge without explicit user approval.


## Cross-module payment-source finding — 29 December 2026

A recurring template's assigned account must not be assumed to be the actual source used to pay each occurrence. Example: monthly funds are set aside in a dedicated insurance savings account, while the insurer charges a credit card quarterly.

Current source observation: PaymentsWorkspace preselects the payment form's paymentAccountId from the planned record's accountId. The user can choose another account, but the assigned account is the default actual posting source. recordPlannedPayment then creates the linked transaction against the selected request accountId. This does not explicitly distinguish the funding/reserve account from the actual payment source.

Required future contract:
- Treat the template's account as a funding/reserve reference, not an automatic debit instruction.
- Ask for the actual payment source separately for each payment/partial payment.
- Recording a credit-card payment must not debit the funding bank account.
- Card bill settlement must not create a second expense.
- Preserve one expense and show both funding reference and actual payment source in history.
- Do not implement by inventing a card balance or silently changing legacy accountId semantics; first define the card-ledger/settlement contract.

Acceptance: a quarterly insurance charge to a credit card leaves the dedicated savings account unchanged; later card settlement does not duplicate the insurance expense; explicitly choosing the savings account as actual source does debit it.

# My Money — Product Decision Log

**Purpose:** Preserve material product decisions and approved changes in direction so future development does not depend on chat history.

Record decisions that affect product direction, scope, priorities, data handling, financial rules or release governance. Do not record routine implementation details, secrets or private financial records. Keep entries append-only; if a decision changes, add a new entry that supersedes the earlier one rather than rewriting history.

## Decision format

Each entry should include:
- **ID and date**
- **Decision and status** (Approved, Superseded, Deferred or Rejected)
- **Context and rationale**
- **Affected roadmap/feature/enhancement IDs and documents**
- **Approval reference** (user instruction or reviewed PR, where applicable)
- **Consequences / follow-up**

## Initial decisions

### DEC-001 — Evidence-based roadmap and feature governance
- **Date:** 17 December 2026
- **Status:** Approved
- **Decision:** Maintain separate product direction, feature-status and optional-enhancement records in `PRODUCT_ROADMAP.md`, `FEATURE_REGISTER.md` and `ENHANCEMENT_BACKLOG.md`, with `AGENTS.md` enforcing their use.
- **Rationale:** Preserve continuity across development sessions, prevent feature drift and distinguish agreed core requirements from optional future improvements.
- **Affected documents:** `AGENTS.md`, `docs/PRODUCT_ROADMAP.md`, `docs/FEATURE_REGISTER.md`, `docs/ENHANCEMENT_BACKLOG.md`.
- **Approval reference:** Governance approach established and merged in PR #82.
- **Consequences:** Completed features remain eligible for later enhancements; completion requires merged scope and recorded validation evidence.

### DEC-002 — Explicit PR approval and preservation of financial data
- **Date:** 17 December 2026
- **Status:** Approved
- **Decision:** Work is delivered through focused PRs; no PR is merged without explicit user approval for that specific PR. Existing financial data must not be reset, silently migrated, deleted, deduplicated or overwritten.
- **Rationale:** Keep the user in control of releases and protect valuable financial records.
- **Affected documents:** `AGENTS.md`, `docs/PRODUCT_ROADMAP.md`.
- **Approval reference:** Project development instructions and roadmap governance.
- **Consequences:** PR approval and merge verification are separate steps; data-safety impact must be stated in every implementation PR.

### DEC-003 — Traceability and documentation consistency
- **Date:** 17 December 2026
- **Status:** Approved
- **Decision:** Add a Decision Log, mandatory PR template, stable enhancement IDs and explicit cross-document update/review rules. The Feature Register is authoritative for feature status; the Roadmap is authoritative for direction and sequence; the Enhancement Backlog is authoritative for optional future work.
- **Rationale:** Prevent approved changes, implementation evidence, deferred ideas and roadmap updates from being lost or contradicting one another.
- **Affected documents:** `AGENTS.md`, `docs/PRODUCT_ROADMAP.md`, `docs/FEATURE_REGISTER.md`, `docs/ENHANCEMENT_BACKLOG.md`, `.github/PULL_REQUEST_TEMPLATE.md`, `README.md`.
- **Approval reference:** User requested the necessary governance and continuity improvements on 17 December 2026.
- **Consequences:** Material decisions are logged; every PR explains related IDs and documentation updates; phase reviews include stale PR and backlog checks.


### DEC-004 — Review and close legacy open pull requests
- **Date:** 17 December 2026
- **Status:** Approved
- **Decision:** Close the five reviewed legacy PRs (#41, #43, #44, #71 and #72) without merging their old branches. Preserve useful ideas in the relevant product documents rather than carrying forward divergent implementations.
- **Context and rationale:** The branches were substantially behind or diverged from current `main`. The two dashboard customiser PRs (#41 and #43) duplicated an old event-binding workaround; current main already has the customiser control and handler. PR #44 proposed a monthly insight summary; its useful concept is recorded as EN-P6-01. PR #71 proposed a mobile Recent Activity layout improvement; its useful concept is recorded as EN-UX-01. PR #72 proposed a Lending Pool movement-entry model that is incompatible with the current data structure; its core movement-ledger requirement is already included in Phase 4 of the Roadmap, so the old code must not be reused.
- **Affected documents:** `docs/ENHANCEMENT_BACKLOG.md`, `docs/PRODUCT_ROADMAP.md`, `docs/DECISION_LOG.md`.
- **Approval reference:** User explicitly instructed on 17 December 2026 to close all open PRs and record any important improvements in the appropriate project documents.
- **Consequences:** All five PRs are closed unmerged. EN-P6-01 and EN-UX-01 remain Proposed; they do not change the active Phase 1 priority. Phase 4 Lending Pool ledger requirements remain core roadmap scope.


### DEC-005 — Deliver audit trail core scope and defer CSV presentation polish
- **Date:** 17 December 2026
- **Status:** Approved
- **Decision:** Approve merging PR #94 for the audit trail and safe-corrections implementation, while keeping optional CSV formatting/readability refinements separate in EN-P1C-02. Keep P1C In progress until full staging and iPhone Safari/Home Screen regression checks are completed and recorded.
- **Context and rationale:** The audit history, readable change summaries, access to all retained events, lending repayment grouping and compact export are working at the agreed implementation level. Further CSV layout/presentation improvements can be delivered independently and should not delay the core audit trail.
- **Affected documents:** `docs/FEATURE_REGISTER.md`, `docs/ENHANCEMENT_BACKLOG.md`, `docs/PRODUCT_ROADMAP.md`.
- **Approval reference:** User explicitly instructed on 17 December 2026 to merge PR #94 while updating the necessary project documentation.
- **Consequences / follow-up:** PR #94 merged to `main` with commit `1c389980b9dae9ef638f40c4a48daebdc3567911`. Complete the remaining staging/mobile validation before marking P1C Completed. Track CSV presentation polish as EN-P1C-02 (P3, Proposed).


### DEC-006 — Add reversible review controls to Data Health
- **Date:** 17 December 2026
- **Status:** Approved
- **Decision:** Add per-finding **Mark expected** and **Dismiss** actions to existing Data Health checks. Both actions move the finding out of the active list into a visible Reviewed checks section, with a **Show again** action. Preserve the review status and a small finding snapshot without changing the underlying financial record.
- **Context and rationale:** Some health-check findings can be legitimate for a user's setup or already reviewed. Repeatedly showing them creates noise, but silently suppressing them or changing transaction data is not acceptable. A visible, reversible review state preserves user control.
- **Affected documents:** `docs/ENHANCEMENT_BACKLOG.md`, `docs/DECISION_LOG.md`.
- **Approval reference:** User explicitly approved implementing this as an enhancement on 17 December 2026.
- **Consequences / follow-up:** Track as EN-DH-01 (P2). Review decisions are stored additively in the app's existing local data model and included in normal app data persistence; they do not affect balances, reports or underlying financial records. Duplicate candidate pairs retain their existing separate Keep both workflow. PR #95 merged to `main` with commit `6c2771950ed36abac6f61394ef85788d8eeb1b5f`; EN-DH-01 is marked Implemented. Complete staging and iPhone Safari/Home Screen regression before relying on the UI in daily use.


### DEC-007 — Complete P1C after production validation
- **Date:** 17 December 2026
- **Status:** Approved
- **Decision:** Mark P1C Audit Trail and Safe Corrections Completed after the user confirmed that all planned P1C checks were completed successfully on the production app.
- **Context and rationale:** The implementation was already merged in PR #94 and automated syntax/helper/scenario checks had passed. The remaining manual validation gate has now been confirmed by the user.
- **Affected documents:** `docs/FEATURE_REGISTER.md`, `docs/PRODUCT_ROADMAP.md`, `docs/DECISION_LOG.md`.
- **Approval reference:** User confirmation in chat on 17 December 2026: “All checks completed on prod”.
- **Consequences / follow-up:** P1C is Completed. EN-P1C-02 remains an optional P3 CSV presentation enhancement and does not block core completion. P1D Phase 1 exit review is now the immediate next roadmap task.

### DEC-008 — Pass the Phase 1 exit gate
- **Date:** 17 December 2026
- **Status:** Approved
- **Decision:** Record Phase 1 (P1A–P1D) as Completed and advance the active roadmap to Phase 2 Proper Cash Wallet after the combined exit review passed.
- **Context and rationale:** P1A–P1C were already merged and individually validated. The P1D review passed automated JavaScript syntax checks, synthetic account/historical balance calculations, duplicate-detection edge cases and the 250-event audit retention check. The user then confirmed that every item in the combined iPhone staging regression checklist passed using the isolated preloaded sample dataset, including reconciliation, duplicate review, audit history/CSV, lending/pool, dashboard/net-worth, module loading, persistence and mobile usability. No unresolved critical/high defects were identified in the review; no open PRs remained at review time.
- **Affected documents:** `docs/FEATURE_REGISTER.md`, `docs/PRODUCT_ROADMAP.md`, `docs/DECISION_LOG.md`.
- **Approval reference:** User confirmation in chat on 17 December 2026: “All passed”.
- **Consequences / follow-up:** P1D is Completed. Phase 2 Proper Cash Wallet is the next roadmap task. This decision records the Phase 1 exit gate; it does not approve merging any future implementation PR. Existing financial data and backup infrastructure were not modified by the review.


### DEC-009 — Use existing Cash accounts as the Cash Wallet ledger
- **Date:** 17 December 2026
- **Status:** In progress
- **Decision:** Build the Cash Wallet on the existing `accounts` collection and Cash account type rather than introducing a parallel wallet balance store. New cash income, expenses, lending and repayments should reference a selected Cash account so the existing account-balance, activity, reconciliation and net-worth calculations can be reused. Bank-to-cash and cash-to-bank movements remain ordinary transfers between account IDs.
- **Context and rationale:** Cash accounts already exist, but previous Cash payment-mode entries generally have no `accountId`, so they do not affect a real wallet balance. Reusing account IDs keeps the ledger single-sourced and avoids duplicate balances. New wallet-linked entries are explicitly associated with a selected Cash account; existing historical Cash-labelled entries with no account reference remain unchanged and do not gain an inferred balance effect.
- **Affected documents:** `docs/FEATURE_REGISTER.md`, `docs/PRODUCT_ROADMAP.md`, `docs/DECISION_LOG.md`.
- **Approval reference:** Phase 2 Proper Cash Wallet implementation was authorised in chat on 17 December 2026.
- **Consequences / follow-up:** Initial implementation connects cash income, expenses, cash-funded lending and cash repayments (including linked interest income) to a Cash account. Synthetic tests confirm wallet and bank balances, transfer neutrality, principal-versus-interest treatment and date-aware balance calculation. Remaining core work: dated opening-balance semantics, physical cash adjustment with an auditable reason, safe review of historical Cash entries, broader regression tests and iPhone manual validation. This decision does not authorise automatic migration or any backup/storage infrastructure changes.


### DEC-010 — Date Cash Wallet opening balances and audit physical-cash adjustments
- **Date:** 17 December 2026
- **Status:** In progress
- **Decision:** A newly created Cash Wallet's opening amount is its balance at the start of an explicit opening date. Transactions and balance-affecting lending/pool events dated before that date are excluded from that wallet's dated balance. Cash wallets created before this change and lacking an `openingDate` retain their previous baseline semantics. Physical count differences are recorded as separate dated Cash Wallet adjustments with a mandatory reason and audit event; they are not income, expenses or transfers. Reconciliation remains comparison-only.
- **Context and rationale:** A dated baseline is necessary for meaningful historical balances. A physical count difference must be traceable without distorting income/expense reporting or inventing a transaction.
- **Affected documents:** `docs/FEATURE_REGISTER.md`, `docs/PRODUCT_ROADMAP.md`, `docs/DECISION_LOG.md`.
- **Approval reference:** Phase 2 Cash Wallet implementation authorised in chat on 17 December 2026.
- **Consequences / follow-up:** Implemented on the open PR #98 branch using the existing account ledger and additive `cashAdjustments` collection. Existing Cash accounts without an opening date and historical Cash entries without account IDs are preserved. Synthetic tests cover pre-opening exclusion, opening-date inclusion, adjustment signs/date boundaries and legacy-account behaviour. Historical Cash review and broader manual regression remain outstanding. No merge or deployment is implied.

### DEC-011 — Give physical-cash adjustments a dedicated audit presentation
- **Date:** 17 December 2026
- **Status:** Approved
- **Decision:** In Audit History, identify physical-cash adjustments as **Physical cash increased/decreased** with an **Adjusted** status, and show the Cash Wallet name, amount and adjustment date in a dedicated summary. Keep the recorded reason visible through the existing audit reason field.
- **Context and rationale:** A physical count adjustment is not an ordinary new financial record. Showing it as generic **Created** obscures the balance correction and makes the audit timeline harder to understand.
- **Affected documents:** index.html, docs/DECISION_LOG.md; related feature P2 Proper Cash Wallet.
- **Approval reference:** User accepted the proposed audit-history readability correction in chat on 17 December 2026.
- **Consequences / follow-up:** Implemented on PR #98. The adjustment remains in its separate cashAdjustments collection, does not become income or expense, and does not change the underlying balance logic. Verify the dedicated presentation in staging as part of PR #98 manual regression.

### DEC-012 — Review historical unlinked Cash entries individually
- **Date:** 17 December 2026
- **Status:** Approved
- **Decision:** Surface historical Income/Expense transactions and Personal Lending repayments with `paymentMode=Cash` and no linked account in Data Health. Each item can be linked explicitly to a Cash Wallet or marked as intentionally left unlinked. No bulk or automatic migration is allowed.
- **Context and rationale:** Older Cash-labelled records predate the Cash Wallet ledger. Linking them can affect wallet balances, so each decision must be visible, reversible only through normal record editing, and auditable.
- **Affected documents:** `index.html`, `docs/FEATURE_REGISTER.md`, `docs/PRODUCT_ROADMAP.md`, `docs/DECISION_LOG.md`; Feature P2 Proper Cash Wallet.
- **Approval reference:** User authorised the historical Cash review workflow in chat on 17 December 2026.
- **Consequences / follow-up:** Implemented on PR #98. Linking a transaction assigns its selected Cash Wallet; linking a repayment also links its associated interest-income transaction when present. Each link is recorded in Audit History. Marking an entry as intentionally unlinked stores only the review decision and does not alter the financial record or balance. Manual staging regression remains required.


### DEC-013 — Record Phase 2 Cash Wallet staging regression results
- **Date:** 17 December 2026
- **Status:** Verified; merge pending
- **Decision / evidence:** User confirmed all combined Phase 2 Cash Wallet staging checks passed, including cash income and expenses, bank-to-cash and cash-to-bank transfers, cash lending and repayment, dated opening balance, physical-cash adjustments and audit history, historical Cash review, Lending Pool separation, and iPhone usability.
- **Context and rationale:** The full integrated regression is the manual acceptance evidence for the current Cash Wallet implementation.
- **Affected documents:** `docs/FEATURE_REGISTER.md`, `docs/PRODUCT_ROADMAP.md`, `docs/DECISION_LOG.md`; Feature P2 Proper Cash Wallet.
- **Consequences / follow-up:** PR #98 was subsequently merged (merge commit `8888ae8a01ff5f344a6b5146538c0ade3d4efa7e`). The Cash Wallet remains in Phase 2 In progress pending post-merge verification and the separately tracked historical-link balance-treatment enhancement EN-P2-01. The staging result itself did not imply production-data testing.


### DEC-014 — Let users choose the balance effect of historical Cash links
- **Date:** 17 December 2026
- **Status:** Approved
- **Decision:** When an individual historical Cash entry is linked to a Cash Wallet, provide two explicit treatments: **Link only** (do not affect the wallet balance) and **Link and include** (include the historical balance effect in the current wallet balance). Default to Link only. Preview the current and resulting balance and record the selected treatment in Audit History. Apply the same treatment to a lending repayment and its linked interest-income transaction.
- **Context and rationale:** Historical records may predate a newly created wallet's opening date. Linking them for traceability should not automatically rewrite today's physical cash position; the user must explicitly choose whether to include them.
- **Affected documents:** `index.html`, `docs/ENHANCEMENT_BACKLOG.md`, `docs/DECISION_LOG.md`; Feature P2 Proper Cash Wallet.
- **Approval reference:** User requested this choice and authorised creation of a PR on 17 December 2026.
- **Consequences / follow-up:** Proposed in PR #99. Existing links and legacy records retain current behaviour; no bulk migration or production-data mutation. Default is balance-neutral. Validate transaction income/expense signs, repayment principal plus linked interest exactly once, dates before/after opening date, and mobile review usability before merge.

### DEC-015 — Implement historical Cash link balance treatment
- **Date:** 17 December 2026
- **Status:** Implemented
- **Decision:** Deliver the approved EN-P2-01 treatment choices for each historical Cash link: **Link only** (default; preserve the current wallet balance) or **Link and include** (apply the historical event's balance effect). Show the current and projected wallet balance and record the selected treatment in Audit History. Apply consistent treatment to lending repayments and linked interest income.
- **Context and rationale:** Linking legacy records for traceability must not silently change today's physical cash balance. Users need an explicit, understandable choice at the point of linking.
- **Affected documents:** `index.html`, `docs/FEATURE_REGISTER.md`, `docs/ENHANCEMENT_BACKLOG.md`, `docs/PRODUCT_ROADMAP.md`, `docs/DECISION_LOG.md`; EN-P2-01 and Feature P2 Proper Cash Wallet.
- **Approval reference:** User requested the balance-impact choice and authorised PR creation on 17 December 2026; user confirmed PR #99 works on staging.
- **Consequences / follow-up:** Merged via PR #99 (merge commit `c02a169b4c26a8eab4d0e5dae0fa4a2753e5cb83`). EN-P2-01 is Implemented. No bulk migration or automatic balance mutation is performed. Phase 2 remains In progress pending post-merge verification and formal phase-exit review.

### DEC-016 — Correct Audit History CSV completeness and account labels
- **Date:** 17 December 2026
- **Status:** Implemented
- **Decision:** Correct the Audit History CSV export so every retained audit event contributes at least one row, and account references are exported using account display names rather than internal IDs. Preserve meaningful changed-field rows when an event has multiple exportable changes.
- **Context and rationale:** Production testing identified that some audit events were omitted from CSV and historical Cash links exposed an opaque account ID. This was a defect correction to existing P1C behaviour, not a new feature or a change to financial records.
- **Affected documents:** `index.html`, `docs/FEATURE_REGISTER.md`, `docs/PRODUCT_ROADMAP.md`, `docs/DECISION_LOG.md`; Feature P1C Audit Trail and Safe Corrections.
- **Approval reference:** User reported the CSV discrepancy and confirmed the changes work on staging on 17 December 2026.
- **Consequences / follow-up:** Implemented on PR #101 (merge commit `acc34806f6f4ac2b6ffb9423cb4f0a882e251c8c`). PR #100 was closed unmerged because it conflicted with the subsequently merged PR #99; its CSV fix was carried forward on top of current `main` in PR #101. This is export-only: no audit records, transactions, balances or backup data are rewritten. Optional CSV presentation polish remains EN-P1C-02.


### DEC-017 — Complete Phase 2 after production verification
- **Date:** 17 December 2026
- **Status:** Completed
- **Decision:** Mark P2 Proper Cash Wallet Completed and advance the active roadmap to Phase 3 — Complete loan management.
- **Context and rationale:** The Cash Wallet core scope (PR #98), historical-link balance treatment (PR #99), and Audit History CSV correction (PR #101) are merged. The combined Phase 2 staging/iPhone regression and automated calculation/scenario checks had passed. The user then confirmed on 17 December 2026 that all recent changes work on production, satisfying the post-merge verification checkpoint.
- **Affected documents:** `docs/FEATURE_REGISTER.md`, `docs/PRODUCT_ROADMAP.md`, `docs/ENHANCEMENT_BACKLOG.md`, `docs/DECISION_LOG.md`.
- **Approval / verification reference:** User confirmation in chat on 17 December 2026: “All working on prod”. Merge commits: PR #98 `8888ae8a01ff5f344a6b5146538c0ade3d4efa7e`; PR #99 `c02a169b4c26a8eab4d0e5dae0fa4a2753e5cb83`; PR #101 `acc34806f6f4ac2b6ffb9423cb4f0a882e251c8c`.
- **Consequences / follow-up:** P2 is Completed. EN-P2-01 is implemented and production-verified. No unresolved critical/high issues were reported in this exit review. Optional backlog items remain separate and do not reopen the completed core scope. Phase 3 is now the next roadmap phase.


### DEC-018 — Defer Complete Loan Management and reprioritise Personal Lending
- **Date:** 17 December 2026
- **Status:** Approved
- **Decision:** Put Phase 3 — Complete loan management on hold until the user has gathered sufficient reliable lender information to validate its full agreed scope. Do not reduce the phase to a limited feature set merely to proceed. Make Phase 4 — Personal Lending intelligence the active next roadmap priority.
- **Context and rationale:** The user may have difficulty obtaining a lender repayment schedule and may not be able to update EMI and loan details regularly. Accurate loan principal/interest treatment and outstanding-balance calculations require dependable source information; an intentionally incomplete approximation risks false precision. The existing loan/liability functionality remains available and unchanged.
- **Affected documents:** `docs/PRODUCT_ROADMAP.md`, `docs/FEATURE_REGISTER.md`, `docs/DECISION_LOG.md`.
- **Approval reference:** User agreed to hold Phase 3 and move to the next phase on 17 December 2026.
- **Consequences / follow-up:** Phase 3 remains Not started and on hold; it is not cancelled and its agreed scope is not reduced. Phase 4 becomes the next priority. The current Personal Lending implementation was inspected: borrower records, principal/interest repayments, due-date status, basic analytics/PDF export and Lending Pool funding/activity already exist. Define Phase 4 slices against this baseline before coding. No app code, financial records or backup systems were changed by this decision.


### DEC-019 — Keep Lending Pool reconciliation snapshot-only and establish a dated opening baseline
- **Date:** 17 December 2026
- **Status:** Approved; staging validation passed
- **Decision:** Maintain the Lending Pool as a separately tracked pool with its own manually entered opening balance and effective date. Reconciliation records the counted balance, date, calculated balance and difference as a snapshot only; it must not automatically change the pool, loans, repayments, bank accounts or Cash Wallet. Any correction must be a separate, described and auditable adjustment movement.
- **Context and rationale:** The pool must be independently reconcilable without conflating it with bank accounts or general household cash. A reconciliation difference is evidence for review, not permission to silently rewrite financial history. Interest received increases pool cash but remains separately classified as interest income, not principal recovery.
- **Affected documents:** `index.html`, `docs/FEATURE_REGISTER.md`, `docs/PRODUCT_ROADMAP.md`, `docs/DECISION_LOG.md`.
- **Approval reference:** User explicitly approved the snapshot-only reconciliation approach during P4A scope definition on 17 December 2026 and confirmed all PR #105 staging scenarios passed on 17 December 2026.
- **Consequences / follow-up:** PR #105 implements the dated opening baseline, dated snapshot-only reconciliation history, classified Lending Pool movement ledger, explicit auditable increase/decrease adjustment movements, and CSV pool statement export. It was merged to `main` as `be5433375b61c365b3adf674087ea9a3133a8809` on 17 December 2026. Automated syntax, calculation, ledger and export checks passed. The user confirmed the 43 core P4A staging scenarios, focused adjustment workflow checks, and statement export checks passed using isolated sample data. GitHub Pages production deployment build/deploy jobs completed successfully, and the user confirmed the production checks passed on 17 December 2026. P4A is production-verified; Phase 4 remains In progress because broader borrower statements/schedules/settlement and edit/delete consistency remain in scope. Broader borrower statements/schedules/settlement and edit/delete consistency remain in Phase 4 scope. No production financial data or backup infrastructure was changed.


### DEC-020 — Use flexible monthly interest for borrower-initiated repayments
- **Date:** 18 December 2026
- **Status:** Completed — merged and production-verified 22 December 2026
- **Decision:** Personal Lending repayments remain borrower-initiated and flexible. Do not require a fixed repayment schedule, expected instalment amount or due date. Each loan may have its own monthly interest rate. Calculate interest against each returned principal portion using total elapsed months from the original lending date; outstanding principal continues accruing from that same original date. Use a ±5-day anniversary window for automatic month matching. Outside that window, ask the user to choose the total elapsed month count; support 0.5-month increments and show a suggested starting point without silently selecting it. Allow partial principal returns, interest-only receipts before principal repayment and after principal is fully repaid, delayed/partial interest collection, carry-forward unpaid interest and loan-specific advance interest credits. Distinguish interest due, actually received and pending. Only interest actually received creates income and affects Bank/Cash Wallet/Lending Pool balances; principal is never income.
- **Context and rationale:** Borrowers return principal whenever they can; fixed due dates and expected amounts do not reflect the real lending arrangement. The user explicitly rejected relying on generated repayment schedules and confirmed the flexible month-count, partial-return and delayed-interest behaviours during implementation and staging review. Transparent month counts and actual-receipt accounting avoid silently guessing elapsed time or recognising unpaid interest as cash income.
- **Affected documents:** `index.html`, `docs/FEATURE_REGISTER.md`, `docs/PRODUCT_ROADMAP.md`, `docs/DECISION_LOG.md`; Phase 4 Personal Lending (P4C), PR #109.
- **Approval / validation reference:** User confirmed all PR #109 staging scenarios passed on 18 December 2026, including interest calculation and month-window boundaries, manual half-month counts, principal-only and interest-only receipts, edit/delete linked-income consistency, borrower PDF/CSV, legacy-loan compatibility, Bank/Cash Wallet/Lending Pool treatment and iPhone Safari/Home Screen checks.
- **Consequences / follow-up:** Implemented and merged via PR #109 as merge commit `9aa45e58bef9ed5a6f16721a8d4f354c628c568d`. Cloudflare Pages staging preview deployed successfully. The user confirmed all staging scenarios passed and subsequently confirmed the merged production app is working on 22 December 2026; P4C is Completed. A separate Cloudflare Worker build check had failed and its root cause remains unidentified; it is not represented as resolved by the production confirmation. No Worker/D1/OAuth, Google Drive backup or service-worker code was changed, and no production financial records were touched by the PR. Phase 4 remains In progress for explicit settlement workflow and broader edit/delete/regression consistency.


### DEC-021 — Defer a dedicated Personal Lending settlement workflow
- **Date:** 22 December 2026
- **Status:** Deferred
- **Decision:** Do not implement a separate P4D explicit settlement workflow for Personal Lending at this time. Keep the existing flexible principal and interest repayment flows; do not add a new settlement action or require settlement-specific steps. Broader edit/delete consistency and integrated financial regression remain the next Phase 4 work.
- **Context and rationale:** After P4A, P4B and P4C were delivered and production-verified, the user said a dedicated P4D settlement workflow is not needed for now. Building an unused workflow would add unnecessary complexity to the lending experience.
- **Affected documents:** `docs/PRODUCT_ROADMAP.md`, `docs/FEATURE_REGISTER.md`, `docs/DECISION_LOG.md`.
- **Approval reference:** User explicitly deferred P4D in chat on 22 December 2026 and approved updating the roadmap documentation.
- **Consequences / follow-up:** P4D is deferred, not cancelled. It is removed from current Phase 4 core acceptance criteria and does not block Phase 4 completion for now. The next Phase 4 focus is P4E-style edit/delete consistency and cross-ledger regression, after inspecting current `main` and open PRs. Reconsider settlement only if the user later requests it or real use reveals a concrete need.

### DEC-022 — Keep partial recurring payments open until fully paid
- **Date:** 22 December 2026
- **Status:** Completed — merged and production-verified 22 December 2026
- **Decision:** A recurring Income/Expense occurrence may receive multiple actual payments. Keep it open with the unpaid remainder until the scheduled amount is fully recorded; do not advance the next-due pointer early. Preserve the scheduled due date separately from each actual payment date. Link an exact matching existing transaction rather than duplicating it. Editing or deleting linked transactions must recalculate occurrence paid/remaining amounts and schedule state consistently. Calendar and cash-flow forecast show the outstanding remainder. No automatic deductions or automatic carry-forward to the next occurrence. The existing Investment SIP recording flow remains separate and unchanged.
- **Context and rationale:** Real recurring bills may be paid in parts or later than the scheduled date. Treating the first partial payment as fully paid would hide the remainder and advance the schedule incorrectly; overwriting the due date would also erase useful schedule history. The user explicitly selected the open-until-fully-paid behaviour (option 1) on 22 December 2026.
- **Affected documents:** index.html, docs/FEATURE_REGISTER.md, docs/PRODUCT_ROADMAP.md, docs/DECISION_LOG.md; feature P5A.
- **Approval / validation reference:** User confirmed the PR #120 payment scenarios passed, including partial and full payment, schedule advancement, overpayment rejection, linking existing transactions, linked transaction edit/delete recalculation and rollback, and Calendar/forecast remainder handling. User also confirmed the updated Dashboard Upcoming payments visual distinction is better and works in the iPhone Home Screen shortcut.
- **Consequences / follow-up:** Implemented in PR #120. The latest Cloudflare Pages staging preview for commit 62a9cff3795bcf94e9641741a47efc295962e8ea deployed successfully. PR #120 was merged to `main` with merge commit `7bc919bfadaa355848de7efc6f4206bf30ec8faf`. The user confirmed post-merge production checks passed on 22 December 2026, completing P5A verification. Safari browser-only testing was not separately confirmed; the iPhone Home Screen shortcut was verified. No Worker, D1, OAuth, Google Drive backup, service-worker or production financial data changes were made.


### DEC-023 — Pause existing feature roadmap for premium frontend modernisation
- **Date:** 23 December 2026
- **Status:** Approved direction; planning/documentation only
- **Decision:** Make FM-01 — Premium Frontend and PWA Modernisation (My Money Next) the highest active priority. Pause the existing product-roadmap sequence without cancelling, deleting, reclassifying or marking complete any existing phase, feature, enhancement or deferred item. Build a new React + TypeScript + Vite frontend alongside the existing application, module by module, using isolated staging and synthetic data. Keep the current production application and URL operational until a separate final cutover is explicitly approved.
- **Context and rationale:** The user wants My Money to become a premium personal finance application and move beyond its current HTML/CSS-led frontend. The user selected a parallel new frontend rather than an in-place rewrite, and specifically requires the existing Cloudflare and data-backup code/settings to remain untouched. A separate frontend directory, build and staging environment provide a safer route to modernisation while preserving the current app.
- **Protected scope:** Existing production `main`, Cloudflare Pages/GitHub Pages production settings, Worker, D1, OAuth, Google Drive backup, production service-worker behaviour, production URL and all financial data. No production data connection, schema migration, backup modification, hosting change or release is authorised by this decision.
- **Repository preparation:** On 23 December 2026, `legacy-preserved-2026-12-23` was created from the then-current `main` commit `ea9620092badf283cd3a29e5adaa54ef827ba202`. A documentation-only branch `docs/premium-frontend-modernization-roadmap` was created for this proposal. The preservation branch is a source snapshot, not a deployed copy or financial-data backup. GitHub branch protection status must be independently inspected and must not be claimed until verified.
- **Affected documents:** `docs/PRODUCT_ROADMAP.md`, `docs/FEATURE_REGISTER.md`, `docs/DECISION_LOG.md`, `docs/FRONTEND_MODERNIZATION_PLAN.md`, `AGENTS.md`, `README.md`.
- **Approval reference:** User explicitly asked to pause the roadmap, add the high-priority PWA/frontend technology goal, build alongside the existing app, preserve a copy of current main, keep Cloudflare/backup code untouched, test modules separately and document the complete process for future AI agents. User approved the premium ambition and parallel-development approach in the conversation on 23 December 2026.
- **Consequences / follow-up:** FM-01 is Not started until implementation begins. First permitted activity after this documentation proposal is accepted: FM-01A read-only discovery of current source, open PRs, data/API contracts, existing staging configuration, deployment triggers and PWA/service-worker boundaries. Then present an isolation/architecture report and seek explicit approval before scaffolding. No code, Cloudflare, backup or financial-data changes have been made by this decision.


### DEC-024 — Defer recurring occurrence-management PR #124
- **Date:** 23 December 2026
- **Status:** Deferred; PR closed unmerged
- **Decision:** Close PR #124 (`feat: manage recurring payment occurrences`) without merging. Do not include its Skip, Cancel or Defer occurrence-management code in `main` or in the active FM-01 scope. Preserve the branch/PR as historical work for possible future reconsideration.
- **Context and rationale:** The user said this functionality is not currently needed and keeping an unmerged PR open creates unnecessary scope and confusion while the project changes priority to frontend modernisation.
- **Affected roadmap/feature IDs and documents:** P5 remaining candidates; `docs/PRODUCT_ROADMAP.md`, `docs/FEATURE_REGISTER.md`, `docs/DECISION_LOG.md`, `docs/FRONTEND_MODERNIZATION_PLAN.md`.
- **Approval reference:** User instruction in chat on 23 December 2026: close PR #124 and revisit the work in future if needed.
- **Consequences / follow-up:** GitHub confirms PR #124 is closed and `merged=false`. Its head branch is not the production baseline. P5A remains Completed; the broader occurrence-management work is deferred, not cancelled. Reconsider only after FM-01 priorities are reviewed and the user explicitly requests or approves that work. No code was merged and no production data or infrastructure was changed by closing the PR.



### DEC-025 — Approve FM-02 staging isolation remediation design
- **Date:** 23 December 2026
- **Status:** Approved design; documentation-only PR in review
- **Decision:** Approve the nine FM-02 design decisions: (1) preserve the existing production GitHub Pages → production Worker → production D1 path unchanged; (2) leave the existing `mymoney-staging` Pages project untouched; (3) propose a separate My Money Next staging Pages project; (4) require a dedicated staging Worker and dedicated staging D1, with no production binding; (5) use synthetic test data only; (6) disable Google OAuth and Google Drive backup in initial staging; (7) use staging-only credentials and protect staging/preview URLs with Cloudflare Access; (8) separate staging and production branches/build/deployment triggers; and (9) require the isolation acceptance checklist to pass before frontend scaffold or staging backend integration.
- **Context and rationale:** FM-01B read-only inspection confirmed the existing production Worker's Preview `DB` binding points to production D1 `mymoney-db`. Cloudflare Access protection for Pages staging previews remained unverified. A separate, independently verified staging path is required before My Money Next can safely test backend-connected functionality.
- **Affected documents:** `docs/FM-02_STAGING_ISOLATION_DESIGN.md`, `docs/CLOUDFLARE_INFRASTRUCTURE_AUDIT.md`, `docs/FRONTEND_MODERNIZATION_PLAN.md`, `docs/PRODUCT_ROADMAP.md`, `AGENTS.md`, `README.md`.
- **Approval reference:** User explicitly approved all nine FM-02 design decisions on 23 December 2026 and instructed that only a reviewable documentation PR be prepared. The user explicitly prohibited infrastructure changes, database creation, Cloudflare settings changes, frontend scaffold and deployment.
- **Consequences / follow-up:** This approval authorises documentation only. It does not authorise creating Pages/Worker/D1 resources, changing Access, secrets, bindings, DNS, build/deployment settings, GitHub branch protection or Actions, writing application code, scaffolding, deploying, accessing production financial data, merging this PR or cutting over production. After the documentation PR is reviewed and merged, request separate approval for FM-02A read-only preflight. Any infrastructure implementation, frontend scaffold or deployment requires separate explicit approval for that exact stage. The existing staging/production isolation remains **NOT VERIFIED** until the acceptance checklist is completed with evidence.


### DEC-026 — Authorise mock-only My Money Next frontend foundation
- **Date:** 23 December 2026
- **Status:** Mock-only frontend foundation merged to `staging-next` via PR #132; staging operations/lockfile documentation merged via PR #133; backend integration and production release remain unauthorised
- **Decision:** Create the React + TypeScript + Vite frontend foundation under `frontend-next/` using synthetic/mock-only content. Work on a feature branch based on `staging-next` and open a reviewable PR targeting `staging-next`. Do not deploy, merge, connect any backend/API, access production financial data, change Cloudflare/GitHub deployment settings, alter the legacy app, or touch production Worker/D1, OAuth, Google Drive backup, service worker, production URL or financial records.
- **Context and rationale:** Dedicated staging resources exist, but the Pages project is not connected/deployed and complete isolation/Access acceptance has not been demonstrated. A strictly local mock-only scaffold allows the frontend toolchain and application boundary to be prepared without using a live backend or sensitive data.
- **Affected IDs/documents:** FM-01/FM-03; `AGENTS.md`, `README.md`, `docs/FEATURE_REGISTER.md`, `docs/PRODUCT_ROADMAP.md`, `docs/FRONTEND_MODERNIZATION_PLAN.md`, and `docs/FM-03_FRONTEND_FOUNDATION.md`.
- **Approval reference:** User explicitly approved the mock-only `frontend-next/` scaffold in a reviewable GitHub PR, with no deployment or production changes, on 23 December 2026.
- **Consequences / follow-up:** PR #132 merged to `staging-next` as `99d9ff025e23cd5ed75516328fe2f2b68c4220fe`. PR #133 merged the lockfile and staging-isolation/operations documentation as `5254529d6e4514b3392e4a05b72d4999831ccf06`. The foundation remains mock-only; no backend integration or production cutover occurred.


### DEC-027 — Record the unmerged Worker Preview D1 isolation proposal

- **Date:** 23 December 2026
- **Status:** Historical proposal only; PR #134 closed unmerged. No Worker/D1 configuration change is attributed to this proposal.
- **Proposal:** If a Worker Preview is separately authorised and its effective configuration is verified, its `DB` binding must point only to the dedicated staging D1 database. The production top-level `DB` binding must remain unchanged. A Preview URL is public unless separately protected; synthetic data only.
- **Context and evidence:** PR #134 was opened to address a failed Worker Builds check caused by the absence of a Wrangler `previews` block. Its proposed `wrangler.jsonc` change was checked against the production and staging database identifiers, but the PR's own validation notes state that its branch was not included in the configured Worker Preview trigger and that no manual Preview deployment or D1 request was run.
- **Scope boundary:** PR #134 was closed without merge. Its proposed `wrangler.jsonc` change and `docs/WORKER_PREVIEW_D1_ISOLATION.md` file are not part of `staging-next` through that PR. Do not infer that Worker Preview isolation was implemented or accepted, and do not change Cloudflare settings, bindings, triggers, D1 or Worker resources without separate explicit approval.
- **Affected documents:** `docs/FM-01_PR_HISTORY_AUDIT.md`, `docs/DECISION_LOG.md`; PR #134 historical record.
- **Follow-up:** Any future Worker Preview isolation work requires a fresh read-only inspection of current Cloudflare state, a documented isolation plan and separate approval for each configuration or deployment action. This entry records the proposal's disposition; it does not authorise implementation.

### DEC-028 — Make Dashboard the first major visual milestone in My Money Next
- **Date:** 23 December 2026
- **Status:** Dashboard delivered to `staging-next` via PR #135 and refined via PR #137; staging-only, not production-released
- **Decision:** After establishing the technical frontend foundation and keeping the new frontend isolated from production, make the Dashboard the first major visual milestone for FM-01. Build it on a dedicated feature branch from `staging-next`, with a reviewable PR targeting `staging-next`. Use invented sample fixtures only. The Dashboard must distinguish Overall/lifetime and Monthly/selected-calendar-month views; separate current balances from period flow totals; separate investment contributions from current investment valuation; calculate surplus as income minus expenses minus investment contributions; keep Cash Wallet distinct; and present recent activity, spending, upcoming reminders and collapsible Financial Health in a restrained mobile-first layout.
- **Context and rationale:** The user explicitly selected the sequence “establish the technical foundation and prove staging/data isolation first, then make Dashboard the first major visual milestone.” The user has now instructed “Proceed” after the foundation and mock-only preview workflow were established. The Dashboard is the most useful first end-to-end UI slice for validating the new visual language and mobile layout before migrating other modules.
- **Safety and non-goals:** This approval covers mock-only Dashboard UI implementation, tests, documentation, a feature branch, PR and isolated Pages Preview. It does not authorise backend/API integration, production financial data, persistent storage, changes to legacy root files, Worker/D1/OAuth/Google Drive backup/service worker, Cloudflare settings, merge, production deployment or cutover. Preview URLs are public; fixtures must be invented and non-sensitive.
- **Affected IDs/documents:** FM-01/FM-01D; `frontend-next/src/App.tsx`, `frontend-next/src/styles.css`, `frontend-next/src/App.test.tsx`, `docs/FM-01D_DASHBOARD.md`, `docs/FRONTEND_MODERNIZATION_PLAN.md`, `docs/PRODUCT_ROADMAP.md`, `docs/FEATURE_REGISTER.md`, `docs/DECISION_LOG.md`.
- **Approval reference:** User's approved roadmap direction and subsequent “Proceed” instruction on 23 December 2026.
- **Consequences / follow-up:** PR #135 merged to `staging-next` as `194f8d1edf41b3d0fa8a5bb5da454c039a3f3996`; the Dashboard was user-reviewed on iPhone. PR #137 merged the fixture-derived accuracy/accessibility refinement as `166b8ca4b653916f5b465a5628cd0246cb36d05f`. PR #136 was closed unmerged after the refinement was transferred to a clean branch. Desktop/320px and separate Home Screen shortcut checks remain unconfirmed; production and backend integration remain out of scope.


### DEC-029 — Refine Dashboard financial consistency and interaction integrity
- **Date:** 23 December 2026
- **Status:** Approved for mock-only implementation in a reviewable PR
- **Decision:** Preserve the Dashboard visual direction reviewed positively by the user and perform a focused refinement pass on a separate feature branch targeting `staging-next`. The refinement must derive spending categories, percentages, cash-flow chart values and Financial Health indicators from the active sample fixtures; keep category totals reconciled to expenses; clearly label sample activity and reminders; remove inert controls that imply unsupported functionality; and improve keyboard/accessibility behaviour.
- **Context and rationale:** The initial Dashboard preview established the preferred visual direction. Review of the implementation identified static supporting panels that did not follow the selected period, hard-coded health values, and controls that looked interactive without having an action. Fixing these before broader module migration prevents misleading financial displays and interaction debt.
- **Safety and non-goals:** Use invented local fixtures only. This decision does not authorise API/backend integration, persistent storage, production data, legacy app changes, Cloudflare configuration changes, merge of PR #135 or the refinement PR, production deployment or cutover.
- **Affected IDs/documents:** FM-01/FM-01D/FM-01E; `frontend-next/src/App.tsx`, `frontend-next/src/styles.css`, `frontend-next/src/App.test.tsx`, `docs/FM-01D_DASHBOARD.md`, `docs/FRONTEND_MODERNIZATION_PLAN.md`, `docs/PRODUCT_ROADMAP.md`, `docs/FEATURE_REGISTER.md`, `docs/DECISION_LOG.md`.
- **Approval reference:** User explicitly instructed “proceed with the Dashboard refinement phase” on 23 December 2026, after reviewing and liking the initial Dashboard preview.
- **Consequences / follow-up:** Implement on `fm01e/dashboard-refinement-2026-12-23`; run typecheck, lint, tests and build; verify a Pages Preview for the exact PR head; retain iPhone/desktop manual review as a release gate. Do not merge without separate explicit approval.


### DEC-030 — Merge the reviewed Dashboard milestone and incremental refinement
- **Date:** 23 December 2026
- **Status:** Executed on `staging-next`
- **Decision:** After the user confirmed the iPhone review passed and approved the proposed sequence, merge the initial Dashboard milestone first, then merge the incremental refinement only after checking its clean diff, CI and isolated Pages Preview.
- **Execution:** PR #135 was squash-merged as `194f8d1edf41b3d0fa8a5bb5da454c039a3f3996`. Because the original refinement PR #136 was stacked on the pre-squash Dashboard branch and GitHub reported a non-mergeable comparison after retargeting, a clean branch was created from the updated `staging-next`; the incremental changes were transferred and verified in PR #137. PR #137 passed TypeScript, ESLint, six component tests, production build and dedicated Pages Preview for head `4fd2cd03b5a106804750fae991c402f116ced156`, then was squash-merged as `166b8ca4b653916f5b465a5628cd0246cb36d05f`. Superseded PR #136 was closed without merging.
- **Safety and non-goals:** Both merges target only `staging-next`. No merge to `main`, production deployment, API/backend integration, real financial data, persistence, legacy app change or infrastructure modification was performed.
- **Follow-up:** Preserve manual desktop and 320px review as outstanding until explicitly confirmed. Continue the next My Money Next milestone only after its scope and acceptance criteria are documented.


### DEC-031 — Establish the My Money Next design system before module migration
- **Date:** 23 December 2026
- **Status:** Design system merged to `staging-next` via PR #138; iPhone Safari input-focus and dialog checks passed; desktop/320px and separate Home Screen shortcut checks remain unconfirmed
- **Decision:** Begin FM-01C design-system consolidation after the Dashboard milestone. Establish semantic light/dark tokens, typography and spacing scales, reusable buttons, cards, badges, text fields, navigation, dialogs and empty/loading/error states. Provide an opt-in mock-only catalogue while keeping the Dashboard as the default route. Use the existing React/CSS toolchain and do not add a runtime dependency.
- **Context and rationale:** A shared design language and tested primitives should be established before migrating Transactions & Accounts or other modules. This avoids repeating one-off visual patterns and makes mobile/accessibility behaviour easier to validate consistently.
- **Safety and non-goals:** Work is confined to `frontend-next/` on a feature branch targeting `staging-next`; all example values are synthetic. No financial calculations, records, persistence, API, Worker, D1, OAuth, Drive backup, legacy application, production service worker or production deployment is changed. This does not authorise merge to `main` or production cutover.
- **Staging preview configuration:** To fulfil the user's prior request for automatic previews on all commits, the build-watch include path on the separate `mymoney-next-staging` Pages project was set to `*`. Preview branches remain `all`; production deployments remain disabled. No other Pages, production or Worker settings were changed.
- **Affected IDs/documents:** FM-01/FM-01C; `frontend-next/src/design-system/*`, `frontend-next/src/main.tsx`, `frontend-next/src/styles.css`, `docs/FM-01C_DESIGN_SYSTEM.md`, `docs/CURRENT_STAGING_OPERATIONS.md`, `docs/FRONTEND_MODERNIZATION_PLAN.md`, `docs/PRODUCT_ROADMAP.md`, `docs/FEATURE_REGISTER.md`, `frontend-next/README.md`.
- **Approval reference:** User accepted the FM-01 roadmap sequence and instructed “Proceed” to start the next milestone on 23 December 2026; the all-commit preview filter implements the user's earlier explicit request for automatic previews on all commits.
- **Consequences / follow-up:** PR #138 targets `staging-next`. CI run #18 and Pages Preview for code head `33370fac9ccf40a1e0f8b754fa8dcb876418b703` passed. Final documentation head `c9a0468d65a00b38bc151401907e159ca380d60e` also passed CI run #25 and an automatically triggered Pages Preview `30a17cd2`. Live browser checks passed for theme toggles, navigation, controls, feedback and dialog actions; iPhone/Home Screen and desktop/320px user checks remain pending. Do not merge without separate explicit approval for PR #138. Backend integration and production cutover remain blocked by existing isolation and approval gates.


### DEC-032 — Record FM-01C iPhone Safari acceptance results
- **Date:** 23 December 2026
- **Status:** Accepted iPhone checks recorded; PR #138 subsequently merged to `staging-next`; desktop/320px and separate Home Screen shortcut checks remain unconfirmed
- **Decision:** Record the user's confirmation that the FM-01C design-system showcase no longer triggers persistent iPhone Safari page zoom when focusing text fields, and that the dialog/popup usability check passed on iPhone.
- **Context and rationale:** These manual acceptance results supersede the earlier pending status for those specific checks only. They do not establish desktop, 320px viewport or separate Home Screen shortcut acceptance.
- **Affected documents:** `docs/FM-01C_DESIGN_SYSTEM.md`, `docs/PRODUCT_ROADMAP.md`, `docs/FRONTEND_MODERNIZATION_PLAN.md`, `docs/FEATURE_REGISTER.md`, `docs/CURRENT_STAGING_OPERATIONS.md`.
- **Approval reference:** User confirmations in chat on 23 December 2026: “Working fine” for the iPhone input zoom fix and “Already Passed” for the dialog/popup test.
- **Consequences / follow-up:** PR #138 merged to `staging-next` as `97be3c4c01b9243e556be1d88aa6bb0a1964f8be`. The user-confirmed iPhone input-focus zoom and dialog/popup checks remain accepted; desktop/320px and separate Home Screen shortcut checks remain outstanding. No production deployment or backend integration occurred.


### DEC-033 — Reproduce the existing main navigation in My Money Next

- **Date:** 23 December 2026
- **Status:** Main-aligned mock-only navigation shell merged to `staging-next` via PR #139; canonical module numbering clarified by DEC-034
- **Decision:** Use the current `main` application as the navigation and information-architecture source of truth. My Money Next must expose Home, Activity, Accounts and More as the four permanent mobile destinations, with More last. Opening one of the existing More tools exposes that selected module as a contextual fifth tab. The More hub must preserve the existing destinations and order: Investments, Personal Lending, Payments & Recurring, Reports, Budgets, Savings Goals, Calendar, Wealth, Data Health, Settings & Backups.
- **Context and rationale:** The user requested that all tabs be established on the Home Screen before migrating modules and explicitly directed that the existing `main` application be referenced. Reusing the proven navigation prevents a competing or unnecessarily expanded tab model.
- **Safety and non-goals:** Implementation is limited to `frontend-next/` on a feature branch targeting `staging-next`, using synthetic/mock data. No legacy root files, production `main`, financial records, persistent storage, API/backend, Worker, D1, OAuth, Drive backup, Cloudflare configuration or production deployment may be changed. Navigation readiness does not mean each module is implemented.
- **Affected IDs/documents:** FM-01/FM-01F; `frontend-next/src/App.tsx`, `frontend-next/src/styles.css`, `frontend-next/src/App.test.tsx`, `docs/FM-01F_NAVIGATION_SHELL.md`, `docs/FEATURE_REGISTER.md`, `docs/PRODUCT_ROADMAP.md`, `docs/DECISION_LOG.md`.
- **Approval reference:** User said “Refer main to build accordingly” and then “Ok do it” on 23 December 2026.
- **Consequences / follow-up:** PR #139 merged to `staging-next` as `5fcf12800c425e70ef0501ec34836738f202de33`; the user confirmed the preview worked on iPhone before approving merge. The navigation shell is cross-cutting foundation work, not canonical FM-01F module delivery.


### DEC-034 — Resolve navigation-shell milestone naming and confirm FM-01E sequence

- **Date:** 23 December 2026
- **Status:** Scope clarification recorded; documentation PR #140 merged to `staging-next`
- **Decision:** Treat the navigation shell delivered by PR #139 as cross-cutting foundation work, not as canonical module FM-01F. Preserve the approved module sequence: FM-01E Transactions & Accounts; FM-01F Budgets, Goals & Recurring; FM-01G Personal Lending; FM-01H Investments and Wealth; FM-01I Analytics and Reports; FM-01J Settings and Platform; FM-01K Integration and Release Readiness. The next module is FM-01E.
- **Context and rationale:** The navigation-shell PR/file was labelled FM-01F, which conflicts with the already approved sequence in the modernisation plan. Renumbering later modules would create avoidable traceability drift. The navigation work is a cross-cutting prerequisite that exposes destinations but does not implement their business functionality.
- **Affected documents:** `docs/FRONTEND_MODERNIZATION_PLAN.md`, `docs/PRODUCT_ROADMAP.md`, `docs/FEATURE_REGISTER.md`, `docs/FM-01F_NAVIGATION_SHELL.md`, `docs/FM-01E_TRANSACTIONS_ACCOUNTS.md`.
- **Approval reference:** User approved PR #139 merge to `staging-next` after confirming its preview worked; user then agreed to reconcile documentation and define the next module scope.
- **Consequences / follow-up:** PR #139 was squash-merged to `staging-next` as `5fcf12800c425e70ef0501ec34836738f202de33`. Its navigation shell is merged and user-tested on iPhone. PR #140 merged to `staging-next` as `c6ab70ae46670df00cc1b6243ac6643f6cd206e6`; FM-01E scope was documented and implementation subsequently began under DEC-035. The historical navigation document retains its original filename for traceability but explicitly explains the corrected tracking classification. No code, production branch, backend, financial data or infrastructure is changed by this documentation update.


### DEC-035 — Authorise the first mock-only FM-01E implementation slice

- **Date:** 23 December 2026
- **Status:** Initial mock-only workspace slice merged via PR #141; payment-mode and transaction-management follow-ups merged via PRs #142/#143
- **Decision:** Proceed with FM-01E Transactions & Accounts on a feature branch targeting `staging-next`, using synthetic in-memory data only. The first slice may implement typed ledger rules, account list/create, Cash Wallet separation, transaction entry for Income/Expense/Investment/Transfer, derived account balances and basic Activity search/type filtering.
- **Context and rationale:** The user explicitly instructed “Merge and proceed next step” after approving the documentation PR #140. The approved FM-01E scope document defines the financial invariants and wider acceptance criteria.
- **Safety and non-goals:** No production branch, API/backend, Worker, D1, OAuth, Google Drive, localStorage/IndexedDB, backup, real financial data or Cloudflare configuration changes. No merge to `main), production deployment or cutover. This first slice does not complete the full FM-01E milestone.
- **Affected files:** `frontend-next/src/transactions/ledger.ts`, `ledger.test.ts`, `TransactionsWorkspace.tsx`, `TransactionsWorkspace.test.tsx`, `transactions.css`, `frontend-next/src/App.tsx`, and FM-01E documentation.
- **Approval reference:** User instruction on 23 December 2026: “Merge and proceed next step”.
- **Consequences / follow-up:** PR #141 merged to `staging-next` as `0bfecd3271d6189c6c127552a397ed629a3dabce`; PR #142 restored Account/Cash payment-mode parity as `6bdf2519588c290163d99e32379ddd5f40585f22`; PR #143 added transaction detail/edit/delete and category parity as `910305f1aa994b9b9323f515a789b15b423865b8`. FM-01E remained open and continued through PRs #146–#151; see the PR history ledger.


### DEC-036 — Preserve the existing My Money product throughout modernisation

- **Date:** 23 December 2026
- **Status:** Approved
- **Decision:** My Money Next is a modernisation of the existing My Money product, not a replacement with reduced functionality. The current `main` application is the functional baseline. The primary goal is to upgrade UI, styling, navigation, usability, accessibility, responsiveness and maintainability while preserving all established features, workflows, calculations, settings, edge cases, linked-record effects and data integrity. Framework, language, architecture and data-structure changes are implementation means only and do not authorise silent product-behaviour changes or feature omissions.
- **Required process:** Before implementing each module, inspect and document its complete legacy behaviour and edge cases; classify each capability as Preserve, Improve, New, Change (explicit user approval required) or Deferred (reason and revisit milestone required); identify improvements separately; design the modern UI; implement; run old-versus-new parity and cross-module regression tests; obtain user staging acceptance; reconcile documentation; and request explicit approval for the specific merge. A module is not complete while existing functionality is unaccounted for.
- **Data compatibility:** Any data-structure/schema change requires field-level legacy mapping, missing/historical-field handling, ID and linked-record integrity, explicit financial/date/rounding semantics, non-destructive migration and rollback planning, and tests proving no loss, duplication or silent reclassification. Real-data migration or irreversible action requires separate explicit approval.
- **Context and rationale:** The user clarified on 23 December 2026 that the main focus must remain existing features and useful improvements, while the main goal is UI and styling modernisation; language and data-structure changes are implementation choices, not permission to drop functionality.
- **Affected documents:** `AGENTS.md`, `docs/FRONTEND_MODERNIZATION_PLAN.md`, `docs/PRODUCT_ROADMAP.md`, `docs/FEATURE_REGISTER.md`, `.github/PULL_REQUEST_TEMPLATE.md`, `README.md`, and all FM-01 module parity/scope documents.
- **Approval reference:** User instruction in chat on 23 December 2026: “Update development process and documentation”.
- **Consequences / follow-up:** Apply this standard to every current and future FM-01 module and cross-cutting PR. Update each module's parity inventory before implementation and keep deferred legacy capabilities visible. No code, production branch, real financial data, backend, Worker, D1, OAuth, backup or Cloudflare infrastructure is changed by this decision/documentation update.

### DEC-037 — Add safe transaction detail, edit and delete flows in FM-01E

- **Date:** 23 December 2026
- **Status:** Merged to `staging-next` via PR #143 on 23 December 2026; full FM-01E acceptance remains open
- **Decision:** Continue FM-01E with a focused mock-only Activity slice for transaction details, editing and confirmation-based deletion. Editing must preserve record identity and reuse ledger validation. Deletion must require confirmation and derive balances from the remaining ledger. Generic actions must reject records marked as system-managed or linked to lending, recurring or liability records.
- **Context and rationale:** After the user confirmed the Account/Cash payment-mode restoration preview passed and approved PR #142 merge to `staging-next`, the next agreed FM-01E gap is ordinary transaction management and safe handling of linked records.
- **Safety and non-goals:** Synthetic in-memory fixtures only. This does not implement real cross-module linkage, persistence, audit history, backend/API, Worker/D1, production data, Cloudflare configuration, account edit/delete or production deployment. It does not authorise merge to `main` or production cutover.
- **Affected files:** `frontend-next/src/transactions/ledger.ts`, `ledger.test.ts`, `TransactionsWorkspace.tsx`, `TransactionsWorkspace.test.tsx`, `transactions.css`, `docs/FM-01E_TRANSACTIONS_ACCOUNTS.md`, `docs/FEATURE_REGISTER.md`, and this decision log.
- **Approval reference:** User instructed “Continue” on 23 December 2026 after PR #142 was merged into `staging-next`. The instruction authorises continuing the existing mock-only FM-01E implementation sequence, not merging this new PR.
- **Consequences / follow-up:** Implemented on `fm01e-transaction-edit-delete-2026-12-23` and squash-merged to `staging-next` through PR #143 as `910305f1aa994b9b9323f515a789b15b423865b8`. The PR branch was synchronised with the latest `staging-next` using merge commit `698d8b1f27684608e1b86a267333bd5b6f6f30d3`; exact-head TypeScript, ESLint, unit tests and production build passed. The user confirmed the transaction-management and financial-safety scenarios on the PR preview. The exact PR-head Pages preview and merged `staging-next` deployment both succeeded. No production `main`, backend, Worker, D1, persistent storage or real financial data changed. Account editing/deletion, actual linked-record integration, advanced filters, Cash adjustments, reconciliation, lending-linked Activity and Dashboard-ledger integration remain open; a separate manual retest of the merged staging URL is not recorded.


### DEC-038 — Restore legacy transaction category dropdowns in FM-01E

- **Date:** 23 December 2026
- **Status:** Implemented and merged to `staging-next` via PR #143 on 23 December 2026
- **Decision:** Carry forward the exact type-specific category catalogues from `main` into the Next transaction form. Expense, Income and Investment each receive their own dropdown options. Transfer has no category selector. Editing a historical transaction with a category no longer in the catalogue must preserve that value as an explicit existing option rather than silently replacing it.
- **Context and rationale:** After testing the transaction edit/delete preview, the user asked about the category dropdown available in `main`. Inspection of `main/index.html` at source commit `c63bcd0cebf38544ae50e2ac38f7edeae6a7240f` confirmed `transactionCategories` and `updateTransactionCategories` define these exact behaviours. Category parity is part of the existing FM-01E legacy-parity requirement, not a new unrelated feature.
- **Safety and non-goals:** Synthetic/mock-only UI and ledger fixtures. No legacy `main` files, production data, persistence, backend/API, Worker, D1, Cloudflare configuration or production deployment changes. This does not authorise merging PR #143.
- **Affected files:** `frontend-next/src/transactions/TransactionsWorkspace.tsx`, `TransactionsWorkspace.test.tsx`, `docs/FM-01E_TRANSACTIONS_ACCOUNTS.md`, `docs/FEATURE_REGISTER.md`, `docs/PRODUCT_ROADMAP.md`, and this decision log.
- **Approval reference:** User reported the category dropdown gap after confirming the transaction edit/delete preview was working and asked that it match `main`.
- **Consequences / follow-up:** The exact legacy category arrays and type-switch behaviour, hidden Transfer category, and preservation of historical custom category values were implemented and merged through PR #143 as `910305f1aa994b9b9323f515a789b15b423865b8`. Automated workspace coverage, exact-head typecheck, ESLint, unit tests and production build passed. The user confirmed the category scenarios on the PR preview, and both the exact PR-head and merged staging Pages deployments succeeded. This remains mock-only; it is not a production release. Account edit/delete, actual linked-record integration, advanced filters, reconciliation, cash adjustments and lending-linked Activity remain open.



### DEC-039 — Restore legacy account edit and safe deletion workflows in FM-01E

- **Date:** 23 December 2026
- **Status:** Implemented and merged to `staging-next` via PR #146; account CRUD parity remains partial because lending-reference protection and account audit history are outstanding
- **Decision:** Continue FM-01E on a focused feature branch targeting `staging-next`. Restore account creation purpose/notes and account editing for name/nickname, purpose and notes. Keep institution/bank, account type, opening balance and opening date immutable through the ordinary edit form. Allow account deletion only when no transaction uses the account as source or transfer destination, and require explicit confirmation.
- **Context and rationale:** The legacy `main` workflow at `index.html` commit `c63bcd0cebf38544ae50e2ac38f7edeae6a7240f` exposes name/nickname, purpose and notes editing, while preserving bank, type and opening balance. Its deletion guard prevents removal when transaction or lending-loan/repayment history references the account. These behaviours are part of FM-01E parity and must not be replaced by destructive shortcuts.
- **Safety and known limits:** Synthetic in-memory fixtures only. The current Next mock model has no Personal Lending record collection and no audit-event model. Therefore lending-reference deletion protection and account edit/delete audit history remain explicitly unimplemented; this slice must not claim full account CRUD parity. No persistence, backend/API, Worker, D1, OAuth, backups, real financial data, Cloudflare settings, production branch or production deployment changes.
- **Affected files:** `frontend-next/src/transactions/ledger.ts`, `TransactionsWorkspace.tsx`, `TransactionsWorkspace.test.tsx`, `transactions.css`, `docs/FM-01E_TRANSACTIONS_ACCOUNTS.md`, `docs/FEATURE_REGISTER.md`, `docs/PRODUCT_ROADMAP.md`, and this decision log.
- **Approval reference:** User instruction “Merge and proceed next step” on 23 December 2026 after PR #145 was merged; this authorises continuing the approved FM-01E mock-only implementation sequence, not merging this new PR.
- **Consequences / follow-up:** PR #146 merged to `staging-next` as `1b7f5d9173b72df6e8c99e9df48e0287d5c80f79`. Account name/purpose/notes editing and transaction-reference deletion protection are present in the staging baseline. Lending-reference deletion protection and account audit history remain open; full account CRUD parity is not claimed.


### DEC-040 — Allow free-text account purposes

- **Date:** 23 December 2026
- **Status:** Implemented and merged to `staging-next` via PR #146; user confirmed the purpose-entry change worked before merge
- **Decision:** Account purpose on both account creation and editing is a free-text field. Common purposes may be offered as optional suggestions, but the user is not restricted to a predefined catalogue. Preserve existing and historical purpose strings unless the user explicitly changes them. Keep the existing Cash account creation default of “Physical cash”.
- **Context and rationale:** The user reported that the limited account-purpose choices were too restrictive. Inspection of `main/index.html` at `c63bcd0cebf38544ae50e2ac38f7edeae6a7240f` confirmed a fixed legacy purpose list. The requested change is an intentional usability improvement over that baseline, not a claim of exact dropdown parity.
- **Affected files:** `frontend-next/src/transactions/TransactionsWorkspace.tsx`, `TransactionsWorkspace.test.tsx`, and `docs/FM-01E_TRANSACTIONS_ACCOUNTS.md`.
- **Approval reference:** User feedback “Limited purpose in Account” on 23 December 2026, followed by acceptance of the proposed free-text field with optional suggestions.
- **Consequences / follow-up:** Test arbitrary purpose entry on account creation and editing, verify Cash still defaults to “Physical cash”, and confirm editing unrelated account fields does not alter existing purpose text. No data migration is required because purpose remains a string field. PR #146 merged to `staging-next` as `1b7f5d9173b72df6e8c99e9df48e0287d5c80f79`. User confirmed the purpose-entry change worked before merge. Lending-reference deletion protection and account audit history remain open. No production change occurred.


### DEC-041 — Record current-main Activity parity inventory before implementation

- **Date:** 23 December 2026
- **Status:** Activity filter slice merged to `staging-next` via PR #147; remaining linked-record and full module parity remain open
- **Decision:** Use the current production `main` Activity behaviour as the functional baseline for FM-01E. Record and preserve its full period, search, kind, account, category, amount-range, clear-filter, result-count, ordering, transaction-detail and linked-record behaviours. Separate capabilities that can be delivered in the current mock-only Activity slice from those that require real Personal Lending, Recurring and Audit domain models.
- **Context and evidence:** Re-inspected `index.html` at current `main` commit `0bd19e7df9607ca3b06e550ae0e5fe7261de3a37`, including Activity markup, filter state/handlers, `renderActivity`, `lendingActivityEvents`, `txHTML`, transaction detail/edit/save/delete handlers and recurring/audit integration. Compared with `TransactionsWorkspace.tsx`, `ledger.ts`, `store.ts` and current tests at staging commit `1b7f5d9173b72df6e8c99e9df48e0287d5c80f79`.
- **Findings:** Current Next Activity supports only basic search and four transaction kinds. Account/category/amount/date filters, clear-all, result count, full search dimensions and deterministic tie ordering are absent or partial. Lending event display, recurring-linked edit constraints, audit event snapshots/rollback and legacy unlinked Cash preservation depend on domain models not present in the Next mock workspace.
- **Scope:** The first mock-only filter slice is implemented in PR #147: all-time/month/custom period, account/category/amount/type filters, complete search fields, clear-all, result count and deterministic ordering. Linked Lending/Recurring/Audit and historical unlinked-Cash compatibility remain deferred until their true models are integrated; do not fabricate linked records or duplicate balance effects. No production branch, data, Worker, D1, OAuth, backups or Cloudflare configuration changes.
- **Approval reference:** User instruction “Proceed” on 23 December 2026 to begin the Activity module audit and next-step work.
- **Consequences:** Keep FM-01E open. PR #147 adds component tests for account/category, inclusive amount bounds, month/custom range and invalid dates, search by kind, clear-all and transfer source/destination filtering. PR #147 merged to `staging-next` as `f6cb0d0cf5481c77c772472fe119585c6bad84d7`. The user subsequently tested the agreed audit/export scenarios on the later integrated preview; see the consolidated current checkpoint and PR history ledger. See Section 13 of `FM-01E_TRANSACTIONS_ACCOUNTS.md`.


### DEC-042 — Restore account detail, physical-cash adjustment and reconciliation workflows in FM-01E

- **Date:** 23 December 2026
- **Status:** Implemented and merged to `staging-next` via PR #148; full FM-01E acceptance remains open
- **Decision:** Continue FM-01E on `staging-next` with account detail views, Cash Wallet physical-cash adjustments, and account reconciliation comparisons. Account details expose account metadata, recent linked transactions, adjustment history and reconciliation history. Cash adjustments require direction, positive amount, valid date and a reason; they are separate balance movements, not income or expense transactions. Reconciliation compares a dated derived app balance with a user-entered actual balance and saves the comparison without mutating any ledger record or balance.
- **Context and rationale:** The user instructed “Continue” after approving merge of PR #147. The legacy `main/index.html` account-detail flow includes recent account activity, physical cash adjustment, and account reconciliation with dated balance breakdown/history. These are established product behaviours and therefore part of FM-01E parity, not an optional redesign.
- **Safety and limitations:** Synthetic in-memory preview data only. Cash decreases cannot make the wallet negative on the adjustment date. Reconciliation dates and adjustment dates cannot precede account opening or exceed the current app date. The mock data model does not yet include durable storage, full audit-event/rollback integration, lending/pool movement references, statement imports, pending bank items, or exports; these remain explicitly open and must not be represented as completed legacy parity. No production `main`, Worker, D1, OAuth, backup, Cloudflare settings or real financial data is changed.
- **Affected files:** `frontend-next/src/transactions/TransactionsWorkspace.tsx`, `TransactionsWorkspace.test.tsx`, `transactions.css`, `docs/FM-01E_TRANSACTIONS_ACCOUNTS.md`, `docs/FEATURE_REGISTER.md`, `docs/PRODUCT_ROADMAP.md`, and this decision log.
- **Approval reference:** User instruction “Continue” on 23 December 2026 after approving the PR #147 merge to `staging-next`; this authorises the next mock-only FM-01E implementation slice, not its merge.
- **Consequences / follow-up:** Test adjustment increase/decrease, mandatory reason, invalid dates, negative-balance guard, date-aware balance derivation, reconciliation difference and proof that reconciliation does not change balances. Run exact-head typecheck, ESLint, unit tests and production build; verify matching Pages Preview and request user iPhone review. PR #148 merged to `staging-next` as `d716900588acf488de0a56913e442dc642957db7`. Exact-head TypeScript, ESLint, 57/57 unit tests and production build passed; matching Pages deployment succeeded. See the current FM-01E checkpoint for later persistence/audit work.


### DEC-043 — Approve browser-local persistence and audit boundary for FM-01E
- **Date:** 23 December 2026
- **Status:** Design approved; documentation merged via PR #149; implementation subsequently approved and merged via PR #150
- **Decision:** Use a versioned, origin-scoped browser-local workspace store on the stable `staging-next.mymoney-next-staging.pages.dev` origin for synthetic My Money Next test data. Store accounts, transactions, Cash adjustments, reconciliations and their audit events in one validated envelope. Commit each record mutation and its audit event atomically; preserve the last committed state on storage failure. Do not connect any backend or import legacy data.
- **Context and rationale:** PR #148 restored account details, Cash Wallet adjustments and reconciliation, but the Next implementation remains in-memory and loses changes on refresh. The existing `main` application at `0bd19e7df9607ca3b06e550ae0e5fe7261de3a37` provides the reference for local persistence, before/after audit snapshots, 250-event retention and rollback on failed saves. The new Pages preview is a separate origin from production and has a stable branch alias; however, it is public and is not suitable for private financial data.
- **Safety boundary:** Synthetic data only; no production app storage key, Worker, D1, OAuth, Google Drive, production records, cloud sync, secrets or Cloudflare configuration. The user reviewed and approved this design on 23 December 2026. This approval covers only the browser-local synthetic staging implementation described here; backend integration and real-data migration remain unapproved.
- **Affected documents:** `docs/FM-01E_STORAGE_AUDIT_DESIGN.md`, `docs/FM-01E_TRANSACTIONS_ACCOUNTS.md`, `docs/FEATURE_REGISTER.md`, `docs/PRODUCT_ROADMAP.md`.
- **Approval reference:** User instruction “Proceed” after PR #148 was merged; interpreted as permission to prepare the next FM-01E design step, not as approval for storage implementation or any infrastructure change.
- **Consequences / follow-up:** The approved design was merged as documentation-only PR #149 (`790f0ddb1b3e76fba13b1e2849ee6c1875e0cf4c`). Implementation merged via PR #150 (`6cdf624c87974ca162aca4c4dd13222aacc92660`); audit history and CSV presentation merged via PR #151 (`f43688e871a260ecfc77b5c6e7da30dae0d20f4e`). The user reported the preview passed and the merged staging deployment succeeded. No production or backend integration was authorised. Any backend or production data change requires separate approval.

### DEC-044 — Implement isolated browser-local persistence and atomic audit capture

- **Date:** 23 December 2026
- **Status:** Implemented and merged to `staging-next` via PR #150; audit presentation delivered in PR #151
- **Decision:** Implement the user-approved DEC-043 design in My Money Next using one schema-versioned, origin-scoped localStorage envelope for synthetic Accounts, Transactions, Cash adjustments, Reconciliations and audit events. Each supported mutation and its audit event must commit together; failed writes must not publish a partial change.
- **Context and rationale:** The current in-memory workspace loses records on refresh/remount. The legacy app provides the functional reference for persistence and before/after audit snapshots, but its storage keys, data, credentials and backup integrations must remain isolated.
- **Implementation:** Dedicated key `mymoney-next:fm01e:workspace:v1`; first-run fixture seeding only when absent; explicit collection validation; malformed/unsupported data preservation; atomic record+audit writes; create/update/delete snapshots; 250-event retention; surfaced storage errors. Automated tests cover reload restoration, empty collections, malformed JSON, write failure and retention.
- **Scope not yet delivered:** Audit history presentation, readable field-level summaries, expandable snapshots and CSV export were delivered in PR #151. Real lending/recurring linked-record integration remains deferred until those domain models are implemented.
- **Safety boundary:** Synthetic staging data only. No backend/API, Worker, D1, OAuth, Google Drive, real financial data, Cloudflare configuration, production `main` or production deployment changes.
- **Approval reference:** User explicitly approved the design (“Yes”) and the documentation PR merge (“Yes”) on 23 December 2026. This authorises implementation within the stated boundary, not merge of the implementation PR.
- **Consequences / follow-up:** PR #150 merged to `staging-next` as `6cdf624c87974ca162aca4c4dd13222aacc92660`; PR #151 merged as `f43688e871a260ecfc77b5c6e7da30dae0d20f4e`. User reported the preview passed; the matching merged staging deployment succeeded. The implementation remains synthetic-only. Full Data Health, rollback and cross-module audit parity remain open.


### DEC-045 — Provide separate summary and detailed audit CSV exports

- **Date:** 23 December 2026
- **Status:** Implemented and merged to `staging-next` via PR #151.
- **Decision:** Provide two audit CSV exports. Summary CSV emits one row per audit event with a readable event summary. Detailed CSV emits one row per changed field and includes a shared export-local Event ID for fields from the same action plus an export-local Record reference shared across events for the same underlying record. Do not expose internal IDs or raw snapshots.
- **Context and rationale:** A single detailed export can produce several rows for one create/update action, making it difficult to tell that those rows belong to one transaction. The user asked for a clearer approach and approved the two-format design before implementation.
- **Consequences:** Both formats cover all retained events, preserve account/record context, use display account names, include UTF-8 BOM and escape spreadsheet-formula-leading values. The user reported the preview passed. PR #151 merged as `f43688e871a260ecfc77b5c6e7da30dae0d20f4e`; matching staging deployment succeeded. This is export presentation only and does not alter audit storage or financial balances.


### DEC-046 — Design safe editing of original Personal Lending principal

- **Date:** 24 December 2026
- **Status:** Approved for design/documentation only; implementation not yet authorised.
- **Decision:** Document a new My Money Next improvement that lets a user edit the original principal lent on an existing loan. Preserve the existing legacy borrower-detail edit fields and repayment workflows. The proposed principal edit must validate against cumulative principal already repaid, preview the revised outstanding principal and linked Account/Cash/Lending Pool effects, preserve actual repayment and interest receipts, recalculate only clearly identified derived interest values, and commit linked changes/audit atomically.
- **Context:** The user identified that the current legacy Lending edit workflow cannot change the original principal lent. Inspection of `main/index.html` confirms `openEditLendingDetails` / `saveLendingDetails` edits borrower name, phone, purpose, monthly rate and notes, but does not edit principal. This is therefore a new improvement, not legacy parity.
- **Scope boundary:** The first design keeps lending date, payment mode, source account and historical/current-balance treatment unchanged. It does not edit/delete repayments or alter actual interest received. The design must use the canonical lending calculation and balance/pool ledger; no form-only principal patch is acceptable.
- **Affected documents:** `docs/FM-01_PERSONAL_LENDING_DESIGN.md`, `docs/LEGACY_FEATURE_PARITY_AUDIT_2026-12-24.md`, `docs/ENHANCEMENT_BACKLOG.md`, `docs/PRODUCT_ROADMAP.md`, `docs/FEATURE_REGISTER.md`, and this decision log.
- **Approval reference:** User instruction “Proceed” on 24 December 2026, following the proposal to document the improvement before implementation. This authorises design/documentation only—not application code, PR merge, backend/infrastructure changes or production release.
- **Consequences:** Track as EN-P4-01 (Prioritised for design). Implementation requires a separate explicit approval after review of the design and the Lending domain/ledger dependencies. See `FM-01_PERSONAL_LENDING_DESIGN.md` for validation, invariants, failure handling and acceptance scenarios.

### DEC-047 — Defer the zero-cost-first My Money conversational assistant until migration readiness

- **Date:** 24 December 2026
- **Status:** Approved future direction; implementation deferred.
- **Decision:** Plan a future in-app My Money conversational assistant using a zero-cost-first approach. The initial assistant should use deterministic intent handling, documented help, existing application search/navigation, and authoritative domain functions. It must not require a paid AI API or additional paid infrastructure. Optional external AI may be evaluated only as a separate, explicitly approved future decision.
- **Scope:** Eventual capabilities include application help, navigation, read-only financial search and deterministic analysis, then draft/review/explicit-confirmation create, edit and delete operations across supported modules. Existing manual UI remains fully functional.
- **Safety:** Every financial/data mutation requires a complete review and explicit confirmation of the exact operation before execution. The assistant must use existing validated business logic, never write directly to storage, prevent duplicate execution, verify results and preserve auditability. Ambiguous or unsupported requests fail safely.
- **Future feature compatibility:** New and materially changed features should document their entities, navigation, read/search operations, domain actions, validation, calculations, linked-record effects, audit requirements and assistant-support status. A future central capability registry must require explicit registration and tests; no feature receives write access automatically.
- **Context and rationale:** My Money Next is still migrating from the legacy application toward an advanced architecture and data model. Building the assistant before the migration, staging isolation, domain contracts and feature parity are technically established would create rework and risk inaccurate or unsafe operations. The user wants to preserve data and avoid incorrect entries, and has selected a zero-cost-first approach because this is a personal app with no budget for recurring services.
- **Readiness gate:** Do not begin implementation until the evidence listed in docs/MY_MONEY_AI_ASSISTANT_ROADMAP.md Section 4 is reviewed and the user separately approves starting the initiative. A successful mock-only Pages Preview is not proof of backend, database, migration or production readiness.
- **Affected documents:** docs/MY_MONEY_AI_ASSISTANT_ROADMAP.md, docs/PRODUCT_ROADMAP.md, docs/ENHANCEMENT_BACKLOG.md, AGENTS.md, README.md, .github/PULL_REQUEST_TEMPLATE.md.
- **Approval reference:** User agreed to a zero-cost-first roadmap and asked on 24 December 2026 to document the initiative for pickup once the My Money Next migration has a technically founded basis.
- **Consequences / follow-up:** Track as EN-FM-AI-01 (P3, Deferred). It does not interrupt or reorder the active My Money Next migration, staging isolation, feature-parity or Dashboard priorities. No implementation, paid API, production integration, real-data access, migration or cutover is authorised by this decision.


### DEC-048 — Use canonical source records with deterministic derived ledger projections
- **Date:** 24 December 2026
- **Status:** Approved architecture decision; implementation not yet authorised.
- **Decision:** Canonical business/source records remain the sole persisted source of truth. Account, Cash Wallet and Lending Pool postings and balances are deterministic projections derived from those source records. Do not maintain a second independently authoritative or user-editable persisted ledger.
- **Context and rationale:** This follows the proposed FM-01E financial-domain design. Deriving effects from canonical records avoids duplicated accounting state, makes balances reproducible, and keeps linked business workflows authoritative. The projection may be computed or safely cached only if it is disposable, rebuildable and never treated as an independent source of truth.
- **Scope boundary:** This approves the source-record/derived-projection architecture only. It does not select money representation, date rules, insufficient-balance behaviour, historical Cash mapping, Lending Pool/interest linkage, schema migration, persistence strategy or implementation scope. It does not authorise application code, data migration, backend/Cloudflare changes, production access or release.
- **Affected documents:** `docs/FM-01E_FINANCIAL_DOMAIN_LEDGER_DESIGN.md`, `docs/FM-01E_TRANSACTIONS_ACCOUNTS.md`, `docs/FEATURE_REGISTER.md`, `docs/PRODUCT_ROADMAP.md`, `docs/FRONTEND_MODERNIZATION_PLAN.md`, `docs/FM-01_PR_HISTORY_AUDIT.md`, `docs/LEGACY_DOCUMENTATION_CONSISTENCY_AUDIT.md`, `docs/ENHANCEMENT_BACKLOG.md`, and `frontend-next/README.md`.
- **Approval reference:** User explicitly approved the architecture in chat on 24 December 2026: “Yes”, following the separate review question after PR #156 had been merged.
- **Consequences / follow-up:** The architecture choice in Section 3 of the FM-01E design is now approved. All other open decisions remain open. Complete the read-only source mapping and decision review before proposing implementation. Any derived cache must be safely rebuildable from canonical records and must not be edited independently.
### DEC-049 — Use integer minor units for internal money representation
- **Date:** 24 December 2026
- **Status:** Approved
- **Decision:** Represent monetary amounts in the financial-domain layer as integer minor units (paise for INR). Convert user-entered rupee amounts through decimal-safe parsing and expose rupee-denominated values through explicit compatibility/presentation adapters. Validate that internal minor-unit values are finite safe integers before use.
- **Context and rationale:** Binary floating-point rupee arithmetic can produce fractional-paise artefacts and inconsistent comparisons. Integer minor units make addition, subtraction, equality, transfer balancing and derived posting amounts deterministic at the currency's supported precision.
- **Compatibility boundary:** This decision does not authorise an immediate rewrite or migration of existing persisted rupee-number records. Existing records must be read through explicit, tested adapters that preserve their values and meaning. New domain commands and calculations may use integer minor units internally only after their conversion rules and regression fixtures are implemented and reviewed.
- **Rounding boundary:** No new interest, tax, percentage, allocation or legacy rounding rule is selected by this decision. Each existing business rule must be discovered and preserved; conversions must not silently round away information. Any value that cannot be represented exactly under the agreed currency precision must be handled by an explicit, tested rule rather than implicit coercion.
- **Affected documents:** FM-01E financial-domain design, Transactions & Accounts scope, Feature Register, Product Roadmap, Frontend Modernisation Plan, PR history audit, legacy documentation consistency audit and frontend README.
- **Approval reference:** User approved the recommendation to use integer minor units internally with compatibility adapters on 24 December 2026 (“Proceed”).
- **Consequences / follow-up:** Document and test decimal-safe rupee↔paise adapters, legacy-value compatibility, safe-integer validation and round-trip invariants before implementation. Keep schema migration, persisted format changes and all unrelated financial behaviour decisions separately gated.
### DEC-050 — Date-effective insufficient-balance warning and confirmation
- **Date:** 24 December 2026 (revised on 24 December 2026)
- **Status:** Approved; revised rule supersedes the initial approval recorded earlier on this date.
- **Decision:** Ordinary outgoing account transactions must be checked against the account's date-effective balance. When a transaction would make that balance negative, show a clear insufficient-balance warning and require explicit user confirmation before saving. Do not silently accept an ordinary transaction that would create a negative balance.
- **Today and past dates:** Evaluate the balance immediately before the transaction on its effective date, using the same chronological projection rules as the account balance. If insufficient, warn and require confirmation. Genuine historical corrections/imports must remain recordable through an explicit confirmation path; do not discard or silently rewrite them.
- **Future dates:** Evaluate the projected balance on the transaction date, including all already-recorded income, expenses, investments and transfer legs effective on or before that date. A future expense is valid when the projected balance on that date is sufficient, even if today's balance is lower. Warn and require confirmation when the projected balance would become negative.
- **Validation boundary:** Preserve all other validation for positive/valid amounts, dates, account existence and eligibility, required fields, valid transfer destination and distinct source/destination, and all established legacy rules. A warning/confirmation is not a substitute for these validations.
- **Separate domain safeguards:** Personal Lending Pool over-lending/over-withdrawal prevention remains a strict domain invariant and must not be converted into a confirmation-only warning.
- **Projection requirements:** Balance evaluation must be date-aware and deterministic. Transfers must be evaluated as balanced source/destination legs; future income and outflows must be included once; editing or deleting a transaction must recalculate affected dates and linked projections. Today's actual balance must remain distinguishable from future projected balances.
- **Approval reference:** The user first approved preserving legacy save flexibility, then clarified and approved the revised rule on 24 December 2026: insufficient funds for a transaction on its effective date should trigger a warning; future expenses should consider income and other transactions already recorded for that future date; historical corrections remain possible with a warning.
- **Consequences / follow-up:** This revised rule supersedes the earlier same-day approval that allowed ordinary transactions to create negative balances without confirmation. Update the design, feature classifications, roadmap and tests accordingly. No application implementation, schema/data migration, production integration or deployment is authorised by this documentation decision.


### DEC-051 — Authorise the initial FM-01E D2 money/date utility slice
- **Date:** 24 December 2026
- **Status:** Approved implementation phase authorisation.
- **Decision:** After PR #162 merged and D1 source discovery was closed, proceed with the first D2 slice: pure TypeScript money primitives using integer paise internally, explicit decimal-safe adapters around existing rupee-number values, and date-only calendar primitives requiring explicit timezones for instant conversion.
- **Context and rationale:** D1 established the legacy source/compatibility baseline and the D2 dependency sequence. These shared primitives are a prerequisite for later deterministic domain calculations and should be validated independently before UI or ledger integration.
- **Scope boundary:** This authorises only utility code and tests. It does not authorise UI changes, account-posting projections (D3), transaction validation changes, schema/storage changes, real-data migration, backend/Worker/D1/OAuth/Drive integration, Cloudflare configuration changes, production deployment or merge without separate PR approval.
- **Affected documents:** FM-01E Financial Domain & Ledger Foundation, FM-01E D1 Schema/Import/Date Audit, FM-01E D2 Money and Date Utilities, Feature Register, Product Roadmap and Frontend Modernisation Plan.
- **Approval reference:** User instruction “Proceed” on 24 December 2026, after PR #162 was verified merged.
- **Consequences / follow-up:** Implement and test exact paise conversion, safe-integer arithmetic, Gregorian date-only validation, calendar-day arithmetic and explicit timezone conversion. Preserve existing persisted rupee-number records and all legacy family-specific rounding semantics. D2 must pass CI and PR review before merge; D3 remains a separate milestone.

### DEC-052 — Authorise typed FM-01E D2 record contracts

- **Date:** 24 December 2026
- **Status:** Approved for implementation; PR review and merge remain pending.
- **Decision:** Proceed with standalone typed domain views and explicit, non-mutating compatibility adapters for legacy Account, Transaction, Cash Adjustment and Reconciliation records. Preserve the complete raw source object and unknown fields; preserve optional-field presence, historical Cash treatment, recurring/Lending links and historical unlinked Cash records. Invalid dates/amounts must be surfaced as issues without coercion or destructive rewrite. Reconciliation remains a snapshot, not a posting.
- **Context:** The user instructed “Proceed” after the D2 money/date primitive slice. D1's schema/import/date audit identifies the field renames and metadata that must survive domain typing.
- **Affected documents:** FM-01E D2 Domain Record Contracts, FM-01E Financial Domain & Ledger Design, FM-01E Transactions & Accounts, Feature Register, Product Roadmap and PR History Audit.
- **Consequences:** This authorises only pure contracts/adapters and tests. It does not authorise store integration, UI changes, schema migration, postings, balance calculation, import/export, backend/Cloudflare work or production changes. D3 remains a separate milestone.


### DEC-053 — Authorise pure FM-01E D2 record validation

- **Date:** 24 December 2026
- **Status:** Approved for implementation; PR review and merge remain separate gates.
- **Decision:** Continue D2 with pure, non-mutating structural validators for the typed Account, Transaction, Cash Adjustment and Reconciliation records introduced in PR #164. Validators distinguish hard structural errors from review warnings, preserve unknown legacy transaction kinds for review, and never assign missing historical account links.
- **Context:** The user approved continuing D2 after PR #164 merged. Existing adapters establish the typed compatibility boundary; pure validators are the next safe step before any application integration.
- **Scope boundary:** This does not authorise account-balance projection, financial postings, DEC-050 command enforcement, workspace/store integration, UI changes, schema/persistence changes, import/export changes, Lending/Pool calculations, data migration, backend/Cloudflare work or production changes. The design classifies account-posting projections as D3 and they remain separately gated.
- **Affected documents:** FM-01E D2 Domain Validation, FM-01E Financial Domain & Ledger Design, FM-01E Transactions & Accounts, Feature Register, Product Roadmap and PR History Audit.
- **Approval reference:** User replied “Ok” to the next-D2-slice proposal on 24 December 2026; implementation is deliberately narrowed to the D2-safe validation portion so it does not cross the explicit D3 gate.
- **Consequences:** Validators must be pure, deterministic, non-mutating and covered by fixtures. Historical unlinked records and unsupported values remain recoverable and reviewable; no automatic repair or reclassification is permitted.


## D2 implementation status note — 24 December 2026

DEC-049 and DEC-053 implementation evidence is now recorded in [FM-01E D2 closeout](FM-01E_D2_CLOSEOUT.md). The decisions themselves remain append-only and unchanged: their approval is distinct from implementation evidence. DEC-050 remains approved product behaviour but is not yet enforced by a runtime transaction command. At the time of this note, D2 completion did not authorise D3. D3 was subsequently authorised only for the narrow first pure account-posting slice under DEC-054; UI/store integration, schema migration and production changes remain separately gated.


### DEC-054 — Authorise first D3 pure account-posting projection slice

- **Date:** 24 December 2026
- **Status:** Approved for implementation; PR review and merge remain separate gates.
- **Decision:** Begin D3 with a pure, deterministic account-posting projection from the existing typed Account, ordinary Transaction and Cash Adjustment records. Scope includes opening balances, Income, Expense, Investment, Transfer and Cash adjustments, date-effective filtering, historical Cash include/exclude treatment, signed posting provenance, balance breakdowns and review issues for malformed/undated records.
- **Context:** D2 was formally closed by merged PR #167. The user explicitly authorised proceeding to D3.
- **Scope boundary:** This does not authorise workspace/store/UI integration, persisted postings, Lending/Pool/Recurring adapters, DEC-050 runtime confirmation, schema/data migration, backend/Cloudflare work or production changes. Those require subsequent scoped reviews and approvals.
- **Acceptance:** Exact-head typecheck, lint, full unit tests and production build; D1-compatible fixture review; staging preview; documentation reconciliation; separate explicit merge approval.


### DEC-055 — Authorise pure DEC-050 date-effective balance assessment

- **Date:** 24 December 2026
- **Status:** Approved for implementation; PR review and merge remain separate gates.
- **Decision:** Continue FM-01E D3 with a pure, non-mutating assessment for ordinary outgoing Expense, Investment and Transfer candidates. Use the shared D3 account-posting projection at the candidate's effective date; include all previously recorded events effective on or before that date, exclude the prior record with the candidate ID during edits, and treat same-day records as a date bucket. Transfers must be assessed as two atomic, equal-and-opposite legs.
- **Outcome contract:** Return `ready`, `confirmation-required`, `review-required` or `invalid`; never save, mutate, auto-correct or infer missing account links. A negative source result requires a later explicit user confirmation before a command may save.
- **Context / approval:** The user instructed “Proceed” after the next D3 slice was described as a pure DEC-050 date-effective assessment on 24 December 2026.
- **Scope boundary:** This does not implement the transaction save path, confirmation UI, workspace/store integration, Lending/Pool/Recurring effects, schema/data migration, backend/Worker/D1/OAuth/Drive integration, Cloudflare configuration or production changes. DEC-050 is not runtime-enforced by this assessment alone.
- **Affected documents:** FM-01E D3 DEC-050 Assessment, FM-01E D3 Account Postings, FM-01E Transactions & Accounts, FM-01E Financial Domain & Ledger Design, Feature Register, Product Roadmap, Legacy Feature Parity Audit and PR History Audit.
- **Acceptance:** Exact-head typecheck, lint, full unit tests, production build, D1-compatible scenario review, exact-head staging preview and documentation reconciliation; explicit user merge approval remains required.


### DEC-056 — Authorise DEC-050 transaction command and confirmation UI integration

- **Date:** 24 December 2026
- **Status:** Approved for staging implementation; PR review and merge remain separate gates.
- **Decision:** Wire the merged pure date-effective balance assessment into the staging Transactions/Activity save flow for ordinary Expense, Investment and Transfer records. Show the date-effective available balance, candidate amount and projected resulting balance when the source would become negative. Require a separate explicit user confirmation before saving that negative result.
- **Date behaviour:** Include previously recorded events effective on or before the candidate date, including future-dated income/outflows; do not count future income that occurs after the candidate. Preserve the D1 same-day date-bucket rule.
- **Edit and compatibility behaviour:** Exclude the old candidate version during edit assessment; preserve historical Cash include/exclude treatment; malformed relevant source records must produce a review-required path rather than a guessed balance. Keep account-opening-date, account/payment-mode, transfer-link and linked-record safeguards.
- **Context / approval:** The user instructed “Proceed” after the proposed next slice was explicitly described as transaction-command and confirmation-UI integration on 24 December 2026.
- **Scope boundary:** Staging mock workspace only. This does not authorise production main, schema/data migration, persisted postings, Lending/Pool/Recurring integration, Worker, D1, OAuth, Drive backup, Cloudflare configuration or infrastructure changes. Existing current-balance summary selectors are not replaced by future projected balances.
- **Affected documents:** FM-01E D3 DEC-050 Assessment, D3 Account Postings, Transactions & Accounts, Financial Domain & Ledger Design, Feature Register, Product Roadmap, Legacy Feature Parity Audit and PR History Audit.
- **Acceptance:** Exact-head typecheck, lint, full unit tests, production build, today/future/edit/transfer/confirmation scenarios, exact-head staging preview and historical documentation reconciliation. Explicit merge approval remains required.


### DEC-057 — Authorise FM-01E D3 Lending and Lending Pool pure projection

- **Date:** 24 December 2026
- **Status:** Approved for staging implementation; PR review, staging acceptance and merge remain separate gates.
- **Decision:** Proceed with the proposal in PR #173 as a pure, non-mutating extension of the D3 account projection for Personal Lending and Lending Pool source effects. Add loss-preserving typed views/adapters for Lending loans and repayments, Pool funds, Pool adjustments, Pool opening balance and Pool reconciliation snapshots. Derive account principal/funding effects and Pool funds, Pool lending, repayment principal/interest and adjustments using the completed D1 source mapping.
- **Financial semantics:** Account/Cash-funded loan principal debits the selected account; Pool-funded principal debits Pool only. Account/Cash repayment principal credits the actual receiving account, while linked interest Income credits that account exactly once. Pool repayment credits Pool by principal plus interest and its linked Income has no account destination. Account-to-Pool funding is an atomic account debit/Pool credit; own-Cash funding affects Pool only. Pool adjustments affect Pool only; reconciliation remains a snapshot. Preserve historical Cash include/exclude behaviour and the strict Pool over-lending/withdrawal boundary.
- **Compatibility:** Preserve raw records, unknown fields, optional-field presence, IDs, linked IDs and malformed values. Do not infer missing destinations, coerce malformed amounts/dates or change legacy formulas, rounding or payment validation.
- **Context / approval:** The user instructed “Proceed” on 24 December 2026 after being asked whether the proposed PR #173 scope was approved for implementation.
- **Scope boundary:** Staging mock workspace and synthetic data only. No UI/store/save-command integration, persisted postings, Recurring, schema/data migration, real financial data, Worker, D1, OAuth, Google Drive backup, Cloudflare configuration or production `main`. The projection does not itself implement command-level Pool over-lending enforcement or atomic repayment persistence.
- **Affected documents:** FM-01E D3 Lending/Pool projection, D3 account postings, Financial Domain & Ledger Design, D1 mappings, Feature Register, Product Roadmap, Legacy Feature Parity Audit and PR History Audit.
- **Acceptance:** Exact-head typecheck, lint, full unit tests and production build; D1 differential fixtures and financial invariants; exact-head mock-only Pages staging deployment; user testing; complete historical documentation reconciliation. Explicit merge approval remains required.


### DEC-058 — Product-wide experience modernisation and competitive UX research — 24 December 2026

**Status:** Approved product direction and research/design planning.

**Decision:** The primary purpose of the My Money migration is substantial product modernisation and UI/UX enhancement, not merely framework replacement or recreation of the legacy interface. My Money should study leading personal-finance and fintech products, critically adapt useful patterns, and create a more coherent, polished and capable experience. Preserve established financial behaviour, workflows, data integrity, linked effects and feature parity while rethinking presentation, information architecture and interaction design. New capabilities may be proposed where valuable; financial-rule changes still require explicit approval.

**Rationale:** The migration is an opportunity to improve the product itself. Legacy behaviour is the functional baseline, but legacy visual design and navigation are not mandatory templates. The ambition is to create a distinctive, premium, mobile-first and explainable personal-finance experience.

**Affected scope:** FM-01 product-wide modernisation; Dashboard, Transactions/Activity, Accounts/Cash, Personal Lending/Pool, Budgets/Goals, Wealth/Investments, Loans/Commitments, Analytics/Reports and Settings/Data Health. Related documents: PRODUCT_ROADMAP.md, FRONTEND_MODERNIZATION_PLAN.md, MY_MONEY_EXPERIENCE_MODERNISATION.md, Feature Register and Enhancement Backlog.

**Approval reference:** User explicitly confirmed that migration's main purpose is modernisation and UI enhancement, with inspiration from leading market apps and an ambition to make My Money better than alternatives; user approved formalising the direction with “Ok” on 24 December 2026.

**Consequences:** Establish a shared design system and competitive UX research process. Dashboard remains the first major visual milestone after technical foundation/data-isolation requirements. Create design deliverables and acceptance criteria before major module UI implementation. Continue DEC-036 parity classification and staging-first governance. This decision does not authorise financial-rule changes, production deployment/cutover, schema migration, external service integration or Cloudflare infrastructure changes.

### DEC-058 clarification — product-wide delivery scope confirmed

- **Date:** 24 December 2026
- **Status:** User-confirmed product direction; execution remains governed by the existing FM-01 approval gates.
- **Clarification:** The modernisation ambition applies to **all My Money modules**, not only the Dashboard. Every product area must receive a coherent, modern, high-quality experience using the shared design system, with its own legacy-capability inventory, research/design review, implementation, parity validation and documentation. The Dashboard is the first major visual milestone, not the whole programme.
- **Canonical sequence:** Preserve FM-01E Transactions & Accounts; FM-01F Budgets, Goals & Recurring; FM-01G Personal Lending; FM-01H Investments & Wealth; FM-01I Analytics & Reports; FM-01J Settings & Platform; FM-01K Integration & Release. Cross-cutting navigation and design-system foundations do not replace or reorder these workstreams.
- **Parity and safety:** DEC-036 remains mandatory. Preserve existing workflows, financial rules, linked effects, data integrity and feature parity. Classify Preserve / Improve / New / Change (explicit approval required) / Deferred (reason and revisit point). No financial-rule changes, real-data migration, production integration, Worker/D1/OAuth/Drive changes, Cloudflare infrastructure changes, production deployment or cutover are authorised by this clarification.
- **Programme record:** `docs/PRODUCT_WIDE_MODERNISATION_PROGRAM.md` is the execution scope and quality reference. The Product Roadmap and Feature Register link to it. The current staging baseline at this planning checkpoint is `e9588a989e008080606f2a739179850e6162d1d8`; PR #181 is open and unmerged.
- **Approval context:** User explicitly clarified “not only dashboard but all modules needs” and instructed “Continue” on 24 December 2026.


### DEC-059 — Authorise staged Dashboard runtime integration — 24 December 2026

- Status: Approved for staging implementation; PR review, staging acceptance and merge remain separate gates.
- Decision: Complete the Dashboard beyond its visual prototype by integrating it read-only with the existing My Money Next browser-local synthetic workspace and already-approved pure domain projections. Derive every displayed account balance, income/expense/investment flow, available Lending/Pool effect and recent activity from canonical source records/selectors; do not duplicate financial calculations or create a second source of truth. Use actual staging workspace state rather than hard-coded illustrative figures for every metric whose source exists.
- Missing-source behaviour: Do not fabricate goals, budgets, recurring commitments, investment valuations, asset values, liabilities, forecasts or alerts when their canonical module/data source is not yet implemented. Show clear unavailable/not-yet-connected/empty states and preserve the future module dependency. Do not present partial assets as verified net worth.
- Interaction: Dashboard navigation and Quick Add must hand off to existing implemented Activity/Accounts workflows; do not create a parallel transaction command or save path. Keep the showcase route explicit until the user accepts the integrated staging experience.
- Context / approval: User instruction on 24 December 2026: “Complete and verify the Dashboard integration. Finish the remaining Dashboard functionality and regression checks. Move to Transactions & Accounts (FM-01E) — our next module-wide modernisation milestone.”
- Scope boundary: Synthetic/browser-local staging data only. No production main, real personal financial data, data migration, backend/API, Worker, D1, OAuth, Google Drive, Cloudflare infrastructure, global/persisted theme preference, new financial rules, schema migration, or production release/cutover. Existing DEC-050 safeguards and all DEC-036 parity principles remain unchanged.
- Acceptance: Exact-head typecheck, lint, full tests and build; deterministic projection/period/balance/empty-state tests; no double counting; keyboard/accessibility/theme/responsive checks; exact-head Pages preview; normal-route regression; iPhone Safari/Home Screen review; full documentation reconciliation; explicit user staging acceptance and separate merge approval.


## FM-01E-02 implementation boundary — 24 December 2026

PR #194 implements a read-only integration of already-approved D2/D3 domain projections into the synthetic workspace. This is not a new financial-rule decision. Canonical source records remain the only persisted records; derived postings are recomputed and are not stored. Reconciliation snapshots and audit events are not posting inputs. No interest formula, month-boundary, Cash treatment, Lending/Pool safeguard, transaction classification or date-effective rule is changed or newly approved by this implementation.

**Unresolved decision/spec conflict:** unknown historical transaction kinds are described in PR #192 as non-posting, while the existing D3 account projection treats unknown non-Income/non-Transfer kinds as legacy outflows. Resolve using the exact legacy implementation and an explicit documented decision before accepting the integration. Until resolved, no new behaviour should be inferred from this conflict.


**Exact-head verification update — 24 December 2026:** PR #194 head `936b56c6ab16a065ac9554638d3c13e314d2f69d` passed GitHub Actions run `51582864514`: TypeScript, ESLint, unit tests and production build all succeeded. Cloudflare Pages project `mymoney-next-staging` deployed the same exact head successfully at `https://b3024a35.mymoney-next-staging.pages.dev` (deployment `b3024a35-fc52-41d4-ba99-91e06bbd403c`). The separate legacy `mymoney-staging` preview is not the review target. Worker build checks are unrelated to this frontend-only change and no Worker deployment is part of the PR. Manual iPhone review and user acceptance remain pending; PR #194 remains draft/open/unmerged.


**Final source-head verification update — 24 December 2026:** The latest source/test head is `ab94987b872589672bca7e08729bcd040a602473`. GitHub Actions run `51583496268` passed TypeScript, ESLint, unit tests and production build. Cloudflare Pages project `mymoney-next-staging` deployed that exact head successfully as deployment `7367c59e-9a11-4f2a-b4d1-9ae82e5743f1`, preview `https://7367c59e.mymoney-next-staging.pages.dev`; the deployment's build and deploy stages both report success. A read-only page fetch confirmed the app shell loads. Manual iPhone review and user acceptance remain pending; PR #194 remains draft/open/unmerged.


## DEC-062 — Preserve legacy treatment of unknown historical transaction kinds — 24 December 2026

**Status: Engineering compatibility clarification; no new financial rule.** The exact legacy `main:index.html` `accountBalance` and `accountBalanceBreakdown` functions treat every transaction kind other than `Income` and `Transfer` as an outflow. Preserve that behaviour in the new projection. Unknown kinds remain losslessly stored and visible, are never rewritten or reclassified, and produce an `unknown-transaction-kind` review issue; unsupported kinds remain unavailable for new transaction creation. This corrects the overbroad non-posting statement in PR #192. Regression tests must verify both the legacy outflow and review issue. No formula, source record, schema or production data change is authorised by this clarification.


### DEC-063 — Isolated synthetic FM-01E test workspace — 24 December 2026

- **Status:** Approved implementation support on staging; no financial-rule change.
- **Decision:** Provide an explicit `?testData=1` synthetic workspace on allowlisted local/staging hosts, stored under a dedicated localStorage namespace distinct from ordinary staging data. Load/reset actions require confirmation. The fixture must remain synthetic and deterministic; it is not a migration, backup, or evidence that parity gaps are closed.
- **Integration:** PR #193's fixture, storage isolation, load/reset controls and tests were consolidated into PR #194's account-balance branch using merge commit `0eb7a6ec2a28d57429ce5121aabf1bb82c724fbf`. PR #194's stronger Activity/Accounts subscription implementation is retained instead of the overlapping earlier PR #193 implementation.
- **Acceptance:** Exact-head CI, staging deployment, iPhone review and confirmation that normal staging storage remains isolated. Production `main`, real data and financial calculations are outside scope.


### DEC-060 — Shared shell, global appearance and complete module customisation — 24 December 2026

- **Status:** User-directed staging implementation; merge and production release remain separate approval gates.
- **Decision:** Treat form consistency, route/history navigation, light/dark appearance and Dashboard module customisation as shared product architecture, not one-off Lending patches. Use the common design-system Dialog/Button/field patterns; maintain section routes in browser history and visibly mark More active while a More module is open; own appearance in the App shell and apply it to all modules; expose every More module in Dashboard Customise and provide configurable Dashboard shortcuts.
- **Preference isolation:** Theme and Dashboard layout preferences may be stored in namespaced local UI keys. They must remain separate from canonical finance records, financial calculations, exports and backup payloads unless separately approved.
- **Preservation:** Existing form fields, validation, loan/repayment/interest formulas, Pool strict safeguards, account balance projections and canonical record semantics remain unchanged. Hiding a Dashboard shortcut never removes or disables its module in More navigation.
- **Context / approval:** User reported on 24 December 2026 that Lending forms were not standard, pages opened from More were not reflected in navigation, dark mode did not cover non-Dashboard pages, and Dashboard Customise omitted modules; this instruction authorises correcting those reported gaps on staging.
- **Scope boundary:** No financial-rule changes, data migration, production main branch, Worker, D1, OAuth, Google Drive, Cloudflare configuration or production deployment.
- **Acceptance:** Exact-head typecheck, lint, all unit/component tests and build; route/back-forward tests; all-route light/dark and dialog visual checks; module customisation persistence/reset; responsive and accessibility review; exact-head isolated Pages deployment; user staging acceptance; explicit separate merge approval.


**DEC-060 implementation verification checkpoint — 24 December 2026:** PR #196 code head 3042f79f020cd6a839eaada2822b7a2ebf1f8de5 passed the isolated Pages TypeScript + Vite production build and deployment 4670814d-515e-4cfc-a37e-457335a3ce11. Browser smoke test confirmed the requested module shortcut/customisation behaviour, More route state, theme state toggle and standard Lending dialogs. Screenshot-based dark palette review, browser Back/Forward, Vitest/ESLint execution and user iPhone/accessibility acceptance remain pending. No merge or production action is authorised.


### DEC-061 — Contextual More navigation and Dashboard-only customisation
- **Date:** 24 December 2026
- **Status:** Approved
- **Decision:** Keep Home, Activity, Accounts and More as permanent navigation items. After a More module has been opened, retain one contextual fifth navigation item immediately before More, even when the user visits More or another permanent tab. Opening another More module replaces that contextual item rather than adding another. More remains the final permanent tab, and each module page also has a visible Back to More action. Dashboard Customise manages Dashboard widgets only, not the app's More modules. Each Dashboard widget, including Past six months and Spending categories, is independently configurable.
- **Context and rationale:** The initial PR #196 implementation incorrectly kept More as the active slot and treated module shortcuts as Dashboard customisation options. The user's review clarified the intended navigation and customisation model.
- **Affected documents:** `APP_SHELL_THEME_CUSTOMISATION_UX.md`, `PRODUCT_ROADMAP.md`, `FEATURE_REGISTER.md`, `ENHANCEMENT_BACKLOG.md`, `FM-01_PR_HISTORY_AUDIT.md`.
- **Approval reference:** User's explicit correction in chat on 24 December 2026.
- **Consequences:** Implement on the existing staging-only PR #196 branch. iOS form-control zoom prevention must retain user pinch-zoom accessibility. Dark-mode text contrast and responsive navigation require renewed manual review. No financial behaviour or production data is changed.


### Latest navigation and dark-mode review correction — 24 December 2026

- The four permanent destinations are ordered Home, Activity, Accounts, More, with **More always the final tab**.
- One contextual tab is retained immediately before More once a More module has been opened. Visiting More or another permanent tab does not remove it. Selecting it returns to that module.
- Opening a different module from More replaces the retained contextual tab; no additional tabs accumulate. The contextual tab uses that module's own assigned icon and label in both desktop and mobile navigation.
- Dark-mode Activity summary figures (Income, Expense and related values) must use the primary readable text token at full opacity; supporting labels use the readable muted-text token. The explicit summary-card contrast override is part of PR #196.
- These corrections supersede earlier PR #196 wording that described replacing the fourth navigation slot or rendering the contextual tab only while its module was active. They remain staging-only until exact-head build, automated tests, browser checks and user review are complete. No production or financial behaviour changes are included.


### Exact-head verification update — 24 December 2026

- PR #196 code head `ef4cad9fe11129f9f53b7b3adcfb9845808991e2` completed the Cloudflare Pages `npm run build` successfully (TypeScript project build + Vite production build) and deployed successfully to the isolated `mymoney-next-staging` preview: `https://90cb0ee3.mymoney-next-staging.pages.dev`, deployment `90cb0ee3-a721-448f-b5e9-57d916327cca`.
- Read-only browser regression on the earlier source-equivalent navigation build verified Home / Activity / Accounts / contextual module / More ordering, More-last placement, contextual tab persistence when visiting More, replacement by a second module, correct module-specific icon/label and no visible runtime errors. The automation rendered desktop only; iPhone bottom-tab behaviour remains for user review.
- The first dark-mode browser assessment reported Activity as light despite the theme switch state changing. The latest code now explicitly applies the design-system dark tokens at the shared App shell and gives Activity summary figures explicit high-contrast text. The latest visual contrast still requires confirmation on the preview and on the user's iPhone.
- Vitest and ESLint have not been executed; do not treat the successful production build as a substitute. PR #196 remains draft/open/unmerged. No production or financial data changes occurred.


### PR #196 merge record — 24 December 2026

PR #196 (shared shell, More-last contextual navigation, global appearance and Dashboard-only widget customisation) was approved by the user after staging review and merged into `feat/fm01g-lending-ux-modernisation` on 24 December 2026. Merge commit: `e868eb626921e57ebb2545d9499d9cc6444b37c4`. This is the intended stacked-PR integration into PR #195's feature branch; it is **not** a merge to `staging-next` or production `main`. PR #195 remains the next parent integration step, itself stacked on PR #194. The successful exact-head Pages build and preview review are recorded above; Vitest/ESLint and real-device mobile/theme acceptance were not claimed as automated checks. No financial data or financial rules changed.


### DEC-064 — Consolidated FM-01E / Lending staging review path — 24 December 2026

- **Status:** Approved PR housekeeping and staging review arrangement; no financial-rule decision.
- **Decision:** Keep PR #192 as the foundation change targeting `staging-next`. Consolidate PR #193's synthetic test workspace and PR #194's unified account-balance work into the existing PR #195 branch rather than opening another integration PR. PR #195 now targets the PR #192 feature branch, so the delivery path is #192 → #195.
- **PR housekeeping:** PR #193 is closed as superseded; its useful fixture work is preserved. PR #194 is closed as superseded after its exact-head checks passed; its implementation and documentation are preserved in PR #195. PR #196 remains integrated into PR #195's branch only.
- **Boundary:** This is not a merge to `staging-next` or production `main`. The consolidated PR #195 exact-head CI, isolated `mymoney-next-staging` preview and user iPhone review are still required before integration.


**Consolidated PR #195 exact source/test-head verification — 24 December 2026:** Code/test head `bf577bd5bff4aa18942e347c42b771abaeb34dd7` passed GitHub Actions “Frontend Next verification” run `51600517102`: TypeScript, ESLint, all unit tests and production build succeeded. The preceding run `51600124590` identified five test-only failures; assertions/setup were corrected and the complete suite then passed. The successful CI result does not replace the isolated `mymoney-next-staging` deployment, visual review or user iPhone acceptance, which remain pending. No staging or production merge is implied.


**PR #195 staging preview evidence — 24 December 2026:** Cloudflare Pages project `mymoney-next-staging` deployed current PR head `b158cbba46a8aefae91bc3f03c4f84aa5e4935b6` successfully as preview deployment `aeb214c0-4376-4325-a838-7bc6d700382c` at `https://aeb214c0.mymoney-next-staging.pages.dev`. The project's production deployments are disabled. Read-only fetch confirmed the Dashboard shell and the explicit `?testData=1&section=more` test-workspace entry. No fixture was loaded and no data changed. User iPhone review remains pending; no merge to `staging-next` or `main` has occurred.


## FM-01E-08 — broader legacy account-balance oracle matrix (25 December 2026)

Draft PR #203 adds test-only differential checks between `deriveWorkspaceAccountBalances` and the D1 legacy `accountBalanceBreakdown` oracle across mixed transaction types, ordinary transfer legs, Lending principal/repayments, Pool funding, Cash opening dates, historical include/exclude, Cash adjustments, future events and undated references. The oracle now counts linked invalid-date transactions before the Cash exclusion filter, matching the exact legacy breakdown.

DEC-054's atomic historical Cash-opening transfer treatment and PR #198's explicit Cash Wallet-funded Pool movement are documented approved contracts/extensions, not claims of legacy parity. Preserve them; no financial rule is silently changed. PR #203 is test-only; exact-head CI, Pages deployment and user acceptance remain pending. FM-01E stays **In Progress** and FM-01F remains blocked pending the remaining FM-01E gates or explicit deferral/acceptance.


## PR #203 verification — 25 December 2026

Test-only differential legacy account-balance matrix final head `08b10fcefff2eb8f86c5a4289a96af2edd33bad4` passed Actions run `51767907587` (typecheck, ESLint, unit tests, production build) and exact-head isolated Pages deployment `https://13756230.mymoney-staging.pages.dev` succeeded. The earlier test failures were corrected in the final head; no application code or financial behaviour changed. User device acceptance remains pending and PR #203 remains draft/open/unmerged. Keep FM-01E In Progress; no FM-01F or production changes are authorised.


### DEC-065 — Goals v2 activity ledger and calculation model
- **Date:** 26 December 2026
- **Status:** Approved
- **Decision:** Upgrade the accepted Goals module with a dated activity ledger supporting manual contributions, withdrawals and balance adjustments, plus optional links to existing Activity transactions. Goal activity is tracking-only: it never creates a transaction, transfer or account/Cash balance movement. A linked transaction is referenced once, classified explicitly as contribution or withdrawal, and never posted again. A linked source transaction's amount/date stay synchronized; deletion is blocked until the goal activity is unlinked or removed. Unlinking preserves the last activity as manual. One source transaction may be linked to one goal activity in this release; partial allocation across goals is deferred.
- **Calculation contract:** Current saved balance is opening balance plus contributions and increase adjustments, less withdrawals and decrease adjustments. The monthly plan is an anchored monthly schedule with month-end clamping. Expected saved advances only on scheduled due dates; in-between contributions change actual progress immediately but do not reset the plan baseline. Ahead/behind is actual saved minus expected saved on the same as-of date. Required contributions count only scheduled due dates remaining before the target date. Completion forecasts use future due dates, not a simple month-count approximation. All money calculations use integer paise.
- **Compatibility:** Existing saved values become clearly labelled opening balances when ledger tracking starts; no historical contribution dates are fabricated. Add an optional `goalEntries` collection to schema-v1 with in-memory normalization for older snapshots. Preserve the legacy goal record and monthly-plan baseline semantics. No account balance, DEC-050, DEC-054, Cash Wallet, Lending, Worker, D1, OAuth, Drive or production changes.
- **Sequence:** Goals v2 is the sole active module. After user staging acceptance, Budgets v2 becomes the next enhancement milestone. Payments & Recurring and Calendar remain parked until separately reprioritised.
- **Affected documents:** `GOALS_V2_ACTIVITY_LEDGER_DESIGN.md`, `FM-01F_BUDGETS_GOALS_RECURRING_DESIGN.md`, `FEATURE_REGISTER.md`, `ENHANCEMENT_BACKLOG.md`, `PRODUCT_ROADMAP.md`, PR #238.
- **Approval reference:** User explicitly selected combined manual and transaction-linked goal activity (option C), approved date-accurate plan/progress calculations, and authorised Goals v2 before Budgets v2 on 26 December 2026.


### DEC-065 implementation clarification — legacy opening balance and transaction backfill
- **Date:** 26 December 2026
- **Clarification:** For a legacy goal that has no ledger yet, its current saved amount becomes the opening balance as of the day tracking starts. New manual entries and transaction links must be dated on/after that ledger-start date. Older Activity transactions are not offered for linking because they may already be included in the carried-forward saved total; this prevents double counting. No historical contribution dates are invented. After ledger start, past-dated entries are allowed only on/after the ledger-start date.
- **Rationale:** A legacy aggregate saved amount has no reliable contribution-by-contribution provenance. Treating it as an opening balance is the only safe way to add an auditable ledger without fabricating or double-counting prior activity.


### DEC-066 — Goals v2 staging acceptance and Budget v2 activation
- **Date:** 26 December 2026
- **Decision:** User explicitly replied **“Passed”** to the Goals v2 iPhone staging acceptance checklist. Mark Goals v2 accepted and closed for this migration milestone. Activate Budgets v2 as the sole next module/enhancement milestone.
- **Scope boundary:** The original Budget module remains accepted. Budgets v2 is a separate enhancement milestone; do not reopen or regress accepted baseline behaviour. Payments & Recurring and Calendar remain parked until Budgets v2 is completed and accepted.
- **Verification:** Exact-head PR #238 commit `75ed89501a516e3257e0f29c3223bafc2c2a7e7a`; GitHub Actions run #51921517233 passed TypeScript, ESLint, 323 tests across 33 files and production build. Exact-head isolated Cloudflare Pages deployment #`7c9d6239-d204-4f81-af93-4321f5715845` build and deploy stages succeeded.
- **Release boundary:** Acceptance is not merge approval. PR #238 remains draft/open/unmerged; production main, production Pages, Worker, D1, OAuth, Drive, configuration and real financial data remain untouched.


### DEC-067 — Budgets v2 scope and forecast safeguards
- **Date:** 26 December 2026
- **Decision:** User approved a five-part Budgets v2 enhancement after the legacy/current experience audit: smarter monthly overview and daily pace; labelled current-month-end estimate; previous-month recorded-expense comparison; consolidated attention and category comparisons/drill-down; and review-before-copy for previous-month limits.
- **Baseline preservation:** The original Budget module remains accepted. Preserve Expense-only actuals, split allocations summed by category and parent counted once overall, 80% to below 100% Near limit, exactly 100% Limit reached, above 100% Over limit, existing edit/delete behaviour and copy-only-missing/non-overwrite semantics.
- **Forecast guardrail:** Estimate uses recorded Expense actual divided by elapsed calendar days, multiplied by the month's calendar days. It is displayed only for the current month and explicitly labelled an estimate. Past months show final recorded actuals; future months show no estimate. It is not a future transaction, cashflow or account-balance projection.
- **Release boundary:** No auto-rollover, automatic limit changes, transaction creation, account/Cash balance effects, changes to financial rules, or work on Goals, Payments & Recurring or Calendar during this Budgets phase. PR #238 remains draft/open/unmerged; exact-head CI, isolated staging and user acceptance are required. Production remains untouched.


### DEC-068 — Budgets v2 staging device acceptance
- **Date:** 26 December 2026
- **Decision:** User completed the short iPhone staging checklist for Budgets v2 and explicitly replied **Passed**.
- **Acceptance boundary:** This records user-facing staging/device acceptance only. It is not merge approval. PR #238 remains open/draft/unmerged, targeting `staging-next`. Exact-head automated unit-test and lint verification remains outstanding; do not mark the milestone fully complete until that verification is recorded.
- **Production:** No production `main`, Pages, Worker, D1, OAuth, Drive, configuration or real financial data changes.


### DEC-069 — Consolidate FM-01J data safety work in one PR
- **Date:** 27 December 2026
- **Status:** Approved for implementation; staging review pending
- **Decision:** Deliver the complete frontend-safe FM-01J Data Health, Audit and local data portability scope together in one consolidated PR against `staging-next`, rather than splitting it into several PRs.
- **Scope:** Cross-module read-only integrity checks; reversible and audited review decisions; audit coverage for Data Health/duplicate decisions and workspace restore; versioned local JSON export and validated restore with preview and explicit replacement.
- **Safety boundary:** Synthetic/mock browser-local data only. No automatic record repair, no destructive deduplication, no legacy-format migration, no Google Drive/OAuth/automatic cloud backup, no Worker/D1/API integration, no production credentials, production data, production Pages or `main` changes.
- **Rationale:** One complete user review and staging acceptance unit, with data safety and existing financial semantics preserved.
- **Affected documents:** `PRODUCT_ROADMAP.md`, `FEATURE_REGISTER.md`, `FM-01_PR_HISTORY_AUDIT.md`, `CURRENT_STAGING_OPERATIONS.md`, `FRONTEND_MODERNIZATION_PLAN.md`, and `FM-01J_PLATFORM_DATA_SAFETY_AUDIT.md`.
- **Approval reference:** User instruction on 27 December 2026: “Implement in bulk at same pr in one go.”
- **Consequences:** PR #260 is the sole implementation PR. It must pass exact-head CI, isolated Pages preview and iPhone review before merge. Google Drive and legacy-format migration remain deferred until separately mapped and isolated.


## FM-01J validation update — 27 December 2026

- Frontend Next verification passed on application commit `a6ef3718420300044ed27bcb0e92ab83d63d38ca`, workflow run #1165: TypeScript, ESLint, **43 test files / 413 tests**, and production build all passed.
- Dedicated Cloudflare Pages project `mymoney-next-staging` preview deployment `2584a76c-4ec3-4f6e-91ab-9585f482fef6` succeeded for the same application commit: https://2584a76c.mymoney-next-staging.pages.dev
- iPhone Safari / Home Screen acceptance remains pending. PR #260 is open and unmerged; explicit merge approval is still required.
- A separate legacy Worker Builds check ran `npx wrangler preview` and failed because the existing Wrangler configuration has no `previews` block for its D1 binding. No Worker code/configuration was changed and no Worker deployment occurred. Do not add D1 preview configuration as part of this frontend-only PR; retain this as a separate infrastructure task.
- No production `main`, Pages, Worker, D1, API, OAuth, Google Drive or real financial data was changed.


### DEC-070 — Single-owner iPhone-first passkey authentication for My Money Next
- **Date:** 27 December 2026
- **Decision:** My Money will use a single-owner authentication model, designed primarily for the owner's iPhone, with WebAuthn passkeys and Face ID / Touch ID user verification where supported. No password login or multi-user sharing is planned.
- **Security requirements:** Server-side cryptographic WebAuthn verification; one-time owner bootstrap (no public registration); exact per-environment origins and RP IDs; hashed opaque sessions in Secure/HttpOnly/SameSite cookies; CSRF and strict Origin checks; revocation, expiry, rate limits and auditable recovery.
- **Environment boundary:** Staging and production use separate RP IDs/origins, credentials, owner identities and databases. Temporary preview URLs are not authentication origins. No wildcard origin or public credential registration.
- **Recovery:** iCloud Keychain sync is useful but not assumed infallible. A one-time offline recovery kit and restricted audited re-enrolment flow must be implemented and tested before launch.
- **Release boundary:** Worker remains fail-closed. No auth routes, production credentials, production D1 migration, Worker deployment, real-data import or production cutover until the complete cryptographic and route-security acceptance suite passes and the user separately approves the relevant deployment.
- **Affected document:** docs/FM-01K_PASSKEY_AUTH_DESIGN.md.
- **Approval reference:** User selected “Passkey” and confirmed “Both” (sole user and iPhone-only access) on 27 December 2026.

### DEC-071 — Authorise isolated My Money Next staging backend integration and sync foundation

- **Date:** 27 December 2026
- **Status:** Approved — staging scope only
- **Decision:** Proceed with authenticated backend integration for My Money Next using the dedicated staging Pages project, dedicated staging Worker, dedicated staging D1, stable staging origin and the single-owner iPhone-first passkey model already approved by DEC-070. The approved staging scope includes protected workspace reads, atomic revision/idempotency-guarded record and settings writes, server audit events, encrypted offline mutation queuing, conflict-safe reconciliation and synthetic end-to-end testing.
- **Context and rationale:** The earlier mock-only restriction was appropriate before staging isolation and owner authentication existed. The dedicated Next resources and stable origin have since been provisioned separately; the staging Worker was deployed, D1 migrations 0001–0006 applied, and the one-time owner bootstrap/passkey enrolment verified. Staging previews remain public because Cloudflare Access was deliberately not enabled.
- **Hard boundaries:** Use only the dedicated Next staging Worker and D1 configuration. Keep previews synthetic-only. Never use the shared/legacy Wrangler configuration for Next. No production main, production Pages/Worker/D1, OAuth/Google Drive backup, legacy service worker, production data or production URL changes. This decision does not authorise real financial-data import, production integration, production deployment or cutover.
- **Migration/recovery requirements:** Preserve the existing local snapshot before remote hydration; do not silently upload it. Keep legacy mapping, pre-import export, atomic import, reconciliation, recovery and rollback as separate gates. The remote empty workspace is authoritative after authenticated bootstrap; local data is archived on-device.
- **Affected documents:** AGENTS.md, docs/CURRENT_STAGING_OPERATIONS.md, docs/FRONTEND_MODERNIZATION_PLAN.md, docs/PRODUCT_ROADMAP.md, docs/FEATURE_REGISTER.md, docs/FM-01K_WORKSPACE_SYNC_IMPLEMENTATION.md.
- **Approval reference:** User approved staging-only infrastructure configuration on 27 December 2026 and then instructed “Proceed” / “Proceed Do it in one go” for the staging passkey, backend and workspace sync implementation.
- **Consequences / follow-up:** PR #278 and #279 are merged to staging-next; PRs #280–#283 remain open/draft/unmerged and must merge in dependency order #280 → #281 → #282 → #283, with separate explicit approval for each. Migration 0007, live browser verification, iPhone sync acceptance, legacy import rehearsal and rollback remain open. Production cutover requires a new explicit decision.

### DEC-072 — Merge the completed FM-01K workspace sync source chain

- **Date:** 27 December 2026
- **Status:** Executed — staging source merges complete
- **Decision:** User explicitly instructed: “Merge all reconcile and resolve conflicts.” Merge PRs #280, #281, #282 and #283 to `staging-next` in their dependency order.
- **Merge method:** Use merge commits rather than squash so the stacked branch ancestry is retained and shared changes are not replayed as duplicate patches. Refresh GitHub mergeability after each merge and stop if a real conflict or failing exact-head check appears.
- **Result:** All four PRs merged successfully: #280 `0d0f7165b537afb72d59f7d7af95b12db86d7c38`; #281 `a304cab27cbc1237f01a4b83a10fdb131a0a63fc`; #282 `ea68ff4a9faa97101a9d81da1ce9559cae40730f`; #283 `37c7e2f13363ad64d12ce24bf0be1df9f724dff5`. All exact-head frontend/Worker checks passed before merge. No unresolved review threads were present.
- **Scope boundary:** This authorises source merges to `staging-next) only. It does not authorise applying D1 migration 0007, deploying a new Worker, importing local/legacy financial data, production changes or cutover.
- **Post-merge observation:** A read-only query of the dedicated staging D1 confirmed migration history still ends at 0006. The remaining staging steps are migration 0007, live stable-origin API verification, iPhone sync acceptance, PWA/offline shell, legacy mapping/import/reconciliation and rollback rehearsal.
- **Affected documents:** `AGENTS.md`, `docs/CURRENT_STAGING_OPERATIONS.md`, `docs/FRONTEND_MODERNIZATION_PLAN.md`, `docs/PRODUCT_ROADMAP.md`, `docs/FEATURE_REGISTER.md`, `docs/FM-01K_WORKSPACE_SYNC_IMPLEMENTATION.md`, `docs/FM-01_PR_HISTORY_AUDIT.md`.
- **Approval reference:** User instruction on 27 December 2026: “Merge all reconcile and resolve conflicts.”


### DEC-074 — Replace corrupted iOS Home Screen icon asset

- **Date:** 28 December 2026
- **Status:** Approved — corrective icon-only fix
- **Decision:** Replace the visibly corrupted Apple touch icon with a clean rendering of the dashboard brand symbol: white italic lowercase `m` on solid `#176e56` green.
- **Scope:** Replace only `frontend-next/public/apple-touch-icon.png`; preserve existing HTML icon metadata.
- **Validation:** Inspect the 180×180 PNG and run frontend verification before production promotion.


### DEC-076 — Provision the single owner workspace on first authenticated visit

- **Date:** 28 December 2026
- **Status:** Staging implementation
- **Decision:** A verified passkey session matching the provisioned `auth_owner.owner_id` may idempotently create the owner's initial My Money workspace. Enforce one owner membership per principal with a partial unique index; create workspace and membership in one D1 batch and clean up an orphaned candidate if a concurrent first visit wins.
- **Security:** No owner ID, workspace ID or role is accepted from request data. Existing multiple-workspace state fails closed. This change does not import financial records or alter the production database.
- **Validation:** Worker unit tests cover owner verification, idempotent existing workspace reads, single-batch initialization and ambiguous workspace rejection.


### DEC-077 — Keep staging D1 migration execution separate from deploy credentials

- **Date:** 28 December 2026
- **Status:** Applied for staging
- **Decision:** Migration 0008 was applied to the dedicated staging D1 through the connected Cloudflare account and verified in both `sqlite_master` and `d1_migrations`. The GitHub deployment token is scoped for Worker deployment but lacks D1 Write, so the staging Worker workflow must not attempt schema writes with that token. Keep schema migration execution as a separately authorized Cloudflare operation until the deployment token's permissions are intentionally expanded.
- **Verification:** The unique owner-membership index exists, migration 0008 is recorded, and the existing staging workspace plus its two synthetic records remain intact.
- **Scope:** No production database or personal financial data was changed.

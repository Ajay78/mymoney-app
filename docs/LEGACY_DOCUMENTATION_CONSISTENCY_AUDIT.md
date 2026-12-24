# Legacy documentation consistency audit

**Audit date:** 23 December 2026  
**Repository:** `Ajay78/mymoney-app`  
**Base branch:** `staging-next`  
**Scope:** Cross-document consistency review after PR #152; no application or infrastructure changes.

## 1. Purpose

This audit checks whether current project documentation agrees about delivered scope, PR state, acceptance evidence, infrastructure boundaries and remaining work. It is a documentation audit, not a claim that every legacy feature has achieved parity or that all infrastructure has been re-verified live.

The audit uses the current repository documents and the PR history ledger. For current deployment actions, the exact live branch, PR head and Pages deployment must still be verified at the time of use.

## 2. Documents reviewed

The following documents were read and compared:

| Document | Review focus | Outcome |
|---|---|---|
| `README.md` | Contributor entry point, programme direction, staging and safety links | Current high-level description; no product-status correction required |
| `AGENTS.md` | Mandatory read order, preservation/parity rules, PR and documentation workflow | PR-history audit requirement retained; no infrastructure or product scope changed |
| `.github/PULL_REQUEST_TEMPLATE.md` | Required feature/decision traceability, parity classification and validation evidence | Consistent with the required workflow |
| `docs/PRODUCT_ROADMAP.md` | Current programme priority, feature status, phase history and next steps | Updated to distinguish latest feature-code merge #151 from documentation PR #152 |
| `docs/FEATURE_REGISTER.md` | Authoritative feature status and delivery evidence | Updated with PR #152 documentation checkpoint; FM-01/FM-01E remain In progress |
| `docs/DECISION_LOG.md` | Approved decisions, superseded proposals and execution outcomes | Earlier decisions retained; DEC-027 correctly records #134 as a closed-unmerged proposal |
| `docs/ENHANCEMENT_BACKLOG.md` | Optional enhancements and implementation states | Reviewed; no optional backlog status changed by this audit |
| `docs/FRONTEND_MODERNIZATION_PLAN.md` | Current workflow, programme state and historical planning snapshots | Corrected stale programme-start baseline and next-step wording; historical snapshots explicitly labelled |
| `docs/FM-01_PR_HISTORY_AUDIT.md` | PR #132–#151 merge/unmerged ledger and scope | Updated to record documentation follow-up PR #152 separately |
| `docs/CURRENT_STAGING_OPERATIONS.md` | Current Pages Preview workflow, infrastructure identities and PR snapshot | Corrected stale states for #131, #134 and #138; Worker Preview remains unresolved |
| `docs/CLOUDFLARE_INFRASTRUCTURE_AUDIT.md` | Historical read-only infrastructure findings and risks | Retained as an audit snapshot; current operations guide remains the operational entry point |
| `docs/FM-02_STAGING_ISOLATION_DESIGN.md` | Approved target architecture and implementation approval boundary | Retained; one cross-document status ambiguity is listed in Section 5 |
| `docs/FM-03_FRONTEND_FOUNDATION.md` | Foundation delivery, scope and acceptance | Updated the PR #132 merge acceptance record |
| `docs/FM-03_STAGING_ISOLATION_AUDIT.md` | Live isolation findings and known acceptance gaps | Historical PR #133 change inventory labelled explicitly; partial iPhone/Access/branch-protection gaps retained |
| `docs/FM-01C_DESIGN_SYSTEM.md` | Design-system delivery and validation | Corrected status to merged PR #138; desktop/320px checks remain unconfirmed |
| `docs/FM-01D_DASHBOARD.md` | Dashboard delivery, design and acceptance | Reviewed; unconfirmed desktop/320px checks remain visible |
| `docs/FM-01F_NAVIGATION_SHELL.md` | Navigation delivery and canonical module naming | Reviewed; cross-cutting navigation is not misrepresented as canonical FM-01F completion |
| `docs/FM-01E_TRANSACTIONS_ACCOUNTS.md` | Legacy Activity behaviour, implementation history and parity gaps | Labelled pre-PR #147 Activity snapshot as historical; later delivery checkpoints remain authoritative |
| `docs/FM-01E_STORAGE_AUDIT_DESIGN.md` | Persistence/audit design, pre-merge status and delivery | Labelled pre-merge sections as historical and superseded by PR #149–#151 checkpoint |
| `frontend-next/README.md` | Actual current frontend scope, storage and safety boundaries | Rewritten to reflect Dashboard, design system, navigation, FM-01E and synthetic browser-local persistence |

## 3. Corrections made

1. **Stale PR states:** `CURRENT_STAGING_OPERATIONS.md` previously described #138 and #134 as open/unmerged. It now records #138 as merged, #134 as closed unmerged, and #131 as closed unmerged. PR #152 and #151 are included as recent verified states.
2. **Design-system delivery:** `FM-01C_DESIGN_SYSTEM.md` now records PR #138's merge commit and separates completed iPhone checks from unconfirmed desktop/320px review.
3. **Foundation acceptance:** `FM-03_FRONTEND_FOUNDATION.md` no longer asks for approval of a future merge for already merged PR #132.
4. **Activity parity history:** the pre-PR #147 snapshot in `FM-01E_TRANSACTIONS_ACCOUNTS.md` is explicitly historical rather than a statement of current implementation.
5. **Persistence/audit history:** pre-merge design and test-status passages in `FM-01E_STORAGE_AUDIT_DESIGN.md` are labelled historical and superseded by its post-merge checkpoint.
6. **Programme-start instructions:** old scaffold-not-yet-merged and pre-deployment planning statements in `FRONTEND_MODERNIZATION_PLAN.md` are labelled historical; current operations are linked to the current staging guide.
7. **Frontend README:** corrected the obsolete claim that the app had no persistence and only a small placeholder screen. It now documents the actual delivered modules and the exact boundary: synthetic, origin-scoped, unencrypted, unsynchronised browser-local data.
8. **Status alignment:** Feature Register and Roadmap now distinguish PR #151 as the latest feature-code merge from PR #152 as a documentation-only reconciliation.

## 4. Verified scope boundaries

- PR #138 is merged to `staging-next` as `97be3c4c01b9243e556be1d88aa6bb0a1964f8be`.
- PR #134 is closed unmerged; its proposed Worker Preview configuration is not delivered.
- PR #131 is closed unmerged; it is not part of the current baseline.
- PR #152 is merged to `staging-next` as `8d59dd7cb914ed200746953b727b36107949db57`.
- PR #151 remains the latest feature-code merge in this audited sequence; its merge commit is `f43688e871a260ecfc77b5c6e7da30dae0d20f4e`.
- FM-01E remains In progress. Its merged slices do not establish full legacy parity.
- My Money Next remains synthetic-only. Its browser-local workspace storage is not encrypted, backed up, synced or suitable for real private financial records.
- Production `main` and production infrastructure were not changed by this audit.

## 5. Open documentation reconciliation items

These items are intentionally not guessed or silently resolved:

1. **FM-02 partial provisioning versus approval wording:** `FM-02_STAGING_ISOLATION_DESIGN.md` and DEC-025 describe a documentation-only approval boundary and say implementation was not authorised. Later `CURRENT_STAGING_OPERATIONS.md` and `FM-03_STAGING_ISOLATION_AUDIT.md` describe separate Pages/Worker/D1 resources as provisioned. This audit did not re-inspect live Cloudflare resources or reconstruct the exact approval chain for each provisioning action. A read-only infrastructure/decision-history check is required to distinguish which already-provisioned resources were separately authorised from which parts of FM-02 remain unimplemented. No Cloudflare settings or resources were changed.
2. **Isolation acceptance remains incomplete:** Cloudflare Access is not configured, preview URLs must be treated as public, Worker Preview remains unresolved, and branch protection has not been confirmed. A successful Pages Preview is not proof of Worker/API/D1 isolation.
3. **Device acceptance remains partial:** FM-01C/FM-01D and the staging audit retain desktop, 320px and/or Home Screen shortcut checks as unconfirmed where no user evidence is recorded. These are not silently marked passed.
4. **Legacy feature parity remains open:** the FM-01E parity inventory still contains linked Lending/Recurring events, linked-record safeguards, historical unlinked Cash, full Data Health and safe correction/rollback, remaining exports, cross-module regression and Dashboard-ledger integration. These are product gaps, not documentation defects.

## 6. Audit conclusion

The identified stale PR statuses, obsolete pre-merge statements and outdated frontend README description have been corrected in this documentation change. The documents now distinguish historical snapshots from current delivery evidence and retain unresolved risks instead of claiming full completion.

This is **not** a certification that every historical project document or every legacy My Money feature is complete, nor a live re-certification of Cloudflare configuration. The FM-02 authorisation/provisioning ambiguity in Section 5 remains open for a separate read-only review. No new implementation or infrastructure action is authorised by this audit.


## 7. Follow-up after PR #154 — 24 December 2026

PR #154 merged as `d998724768afeb5d88e8732cb5c123c89e48df1c`. It added the complete source-level legacy feature inventory and documented EN-P4-01 / DEC-046 as a design-only Personal Lending improvement. It did not change application code, live Cloudflare resources, production data or production `main`.

The parity inventory remains a source-level discovery result, not runtime parity proof. The next planning document, [FM-01E Financial Domain & Ledger Foundation](FM-01E_FINANCIAL_DOMAIN_LEDGER_DESIGN.md), is proposed separately and does not close the open parity or staging-isolation findings in this audit.


## 8. Follow-up after PR #156 — 24 December 2026

PR #156 merged to `staging-next` as `ca07b924b98d0e0c70f6bb720d9ba254ffa078f2` and added the FM-01E financial-domain/ledger architecture proposal. After that merge, the user approved DEC-048: canonical source records remain the sole persisted source of truth, with deterministic derived ledger projections. This resolves the proposal's architecture choice only.

The remaining money/date/validation/historical Cash/Lending Pool/reference-registry/schema decisions remain open. No implementation, schema migration, production data access, backend/Cloudflare change or production deployment is authorised. This is a documentation follow-up; source-level parity and staging-isolation findings remain open.
## 9. Follow-up after PR #158 — DEC-049

The user approved integer minor units (paise for INR) as the internal financial-domain money representation, with explicit decimal-safe compatibility adapters for existing rupee-number records. Existing persisted values and legacy calculation semantics must be preserved. This decision does not authorise a data/schema migration, implementation, production integration or new rounding rules. The detailed constraints are recorded in the FM-01E financial-domain design and DEC-049 in the Decision Log.
## 10. Follow-up after PR #158 — DEC-050

The user initially approved preserving legacy ordinary save flexibility, then revised DEC-050 on 24 December 2026: check the date-effective balance and require explicit confirmation before an ordinary transaction makes it negative. Future-dated transactions use projected balances including previously recorded future activity; historical corrections remain possible with confirmation. Other validations and strict Lending Pool safeguards remain. Implementation is not authorised by this documentation decision.

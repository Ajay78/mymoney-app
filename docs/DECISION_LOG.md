

### DEC-073 — Promote the My Money dashboard brand icon to production

- **Date:** 28 December 2026
- **Status:** Approved — icon-only production promotion
- **Decision:** User explicitly instructed “Promote” after reviewing the staging implementation in PR #318. Promote only the iOS Home Screen icon and favicon metadata to the production frontend.
- **Scope:** Add the existing dashboard brand mark as `frontend-next/public/apple-touch-icon.png`; add Apple touch icon and favicon references in `frontend-next/index.html`. Keep this isolated from the staging-only integration work.
- **Hard boundaries:** Do not merge the staging branch wholesale. Do not change production Worker, D1, authentication, financial data, OAuth, Google Drive, or migration/cutover state. Production frontend deployment is permitted only for this icon-only change after exact-head frontend verification.
- **Approval reference:** User instruction “Promote” on 28 December 2026, following PR #318 staging implementation.

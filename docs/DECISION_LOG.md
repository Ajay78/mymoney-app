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

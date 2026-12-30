# My Money — Zero-Cost-First Conversational Assistant

**Document status:** Approved future initiative; implementation deferred  
**Recorded:** 24 December 2026  
**Related enhancement:** EN-FM-AI-01  
**Related decision:** DEC-047  
**Prerequisite programme:** My Money Next technical foundation and migration-readiness gates  
**Cost constraint:** No mandatory paid AI API, subscription, hosting service or new paid infrastructure

## Implementation status update — 30 December 2026

The user has now approved a limited staging-only AI model integration. This update supersedes the earlier deferred/not-approved wording below **only for the first app-help slice**:

- Model: Cloudflare Workers AI `@cf/google/gemma-4-26b-a4b-it`.
- Scope: authenticated app-help and navigation questions only.
- Environment: dedicated `ai-assistant-staging` development branch and staging Worker configuration only.
- Cost: no paid model, provider fallback, paid key, plan upgrade or automatic paid usage. Keep strict request caps and verify the Cloudflare account's free-plan/billing posture before live inference.
- Privacy: no financial records, balances, transactions or conversation history are sent to or stored by the model.
- Safety: no financial calculations, tool execution, writes or direct database access.
- Production: no production Worker, D1, Pages, account billing or production configuration changes.

Financial-data read capabilities, deterministic financial analysis, and all create/edit/delete capabilities remain gated by separate design, testing and explicit approval. See `docs/AI_ASSISTANT_STAGING_IMPLEMENTATION.md` for the implementation contract.

## 1. Purpose

Add an in-app conversational assistant that helps the user find information, navigate My Money, understand application features, analyse their own financial records and, eventually, prepare and perform supported application operations.

The assistant is an additional interaction layer, not a replacement for the normal application UI. Existing screens, manual workflows, reports, calculations and controls must remain fully usable.

This is a future initiative. My Money Next is still undergoing architectural and data-model evolution. Do not begin assistant implementation until the readiness gates in Section 4 are satisfied and the user separately authorises the work.

## 2. Product goals

The assistant should eventually support:

1. **Application help:** Explain existing features and guide the user through documented workflows.
2. **Navigation:** Open the relevant module, screen or record where the application supports deep navigation.
3. **Financial search:** Find transactions, accounts, borrowers, repayments, investments, budgets, goals, loans, assets, liabilities and reports.
4. **Financial questions:** Answer questions using authoritative application queries and deterministic calculations.
5. **Drafted operations:** Prepare new records and changes for review.
6. **Controlled execution:** Execute supported create, edit or delete operations only after explicit confirmation.
7. **Future feature compatibility:** Discover new features through documented capability registration rather than requiring a redesign of the assistant.

The initial scope is personal single-user use. Do not introduce multi-user, enterprise, team or commercial service requirements unless separately approved.

## 3. Zero-cost-first technology direction

### 3.1 Initial implementation

The first release must not depend on a paid AI model or external AI API. Prefer:

- Existing My Money frontend and application architecture.
- Deterministic intent/command matching, guided prompts and structured follow-up questions.
- Existing application search, selectors, domain functions, validation and calculations.
- Existing storage and backend boundaries once they are stable and approved.
- Local help content generated from maintained project documentation.
- Existing hosting and infrastructure only where their current plan and limits support the workload.

This provides predictable, testable assistance for known intents. It is not equivalent to an unrestricted large-language-model conversation; the assistant must clearly ask for clarification or report unsupported requests rather than pretending to understand them.

Do not add a new database, vector database, dedicated server, paid orchestration platform or external AI dependency for the initial release.

### 3.2 Optional future AI

A paid or externally hosted AI model is **not required or approved** by this roadmap. Any later AI integration must be a separately reviewed, optional enhancement with explicit user approval, clear usage/cost controls and a functional fallback when unavailable. The core assistant must remain useful without it.

Voice input/output is also optional and must not introduce a paid dependency into the zero-cost baseline. Browser speech capabilities vary by platform and must be tested before being relied upon.

## 4. Implementation readiness gates

Assistant implementation must remain deferred until the user and project review confirm that the relevant My Money Next foundation is technically ready.

Required evidence:

- [ ] The current migration programme and active branch/PR state have been rechecked; this document is not a substitute for live repository verification.
- [ ] Staging and production data/infrastructure boundaries are independently verified. Assistant development and testing use isolated synthetic data.
- [ ] The intended staging data model and schema/version strategy are documented and stable enough for the first assistant-supported modules.
- [ ] Legacy-to-new field mapping, compatibility handling, migration and rollback strategy are documented for any affected real-data transition. No real-data migration is implied or authorised here.
- [ ] Financial domain logic is reusable and independent of presentation code; the assistant will call the same authoritative operations as the normal UI.
- [ ] Supported read and write operations have documented contracts, validation, error behaviour and ownership of side effects.
- [ ] The target modules have sufficient legacy feature parity and acceptance evidence for the assistant's proposed scope.
- [ ] Record identity, linked-record integrity, audit capture, duplicate protection and atomicity/idempotency behaviour are understood and tested.
- [ ] Authentication/session and data-access boundaries are documented, even for a single-user application.
- [ ] A synthetic-data test harness can verify read queries, calculations, draft preparation, confirmations, failures and post-action results.
- [ ] The user explicitly approves starting the assistant initiative after reviewing the readiness evidence.

A successful frontend Pages Preview alone does not prove backend, database, Worker Preview, migration or production readiness. Do not infer readiness from a successful UI build.

## 5. Phased delivery roadmap

Deliver focused, independently reviewable phases. Reassess exact sequencing after the readiness audit.

### A0 — Readiness and capability inventory

- Re-audit current architecture, data model, migration plan, APIs/domain functions and module parity.
- Inventory module read operations, navigation destinations, help documentation and safe write operations.
- Identify unsupported, ambiguous or unstable operations.
- Confirm zero-cost feasibility and existing infrastructure limits.
- Produce a capability matrix and test plan before implementation.

### A1 — Assistant shell and help

- Add an assistant entry point that does not add unnecessary permanent bottom-navigation tabs.
- Provide a mobile-first chat/help surface, clear empty/loading/error states and suggested prompts.
- Answer documented app-help questions and guide the user to existing screens.
- Do not access or mutate financial data in this phase unless needed for a separately tested, read-only navigation context.

### A2 — Navigation and read-only search

- Support documented navigation intents and deep links.
- Search only through existing authorised application queries.
- Show matching records with enough context to distinguish similar results.
- Respect filters, date boundaries, pagination and existing visibility rules.
- If multiple matches or ambiguous criteria exist, ask the user to choose.

### A3 — Deterministic financial questions

- Answer supported totals, comparisons and summaries using existing authoritative calculations.
- Display relevant date range, filters, source records or a route to inspect the result.
- Distinguish actual recorded values from estimates and projections.
- Never invent missing values or silently substitute assumptions.
- Add tests for rounding, date boundaries, linked records and empty/insufficient data.

### A4 — Draft and confirm creation

- Start with a limited set of well-understood record types.
- Parse known commands into a temporary, unsaved draft.
- Ask for every missing or ambiguous required field.
- Display a complete review of the exact operation and its financial effects.
- Require an explicit confirmation action for that specific draft.
- Execute through the same validated domain operation used by the normal UI.
- Verify the persisted record and report the actual result.

### A5 — Edit, delete and more complex workflows

- Show the selected existing record and proposed before/after values.
- Require explicit confirmation for each edit.
- Deletion requires a separate, clearly labelled confirmation.
- Bulk actions require a complete preview of every affected record and explicit approval of the exact batch.
- Multi-step operations must show the full set of effects before any mutation; do not partially execute an unapproved plan.
- Add module-specific safeguards before enabling Lending, repayments, loans, investments, account changes or other high-impact operations.

### A6 — Full module coverage and future capabilities

- Extend support module by module only after each module's domain operations and parity are verified.
- Support only capabilities explicitly registered and tested.
- Keep unsupported actions unavailable and explain the limitation.
- Add optional voice and contextual assistance only if they can be supported without violating the cost and privacy constraints.

### A7 — Optional AI evaluation (not part of zero-cost baseline)

- Evaluate whether deterministic intent handling leaves a material usability gap.
- Compare providers, privacy, data minimisation, API costs and fallback behaviour.
- Do not enable paid AI automatically.
- Require a separate user decision and an explicit monthly spending limit before any paid integration.

## 6. Mandatory action safety policy

The assistant must follow this sequence for every financial mutation:

**Understand → Prepare draft → Validate → Review → Explicitly confirm → Execute → Verify → Audit**

Mandatory rules:

- No create, edit, delete, import, restore, migration, account-management or other balance/data mutation may occur solely from a natural-language instruction.
- The assistant must never silently save a guessed or incomplete entry.
- The review must show all material fields and the relevant financial impact, including source/destination accounts, principal/interest allocation, linked records and balance effects where applicable.
- If required details are missing, ambiguous or inconsistent, ask a focused clarification question and do not prepare an executable draft until resolved.
- Confirmation applies only to the exact reviewed draft/action. Any changed field invalidates the previous confirmation and requires a new review.
- Confirmation tokens/identifiers must be bound to the draft, user/session and operation, expire, and be single-use.
- Protect against duplicate execution on retries or network failures through an idempotency mechanism.
- The backend/domain layer must independently validate all fields and permissions; never trust client-side or assistant-generated validation.
- Execute through existing authoritative business logic. The assistant must not write directly to storage or invent parallel financial calculations.
- Verify the persisted outcome before reporting success. If the outcome is uncertain, report uncertainty and reconcile before retrying.
- Record assistant-originated changes in the existing audit mechanism with sufficient traceability, without exposing secrets.
- A delete or destructive action requires its own explicit confirmation. Bulk actions require a complete itemised preview.
- Read-only access must still respect data minimisation and application access boundaries.

## 7. Future feature compatibility

New My Money features must be designed so that assistant support can be added consistently, but this does not require building assistant functionality during the current migration.

For each new or materially changed feature, its feature documentation should identify:

- Feature purpose, user-facing name and navigation destination.
- Data entities, relationships and stable record identifiers.
- Read/search queries and supported filters.
- Domain operations and which are read-only or mutating.
- Required fields, validation rules and error cases.
- Calculations, rounding, date rules and linked-record effects.
- Audit requirements and confirmation level.
- Test scenarios and known limitations.
- Assistant support status: **Not assessed**, **Read-only supported**, **Draftable**, **Write-enabled after confirmation**, or **Unsupported/deferred**.

When the assistant is implemented, maintain a central capability registry that references these contracts. Registration must be explicit and reviewed; a newly added feature must never receive write access merely because it exists or because a generic name is discoverable.

CI may check that required capability metadata and tests exist. It cannot infer safe financial behaviour or automatically grant permissions.

When a feature's schema, rules or API changes, its assistant capability contract and tests must be updated in the same feature PR where applicable. Stale or incompatible capabilities must fail closed until updated.

## 8. Privacy, reliability and fallback

- Use only the minimum records needed to answer the current request.
- Keep personal financial records out of source control, prompts embedded in public frontend bundles, test fixtures and public preview URLs.
- Use synthetic data in development and staging.
- Do not send financial records to an external AI provider in the zero-cost baseline.
- Do not store more conversational history than needed; document retention and deletion behaviour before implementation.
- The normal app must continue to work if the assistant is unavailable, disabled or unable to interpret a request.
- Unsupported commands, low-confidence matches and calculation gaps must fail safely with a clear explanation.
- Provide a way to inspect the underlying record or report used for an answer.

## 9. Testing and acceptance

Each phase requires focused automated and manual tests, including:

- Known phrasing, synonyms, spelling variations and unsupported commands.
- Missing, conflicting and ambiguous amount/date/category/account details.
- Similar record names and duplicate candidates.
- Date ranges, time zones, rounding and empty datasets.
- Read-only permission boundaries.
- Draft edits after review and invalidation of stale confirmations.
- Double taps, retries, timeouts, partial failures and duplicate prevention.
- Backend rejection and post-save verification.
- Linked-record, account-balance, report and audit effects.
- Lending principal/interest/pool rules before any lending write support.
- iPhone Safari, Home Screen shortcut, keyboard, scrolling, responsive layouts and accessibility.
- Feature additions and changes that update the capability registry.

A phase is not complete until its acceptance criteria, regression tests, documentation and exact isolated staging review pass. User approval is required before merge under the existing development workflow. Production integration, migration, deployment and cutover each require their own explicit approval.

## 10. Scope and sequencing boundary

The current priority remains the approved My Money Next technical foundation, staging/data isolation, feature parity and Dashboard-led modernisation. This assistant roadmap does not change the active migration sequence, authorise backend integration, change production infrastructure, authorise real-data migration or approve production release.

Revisit this initiative only after the readiness gates in Section 4 are evidenced and the user explicitly reprioritises it.

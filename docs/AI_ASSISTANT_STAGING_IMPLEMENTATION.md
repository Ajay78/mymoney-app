# AI Assistant — isolated staging implementation

**Status:** Initial model connection and app-help API in progress  
**Branch:** `ai-assistant-staging`  
**Baseline:** Production snapshot commit `2dc6f471e33d42fba8a0800d70b55fb342144bc1`  
**Approved model:** `@cf/google/gemma-4-26b-a4b-it` via Cloudflare Workers AI  
**Approval:** User approved a staging-only integration on 30 December 2026, with no paid fallback.

## Scope of this first slice

- Add a Workers AI binding only to `worker-next/wrangler.jsonc`, which names the dedicated `mymoney-next-staging-api` Worker and dedicated staging D1.
- Add an authenticated `POST /api/assistant/chat` route.
- Require the existing passkey session and exact same-origin request boundary.
- Initially answer app-help and navigation questions only.
- Do not expose financial records, account balances, transactions, or other personal data to the model in this phase.
- Do not allow model-generated financial calculations or any data mutation.
- Do not persist prompts, answers, or conversation history.
- Do not add a new database, migration, package dependency, or external AI provider.

## Free-usage safeguards

- Maximum user message: 800 characters.
- Maximum generated completion: 160 tokens.
- Maximum 8 requests per IP per minute.
- Maximum 200 requests per authenticated owner in a rolling 24-hour window, enforced using the existing D1-backed rate-limit mechanism.
- The model is invoked only after authentication, origin checks, validation and both rate-limit checks.
- There is no model fallback, alternate provider, paid key, or automatic plan upgrade.
- Do not assume the Workers Free allowance is a hard billing ceiling or that an application request cap prevents charges. Workers AI usage and billing depend on the account's actual plan and current model pricing.
- Before any live inference, verify that the Cloudflare account is on the Free plan and that no paid fallback, automatic upgrade, or billable route is enabled. If the plan or billing posture cannot be verified, keep inference disabled.

The request-count limits reduce abuse but are not a Neuron meter and do not guarantee zero cost. Actual tokenization, model usage and billing are provider-controlled. Recheck current model pricing and account plan before enabling live inference.

## Boundaries

- No production Worker, production D1, production Pages, or production configuration changes.
- No staging deployment is implied by these source changes.
- No real financial data is sent to the model.
- No write capability is registered or exposed.
- No PR to `main` until the complete assistant slice is stable and the user explicitly approves promotion.
- Any future read access to financial data requires a separate capability-level design and approval; the model must call deterministic application queries and must never calculate authoritative balances itself.
- Any future write support must follow draft → validate → review → explicit confirmation → execute through existing domain logic → verify → audit.

## Validation still required

- Worker unit tests for authentication, origin, request limits, daily quota cap, malformed input, provider failures and response sanitisation.
- Worker staging build / dry run.
- Isolated staging Worker deployment and synthetic-data smoke test, once deployment permissions and staging isolation are confirmed.
- iPhone Safari chat-shell acceptance before calling the first user-facing phase complete.

## Chat interface progress — 30 December 2026

The first iPhone-friendly chat surface is now implemented on this branch:

- Added a compact **Ask AI** entry point in the shared app header; it does not add a permanent bottom-navigation tab or change the selected workspace.
- Added a full-screen mobile chat surface and a centred desktop panel, using the existing design tokens and light/dark theme variables.
- Includes an app-help-only scope notice, suggested questions, loading/error states, an 800-character input limit, accessible labels, Escape-to-close and safe-area-aware iPhone spacing.
- Sends only the current message to the same-origin `POST /api/assistant/chat` endpoint with same-origin credentials and no-store caching.
- The UI does not persist chat messages or conversation history. It does not call workspace APIs or expose financial data/actions.
- Added component tests for request shape, service errors and close behaviour, plus an app-shell entry/close test.

### Validation status

- Source changes are committed on `ai-assistant-staging`; latest commit: `c0eabf7b41ce7a9caf5b4593e06fc5edebbe9552`.
- No frontend or Worker CI run is available for this commit yet. The existing frontend workflow runs on pull requests to its configured base branches, not on pushes to this isolated branch. A PR has deliberately not been opened because the slice is not yet validated.
- Typecheck, lint, unit tests and production build remain **unverified**. Do not treat the UI or backend slice as accepted or ready for deployment.
- No staging Worker deployment or model inference has occurred. Cloudflare account plan/free-usage posture still needs verification before live inference.

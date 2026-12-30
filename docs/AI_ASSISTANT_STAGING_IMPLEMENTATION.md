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
- Cloudflare's Workers Free plan enforces its daily 10,000-Neuron allowance by rejecting further inference after the allowance is exhausted. Keep the account on a no-paid-fallback basis; if the account is on a paid Workers plan, the application request cap remains an additional safeguard but is not a substitute for account billing controls.

The request-count cap is deliberately conservative, not an exact Neuron meter. Actual tokenization and model billing are provider-controlled. Recheck current model pricing and the account's plan before enabling live inference.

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

# FM-01C — My Money Next design system

**Status:** In progress; implementation and automated checks passed; user device acceptance pending.  
**Feature:** FM-01 / FM-01C  
**PR:** #138 — feat(fm01c): establish reusable design system foundations  
**Target:** staging-next  
**Implementation branch:** fm01c/design-system-foundation-2026-12-23

## Purpose

Create a small, reusable visual foundation before migrating more My Money modules. The system should keep the interface calm and premium, preserve clear financial hierarchy, and behave consistently on iPhone Safari and desktop.

## Delivered in this slice

### Semantic design tokens

Implemented in frontend-next/src/design-system/tokens.css:

- Light and dark semantic colour themes: canvas, surfaces, text, borders, primary, positive, warning, danger and information.
- Body and display font stacks with system fallbacks.
- Spacing scale, radius scale, card/popover elevation, focus ring and content width.
- Small/medium/large control heights.
- Motion durations and reduced-motion handling.

The Dashboard's existing --ink, --muted, --line, --surface, --green and --green-soft aliases now reference semantic tokens. The approved Dashboard design remains the default screen; the catalogue is opt-in by query string.

### Reusable primitives

Implemented in frontend-next/src/design-system/components.tsx:

| Component | Purpose |
|---|---|
| Button | Primary, secondary, ghost and destructive actions; three sizes; disabled state |
| Card | Consistent panel with optional labelled heading and description |
| Badge | Neutral, positive, warning, danger and information states |
| TextField | Label, hint and validation error with connected accessible descriptions |
| NavItem | Active, ordinary and disabled navigation items |
| Dialog | Native modal dialog with accessible title/description and close handling |
| EmptyState | Helpful no-content message with optional action |
| LoadingState | Live status message and reduced-motion-aware indicator |
| ErrorState | Alert semantics, explanation and optional recovery action |

Styles live in components.css. The catalogue and its responsive layout live in DesignSystemPreview.tsx and preview.css.

## Preview and review

Open the latest successful mymoney-next-staging deployment and append:

?showcase=design-system

For the latest PR head c9a0468d65a00b38bc151401907e159ca380d60e (documentation-only changes after the verified code head 33370fac9ccf40a1e0f8b754fa8dcb876418b703), the verified automatic Preview deployment is:

- URL: https://30a17cd2.mymoney-next-staging.pages.dev/?showcase=design-system
- Deployment ID: 30a17cd2-3b17-488c-8465-86ab910481fa
- Environment: Preview
- Final Cloudflare deploy stage: success

The query-string route is a component catalogue only. Removing the query string returns to the normal Dashboard. All displayed financial values are invented examples. The catalogue performs no API calls, writes, persistence or financial actions.

## Validation evidence

- GitHub Actions run #18: TypeScript typecheck, ESLint, all 12 unit/component tests and production build passed for code head 33370fac9ccf40a1e0f8b754fa8dcb876418b703.
- GitHub Actions run #25: the final documentation head c9a0468d65a00b38bc151401907e159ca380d60e also passed the complete CI workflow.
- After the staging Pages build-watch filter was changed to include `*`, a subsequent documentation commit automatically triggered a Preview build (no manual retry); deployment for exact head c9a0468d65a00b38bc151401907e159ca380d60e reached `deploy: success`.
- Cloudflare Pages Preview build and deploy passed for the same commit.
- Live browser review confirmed page load, light/dark theme toggle, button variants/sizes, text-field hint/error, feedback states and dialog actions.
- Component tests cover button variants/disabled state, labelled cards, semantic badges, field descriptions, active/disabled navigation, empty/loading/error semantics and native dialog close behaviour.
- Existing Dashboard tests passed in the same CI run.

## Remaining acceptance checks

- User review on iPhone Safari, including narrow layout, text wrapping and dialog usability.
- User review through the iOS Home Screen shortcut if applicable.
- Desktop and 320px viewport checks remain unconfirmed.
- After user review, fix any issue, refresh the preview for the final commit and complete the pre-merge documentation review.

## Safety and boundaries

- No new runtime dependency was added.
- No financial domain calculations, transaction records, storage, API client, Worker, D1, OAuth or Google Drive integration was added.
- No legacy root application, production service worker, production URL or production deployment was changed.
- All catalogue values are synthetic.
- The new mymoney-next-staging Pages project remains Preview-only with production deployments disabled. Its build-watch include filter is * to fulfil the requested automatic preview behaviour for all repository commits; a post-change commit automatically deployed successfully. The legacy mymoney-staging project and production infrastructure remain untouched.
- The Pages build log notes that the repository-root Wrangler configuration is not a Pages configuration and is skipped; the static build and asset deployment nevertheless succeeded. No Pages Functions are used.
- This PR targets only staging-next; it is not approval to merge to main, deploy production or cut over the app.


## iPhone Safari input-zoom fix (23 December 2026)

- User reported that focusing a text field on the `?showcase=design-system` preview zoomed the entire page and left it enlarged.
- Root cause found in `frontend-next/src/design-system/components.css`: the shared `.ds-input` control used a 13px font, below iOS Safari's 16px focus-zoom threshold.
- Updated the shared text-field font to 16px in commit `07157f10e25dfcf020608452e6e5a338a11b8aab` on this PR branch. This applies to the reusable TextField wherever it is used, including inside dialogs.
- No viewport zoom restriction was added; pinch-to-zoom remains available for accessibility.
- Validation still required: successful CI and a fresh Pages Preview for this exact code commit, followed by user retest on iPhone Safari and the Home Screen shortcut. Do not mark the issue resolved until device retest passes.

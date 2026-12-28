# FM-01C — My Money Next design system

**Status:** Merged to `staging-next` via PR #138 (merge commit `97be3c4c01b9243e556be1d88aa6bb0a1964f8be`). Automated verification and the recorded iPhone Safari input-zoom/dialog checks passed. Desktop and 320px narrow-viewport reviews remain unconfirmed.  
**Feature:** FM-01 / FM-01C  
**PR:** #138 — merged; `feat(fm01c): establish reusable design system foundations`  
**Target:** `staging-next`  
**Implementation branch:** `fm01c/design-system-foundation-2026-12-23`

## Purpose

Create a small, reusable visual foundation before migrating more My Money modules. The system should keep the interface calm and premium, preserve clear financial hierarchy, and behave consistently on iPhone Safari and desktop.

## Delivered in this slice

### Semantic design tokens

Implemented in `frontend-next/src/design-system/tokens.css`:

- Light and dark semantic colour themes: canvas, surfaces, text, borders, primary, positive, warning, danger and information.
- Body and display font stacks with system fallbacks.
- Spacing scale, radius scale, card/popover elevation, focus ring and content width.
- Small/medium/large control heights.
- Motion durations and reduced-motion handling.

The Dashboard's existing `--ink`, `--muted`, `--line`, `--surface`, `--green` and `--green-soft` aliases now reference semantic tokens. The approved Dashboard design remains the default screen; the catalogue is opt-in by query string.

### Reusable primitives

Implemented in `frontend-next/src/design-system/components.tsx`:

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

Styles live in `components.css`. The catalogue and its responsive layout live in `DesignSystemPreview.tsx` and `preview.css`.

## Preview and review

Open the latest successful PR Preview deployment for the `mymoney-next-staging` Pages project and append:

`?showcase=design-system`

The user-tested showcase URL was:

`https://fm01c-design-system-foundati.mymoney-next-staging.pages.dev/?showcase=design-system`

The showcase route is a component catalogue only. Removing the query string returns to the normal Dashboard. All displayed financial values are invented examples. The catalogue performs no API calls, writes, persistence or financial actions.

**Deployment provenance:** Cloudflare confirmed the stable user-tested URL is an alias of Preview deployment `87a94108-d654-4ab6-a970-e3acebf6bc32`, sourced from commit `1cdc7c98bd28de2d297c02dce49d17e1f5c3fe5f`; its `deploy` stage succeeded. This deployment includes the same application code as the user-tested showcase; the intervening commit was documentation-only. The successful Preview and merge evidence above are historical delivery evidence for PR #138; they do not substitute for a fresh Preview on later changes.

## Validation evidence

- The reviewed PR head was `c942f4fd9d4fdc681e93f8d091e498e90b64cc6e`; PR #138 later merged as `97be3c4c01b9243e556be1d88aa6bb0a1964f8be`.
- GitHub Actions workflow check **Frontend Next verification** completed successfully for that PR head.
- Component tests cover button variants/disabled state, labelled cards, semantic badges, field descriptions, active/disabled navigation, empty/loading/error semantics and native dialog close behaviour.
- The user confirmed the iPhone Safari input-focus zoom issue is fixed on the showcase.
- The user also confirmed the dialog/popup usability check passed on iPhone.
- No viewport zoom restriction was added; pinch-to-zoom remains available for accessibility.
- Historical CI and Preview records from earlier commits are not treated as proof of the latest deployment. Check the current PR head and matching Cloudflare Preview before merge.

## Remaining acceptance checks

- Desktop viewport review remains unconfirmed.
- 320px narrow viewport review remains unconfirmed.
- iOS Home Screen shortcut review is not separately recorded as passed for the current showcase build.
- For any later change to this design-system scope, verify a new Preview against that change's exact head and rerun the applicable checks; do not reuse PR #138's historical evidence.

## Safety and boundaries

- No new runtime dependency was added.
- No financial domain calculations, transaction records, storage, API client, Worker, D1, OAuth or Google Drive integration was added.
- No legacy root application, production service worker, production URL or production deployment was changed.
- All catalogue values are synthetic.
- The new `mymoney-next-staging` Pages project remains Preview-only with production deployments disabled. Its build-watch include filter is `*` to fulfil the requested automatic preview behaviour for all repository commits. The legacy `mymoney-staging` project and production infrastructure remain untouched.
- The Pages build log notes that the repository-root Wrangler configuration is not a Pages configuration and is skipped; the static build and asset deployment nevertheless succeeded. No Pages Functions are used.
- This PR targets only `staging-next`; it is not approval to merge to `main`, deploy production or cut over the app.

## iPhone Safari input-zoom fix (23 December 2026)

- User reported that focusing a text field on the `?showcase=design-system` preview zoomed the entire page and left it enlarged.
- Root cause found in `frontend-next/src/design-system/components.css`: the shared `.ds-input` control used a 13px font, below iOS Safari's 16px focus-zoom threshold.
- Updated the shared text-field font to 16px in commit `07157f10e25dfcf020608452e6e5a338a11b8aab` on this PR branch. This applies to the reusable TextField wherever it is used, including inside dialogs.
- User retested and confirmed the issue was fixed. Pinch-to-zoom remains enabled.

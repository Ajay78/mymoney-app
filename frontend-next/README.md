# My Money Next — frontend foundation

This directory is a separate React + TypeScript + Vite application. It is intentionally independent of the legacy root application.

## Current scope

- Responsive React application shell.
- Strict TypeScript configuration.
- ESLint, Vitest and Testing Library starter configuration.
- A small synthetic-only preview screen.
- Build output confined to `frontend-next/dist/`.

## Run locally

From this directory:

```sh
npm install
npm run dev
npm run typecheck
npm run lint
npm test
npm run build
npm run preview
```

A committed `package-lock.json` is provided. Use `npm ci` for reproducible dependency installation.

## Safety boundaries

- The screen uses no real financial data and has no persistence.
- No API client, fetch call, production endpoint, Cloudflare binding, Worker/D1 configuration, OAuth flow or Google Drive integration exists here.
- No PWA manifest or service worker is registered by this scaffold.
- The Cloudflare Pages project `mymoney-next-staging` builds this directory for preview deployments only; production deployments are disabled.
- Do not connect this app to any backend until staging isolation and the relevant API contracts have been independently verified and separately approved.
- Never copy files from the legacy app into this directory without a focused review of data, security and service-worker implications.

The latest successful Preview URL changes with each commit. Use the newest successful deployment for the exact branch/commit from the `mymoney-next-staging` project; treat preview URLs as public because Cloudflare Access is not configured. The frontend remains mock-only.

## Design system catalogue

Open the latest Pages Preview and append `?showcase=design-system` to inspect the semantic light/dark tokens, reusable buttons, cards, badges, fields, navigation, dialog and feedback states. Remove the query string to return to the normal Dashboard. See [FM-01C design system documentation](../docs/FM-01C_DESIGN_SYSTEM.md).
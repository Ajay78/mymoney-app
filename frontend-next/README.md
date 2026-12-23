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

A dependency lockfile is not included in this initial source-only scaffold because dependencies have not been installed in this environment. Generate and commit the lockfile after reviewing the resolved package versions.

## Safety boundaries

- The screen uses no real financial data and has no persistence.
- No API client, fetch call, production endpoint, Cloudflare binding, Worker/D1 configuration, OAuth flow or Google Drive integration exists here.
- No PWA manifest or service worker is registered by this scaffold.
- No deployment workflow or hosting connection is configured.
- Do not connect this app to any backend until staging isolation and the relevant API contracts have been independently verified and separately approved.
- Never copy files from the legacy app into this directory without a focused review of data, security and service-worker implications.

This project is not yet deployed. The Cloudflare Pages project remains disconnected from Git and has no deployment.
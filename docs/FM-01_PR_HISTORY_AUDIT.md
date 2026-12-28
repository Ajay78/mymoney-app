

### Production icon promotion — 28 December 2026

- Staging PR #318 added the dashboard-brand iOS touch icon and favicon metadata. Exact-head frontend verification passed (TypeScript, ESLint, unit tests and production build); merged to `staging-next` as `a977e6f16c6f60268637e68501a8d75301cb5c5e`.
- User explicitly approved promotion. A separate production-only PR is being prepared against `main`; it contains only the icon asset, HTML icon metadata and this release documentation. No staging branch bulk merge, Worker, D1, authentication, or financial-data changes are included.

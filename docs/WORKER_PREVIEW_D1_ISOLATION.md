# Worker Preview D1 isolation

**Status:** Proposed in reviewable PR; not merged or manually deployed  
**Date:** 23 December 2026  
**Related work:** FM-02 staging isolation; Worker Builds diagnostic for PR #133

## Finding

The Cloudflare Worker Builds check for commit `d52a15dd620bf789471a72a27cf3a84ac501ead3` attempted to run:

```sh
npx wrangler preview
```

The build failed because the root `wrangler.jsonc` did not contain the required `previews` configuration block. The Cloudflare log's example showed the production D1 ID because the production database is the top-level binding. Copying that example unchanged would have pointed a Worker Preview at production data.

The failed build log was read from Cloudflare build `c3b59f94-8b65-4f79-bbd0-2c673915f68f`. The command stopped with “Your Wrangler configuration is missing a `previews` block.” No successful Worker Preview deployment was produced by that failed command.

## Proposed correction

Keep the existing top-level production binding unchanged:

- Binding: `DB`
- Database: `mymoney-db`
- Database ID: `cb2338d7-94ed-4934-8e63-f23972adc1a3`

Add a separate `previews.d1_databases` binding for the same runtime binding name, but point it only to the dedicated staging database:

- Binding: `DB`
- Database: `mymoney-staging-db`
- Database ID: `44c9f8e1-6f03-4bf4-a022-3d43d001a5e3`

This is a configuration-only separation: production deployments continue to use the top-level binding; Worker Previews use the Preview binding. No production binding, secret, OAuth setting, backup setting, database contents, Cloudflare account setting or deployment trigger is changed by this PR.

## Safety constraints and limitations

- The staging D1 database is a separate resource. Never substitute the production database ID in the `previews` block.
- Do not add production secrets to Preview configuration. Cloudflare Previews do not inherit production settings; any future Preview secret requires separate review and must be staging-only.
- Cloudflare Worker Preview URLs are public by default unless protected separately. Cloudflare Access is not enabled for this project. Treat any generated Preview URL as public; use synthetic data only and do not expose private information.
- The staging database is not a production backup and must not be populated with copied real financial records.
- This PR does not run `wrangler preview` manually, deploy the Worker, enable Access, create secrets, run D1 migrations, or write data.
- **Automatic Worker Preview limitation discovered:** the existing production Worker Builds trigger is scoped to branch `main` and runs `npx wrangler deploy`. The separate Preview trigger created for the earlier diagnostic is scoped only to branch `docs/fm03-isolation-audit-2026-12-23`. It does not include this PR branch. Therefore this PR will not automatically run a Worker Preview under the currently verified trigger configuration. No Cloudflare trigger was changed.
- The new Pages project may create its own mock-frontend PR preview; that is separate from a Worker Preview and does not validate the Worker binding.
- A successful Worker Preview build would prove only that the build can create a Worker Preview with the configured staging binding. It would not complete the FM-02 isolation acceptance checklist or authorise backend integration.

## Validation plan

1. Review the diff and verify the top-level production D1 ID is byte-for-byte unchanged.
2. Verify the Preview D1 ID equals the dedicated staging D1 ID above.
3. Parse/validate `wrangler.jsonc` and run the repository's available checks without invoking `wrangler deploy`.
4. Before any Worker Preview can run, separately approve and configure a narrowly scoped Worker Builds Preview trigger for the intended branch. Then inspect build logs and effective Preview binding metadata. Confirm the Preview binding is staging D1 before any request that could write data.
5. Do not run D1 migrations or write tests as part of this PR.
6. Keep the PR open for user review. Merge, manual deployment, secret creation, Access changes and production actions require separate approval.

## References

- [Cloudflare Worker Previews](https://developers.cloudflare.com/workers/previews/)
- [Cloudflare Preview configuration](https://developers.cloudflare.com/workers/previews/configuration/)
- [Cloudflare Preview resources and isolation](https://developers.cloudflare.com/workers/previews/resources/)

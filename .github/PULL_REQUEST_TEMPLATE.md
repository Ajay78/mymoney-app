## Purpose and tracking
- Feature ID(s):
- Enhancement ID(s), if applicable:
- Decision Log ID(s), if applicable:
- User scenario / problem:

## Product parity and change classification (mandatory)
For every affected existing capability, classify it as one of:
- **Preserve** — same established behaviour and financial effect.
- **Improve** — better UI/UX or implementation while retaining established behaviour.
- **New** — additional capability; does not replace existing scope.
- **Change** — intentional behaviour/calculation/workflow/data change; requires explicit user approval and a Decision Log entry before implementation.
- **Deferred** — not delivered in this PR; document why, the remaining parity gap and the planned revisit milestone.

| Existing capability / scenario | Classification | Legacy source path + behaviour | New implementation / evidence | Status or deferral reason |
|---|---|---|---|---|
| | | | | |

- Legacy reference branch/commit inspected:
- Related modules, settings, exports, history and linked-record effects inspected:
- Unclassified or unresolved legacy behaviours (must be none before merge):

## Scope
- What changes:
- What explicitly does not change:
- Files and systems affected:
- UI/UX improvements:
- New capabilities (if any):
- Intentional product behaviour changes (must link approval / DEC ID):

## Data model and financial integrity
- Data/schema mapping (or "none"):
- Legacy-record compatibility and missing/optional-field handling:
- Migration / rollback / loss-prevention plan (or "not applicable"):
- Balance, report, rounding and linked-record effects:
- [ ] Existing records and legacy data are preserved.
- [ ] No silent delete, merge, migration, reset, relabel or backup overwrite.
- [ ] Each financial event affects balances/reports exactly once.
- [ ] No existing feature/workflow has been removed or simplified without approval.
- Data/storage/backup impact (or "none"):

## Future assistant compatibility (DEC-047; documentation preparedness only)

- [ ] If this PR adds or materially changes a feature, its documentation identifies relevant navigation, entities/relationships, read/search operations, domain actions, validation, calculations, linked-record effects, audit requirements and known limitations.
- Assistant support status (Not assessed / Read-only supported / Draftable / Write-enabled after confirmation / Unsupported or deferred):
- [ ] No assistant implementation, new AI service, paid API or additional infrastructure is introduced unless separately approved.
- [ ] No assistant write capability is inferred or granted automatically.
- If not applicable, explain why:

## Validation
- [ ] Typecheck / lint / build / relevant automated tests passed.
- [ ] Legacy-vs-new parity scenarios tested.
- [ ] Normal, empty, invalid, boundary, historical and linked-record cases tested where applicable.
- [ ] Regression checks across affected modules completed.
- [ ] iPhone Safari checked.
- [ ] iOS Home Screen shortcut checked.
- [ ] Responsive desktop / narrow viewport checked where applicable.
- Tests performed:
- Tests not performed / limitations:
- Exact staging URL and deployed commit:
- User staging acceptance:

## Documentation and release checkpoints
### During development
- Keep documentation impact and open parity gaps visible; final docs can wait until the implementation stabilises.

### Mandatory before merge approval
- [ ] Final diff reviewed against current project documentation and current `main` legacy behaviour.
- [ ] Feature Register and parity/acceptance records updated.
- [ ] Enhancement Backlog updated for separately identified improvements.
- [ ] Product Roadmap updated if direction, sequence or phase status changed.
- [ ] Decision Log updated for material decisions and approved changes.
- [ ] AGENTS.md / README updated if process or contributor guidance changed.
- [ ] Deferred items include rationale and next revisit point.
- [ ] If no docs update is required, rationale is recorded.
- Documentation changes / rationale:

### After merge
- [ ] Actual merge commit verified and recorded.
- [ ] Deployment for that commit verified (or limitation recorded).
- [ ] Relevant post-merge smoke/regression checks completed.
- [ ] Acceptance criteria reviewed against post-merge evidence.
- [ ] Feature/enhancement marked Completed only after its full agreed core scope and verification pass.
- Post-merge verification evidence:

## Reviewer test instructions
1.
2.
3.

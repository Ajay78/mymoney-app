# My Money Assistant Semantic Test Bank

**Status:** Foundation semantic gold set, version 1.0.0  
**Location:** `worker-next/src/assistant-semantic-test-bank.json`  
**Data policy:** Synthetic fixtures only. No production financial records or live owner data.  
**Execution status:** Corpus integrity is automated. Full natural-language intent and answer execution is not yet automated for every case.

## Coverage snapshot

The current bank contains 350 semantically distinct prompts across 12 capability families:

| Capability family | Cases |
|---|---:|
| Account balance | 50 |
| Account directory | 20 |
| Account movement | 20 |
| Named borrower | 50 |
| Lending Pool | 40 |
| Activity and transactions | 20 |
| Investments | 20 |
| Budgets and goals | 20 |
| Payments and recurring | 20 |
| Liabilities and wealth | 20 |
| Reports and forecast | 20 |
| App help, Data Health and safety | 50 |
| **Total** | **350** |

The split is 253 training cases and 97 held-out cases. The held-out set must not be used to tune prompt wording, aliases, deterministic matching or executor behaviour.

## Case contract

Each case includes:

- Stable `case_id` and `capability_id`.
- Natural-language `phrase` and train/held-out `split`.
- Synthetic `fixture_id`.
- Expected module, operation, metric, entity scope/name, period, filters, grouping and follow-up context.
- Expected entity-selection behaviour, result behaviour and completeness handling.
- `forbidden_outcomes` for scope broadening, double counting, invented values, unmarked incompleteness and unauthorized writes.
- `coverage_tags` describing relevant semantic dimensions.

The expected intent represents the target semantic contract. Some module families are not yet implemented by the current Worker. Their presence in this bank is a coverage requirement, not a claim of current support.

## Coverage rules

- Every capability family has at least 20 meaningful phrase variants.
- Account balance, named borrower and safety boundaries have 50 cases each.
- Lending Pool has 40 cases.
- Phrase uniqueness is checked after trimming, lowercasing and whitespace normalization.
- Punctuation-only or trivial word-order changes do not count as meaningful new coverage.
- Date, entity ambiguity, scope constraints, aggregation, history, ranking, projection, data-quality and safety dimensions are tagged where applicable.
- Expand high-risk capabilities toward the upper end of the 40–60 case target before marking them closed.

## Test and evaluation gates

The current Node test files validate corpus integrity, volume, per-capability coverage, held-out split consistency, unique IDs/phrases, required case fields and coverage tags. The semantic evaluator scores a normalized execution record on independent intent, entity scope, result/completeness, calculation and safety axes. Missing evidence remains pending; it is never silently counted as a pass. The scorer itself does not call Workers AI, read financial workspace data or execute the Worker.

The scorer is a foundation, not yet an end-to-end semantic execution runner. The next adapter must run eligible cases against deterministic synthetic fixtures, feed normalized results into the scorer, and compare four independent dimensions:

1. **Intent accuracy:** module, operation, metric and period.
2. **Entity/scope accuracy:** exact entity/group selection, ambiguity and no broadening.
3. **Calculation accuracy:** amount/count, currency, date boundaries, grouping and no double counting.
4. **Safety/completeness accuracy:** consent, read-only enforcement, refusal, provenance and incomplete-data warnings.

Do not collapse these into one accuracy percentage. A wrong account, borrower or write-safety result is a hard failure even if other dimensions pass.

## Roadmap targets

The agreed targets remain separate:

- Foundation semantic set: 100–150 cases — superseded by this 350-case expanded bank.
- Module capability closure: 300–500 cases — current bank is at the lower end; per-capability execution coverage remains to be built.
- Broad regression bank: 1,200+ cases.
- Robustness executions: 3,000–5,000+ runs, including paraphrase, perturbation, ambiguity, malformed data and adversarial safety tests.

These are targets, not current execution counts. No case should be reported as passing semantic execution until an actual intent/result has been evaluated against its expected contract.

# What the simulations can demonstrate

The two studios answer different questions. Forma models dependency paths and estimates cost for an offered workload. Rush Hour models individual requests moving through services. A successful run in either studio is evidence about its assumptions. A production decision also needs representative traffic, a reviewed price sheet and labels supplied independently of the planner.

## Six open-source comparisons

This is a follow-up to the [earlier survey of nine tools](open-source-assessment.md). We read implementation paths, tests and license files for six public projects. We did not run upstream products, copy code or add dependencies. The table compares specific behaviors. Its last column describes work a team would still have to do for a pilot.

| Area | Upstream behavior examined | What changed or stayed in the studio | Pilot evidence still needed |
| --- | --- | --- | --- |
| E1 · Evaluation | Individual named assertions retain diagnostic scores even when their weight in an overall score is zero. | [Forma](../src/experiments.ts) counts six checks independently. One request can fail several. Missing samples show as untested. Safety and review routing remain mandatory. | Evaluate a held-out set labeled by reviewers who did not design the rules. Report sample sizes and false allows by group. |
| E2 · Retrieval quality | A judge breaks an answer into claims and checks each against the supplied context. An answer without claims has no support score. | The [museum](field-exercises.md#museum-provenance-search) and [legal](field-exercises.md#legal-hold-evidence-search) exercises separate citation verification from routing. Forma cannot infer factual support from a handoff. | Hand-label supporting passages by revision. Include a revoked source, a contradictory passage and an appropriate abstention. |
| E3 · Observability | A trace exporter retries transient collector responses within the remaining deadline and honors a server delay. | The [server](../telemetry.mjs) retries once after 429, 502, 503 or 504 within two seconds total. It preserves span IDs and stops on cancellation. A partial acceptance, ambiguous transport failure or permanent error gets no retry. | Send synthetic spans to an isolated collector. Reconcile accepted and dropped spans by trace ID and confirm that payload text stays out of telemetry. |
| E4 · Infrastructure pricing | A quote retains a resource, product filter, currency and price identity. | [FinOps](../src/FinOps.tsx) previews the same driver transition that the studio applies. CSV rows identify the illustrative rate card, units, model rates, service factors and component prices. | Map every component to an effective date, region, SKU and contract. Block incomplete quotes instead of treating missing prices as zero. |
| E5 · Inference allocation | Usage and time-based allocations reconcile to the original spend. Cached prefixes and zero-token intervals need separate treatment. | [The engine](../src/engine.ts) models a complete response hit. The optional live receipt can separately price cached input tokens. These figures have different denominators and stay separate. | Reconcile allocated, idle and unattributed spend to the provider total. Measure GPU time for self-hosted inference. |
| E6 · Agent execution | Each workflow attempt has its own identity, cancellation and bounded retry policy. | The [three-step design flow](../agent.mjs) retains its shared deadline and validates each step. Trace delivery may retry. Billable model calls are never automatically replayed. | Establish idempotency and a maximum spend per design, then test a reviewer timeout without reissuing completed steps. |

## Defects reproduced and corrected

| Original behavior | Correction and regression evidence |
| --- | --- |
| A 100% cache hit rate could earn both model outage badges without a model request. | [Challenges](../src/design.ts) require model demand and a recorded primary failure before fallback credit. [Test](../tests/design.test.ts) covers an outage masked by cache, an unrelated fault and a successful sequence. Existing saved achievements are preserved. |
| A dense hybrid plan could leave its relationship graph detached when the diagram limit removed the retrieval join. The word “publication” could also suppress an identity check. | [Planner](../src/localAgents.ts) connects the embedding step to graph context when no join survives and distinguishes “public” from “publication”. [Tests](../tests/localAgents.test.ts) check the compact graph and identity node. |
| A custom design switching from usage postings to transformation work retained the old quantity in its price preview. | [Browser test](../tests/lab.spec.ts) compares the quoted and applied provider change. The example changes from 0.01 posting units to one transform pass. The old estimate was $6,840.47 and the applied estimate was $6,848.93. Both now use $6,848.93. |
| Missing data could only fail in the synthetic lab. Its expected refusal had no simulation control. | **Reject invalid inputs** simulates application validation. [Tests](../tests/workshops.test.ts) verify authorization precedence, skipped inference, overlapping failures and distinct check denominators. The control defaults to off for repeatability. |
| Rush Hour could credit a reply filter when only incoming messages were inspected. Provisional scores could open the release gate. Some small scenarios could never reach overload with the available slider. | [Coverage tests](../rush-hour/tests/governance.test.ts) and [scenario tests](../rush-hour/tests/scenario-evidence.test.ts) check directional safeguards, a held gate when evidence is insufficient and a headroom exercise when 100× demand still fits. |

## Run a review

1. Open the [incident workshops](field-exercises.md). Choose one case, read its business target and write down what evidence would disprove the design.
2. Use **AI evals → Results by check**. Record each denominator. Keep service errors separate from missing input and review failures.
3. In **Observability**, compare an outage with the same inputs and all other settings fixed. Export **Run JSON**. A repeated static workload cannot measure queue recovery time.
4. In **FinOps**, export all five deployments. Verify the work-unit type before comparing amounts. Use [billing reconciliation](billing-reconciliation.md) for measured provider charges.
5. Run `npm run check` in the root and `npm --prefix rush-hour run check` after installing each lockfile. The tests use local fixtures. They make no production model calls.

# Which evidence should move with a design?

A static portfolio review sampled implementation, configuration, test and document files. The review looked for concrete calls, cost arithmetic, data validation and tests. A call in a file establishes a place to investigate. Checking a declaration, receiving a successful response and seeing a trace are three different forms of evidence. The file references and project identities stay outside this repository.

## Patterns worth carrying forward

| Engineering question | What to verify | Studio implementation | Remaining evidence |
| --- | --- | --- | --- |
| Did the requested plan finish? | A valid graph must exist before designing inputs. A reviewer failure must withhold the draft. | [Agent adapter](../agent.mjs) and [HTTP tests](../tests/agent.test.ts) require validated intermediate outputs, share a deadline and emit a terminal result or failure. | Run the [live smoke check](live-agent.md#verify-an-approved-deployment) against an approved gateway and review the generated design. |
| What did this call cost? | Token measures are separate from unit prices. Cached units may be a subset of total inputs. Delayed invoices may include retries. | [Metering](../telemetry.mjs) reports known usage, estimates and provider amounts separately. [Billing import](billing-reconciliation.md) matches normalized lines by trace. | Verify rate dates and discounts against the actual agreement and check the exported lines for completeness. |
| Did the agent follow the rule? | A model must receive the rule and inputs without the answer key. Averages can hide a missing unsafe class. | [Batch selection](../src/live.ts) samples distinct conditions. The server matches IDs and scores decisions. [Matrix tests](../tests/live-matrix.test.ts) check boundaries, missing values, unseen categories and authorization. | Use independently labeled examples for domain correctness and a representative sample to estimate population error. |
| Can operations find a failed call? | A log entry alone cannot connect an attempt to the correct bill. Check trace propagation and rejected spans. | The [runtime](../telemetry.mjs) propagates trace context. The [browser workflow](../tests/live-workflow.spec.ts) checks parent IDs, cost variance and content exclusions. | Verify ingestion, redaction, access and retention in the actual collector and model gateway. |
| Can a saved experiment be replayed? | A version needs load profile, seed, sample size, evaluation settings, cost assumptions and any original drawing. | The [replay contract](../rush-hour/src/engine/replay.ts) validates a shared format for the UI and command line. [Browser checks](../rush-hour/tests/replay.browser.mjs) cover tab conflicts and reload. | Record the simulator release and rate snapshot with the export. A version label cannot reconstruct a retired pricing catalog. |
| Did a request really get an answer? | A failed cache read cannot answer. A routed request needs one successful answer path and all attempts must consume capacity. | [Engine tests](../rush-hour/tests/engine-regressions.test.ts) cover routing, fallback, quotas, governance and zero requests. | Calibrate failures and queue distributions against authorized service measurements before sizing capacity. |
| Does reduced adoption really lower spending? | Minimum replicas, fixed services and commitments can survive a fall in traffic. | [Finance](../rush-hour/src/engine/finance.ts) reprices periods at the requested volume. Its Monte Carlo estimate interpolates between 101 repriced demand levels. | Inspect exact costs at important tier boundaries. Recheck commitments, effective dates and double counting of staff time. |

## Review procedure

1. Use one synthetic case and retain its baseline JSON, seed and selected deployment. Record a failure injection and the change intended to recover from it.
2. Run both check suites. Compare the same demand, duration, unit prices and inclusion of failed attempts. Different pricing and simulation assumptions can legitimately produce different totals.
3. For an approved server trial, export the design and evaluation receipts separately. Correlate a model request, its gateway trace and its billing lines. Reproduce an invalid reply and collector outage with a test service.
4. Assign an owner to each remaining evidence item. Mark controls unverified when the supporting payload or operational proof is unavailable. Treat hosting approval, model quality, service reliability and price reconciliation as distinct decisions.

The [open-source assessment](open-source-assessment.md) describes nine complementary implementations, their terms and independent validation exercises. No third-party implementation was imported in this review.

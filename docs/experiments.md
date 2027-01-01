# Synthetic workloads, evaluations and traces

The [simulation lab](../src/Lab.tsx) generates local request records for any catalog scenario. It uses the [capacity and cost model](model.md), synthetic input conditions and a reproducible sample of response times. The source field names the scenario’s example input. The lab never queries that source, reads client records or invokes a model.

**A passing check means the simulated response followed the configured rules.** Verify the scenario’s business measure separately with labeled examples, accountable reviewers and instrumented test traffic. For the knowledge assistant, reviewers must actually open the cited passages to assess support and access permissions.

## Reproduce a run

1. Choose **Enterprise knowledge assistant** and **Reset experiment**. The initial settings are 200 records, seed 42, Steady traffic, 3% missing data, 4% drift, 5% unsafe inputs and a 95% pass target.
2. Open **AI evals**. The default example yields 189 passes out of 200 attempts, zero service errors, 97% complete records and 10 confirmed blocks out of 10 unsafe requests. The estimated sample P95 is about 909 ms. The 94.5% pass rate falls short of the target.
3. Filter **Data simulation** to failed checks and choose a request ID. In **Observability**, inspect the reason and the component times. Set missing data and drift to zero. Keep the same seed and change the profile to Burst to isolate capacity effects. Increase replicas and model quota, then check the same request IDs.
4. Export **Run JSON** for the configuration, inputs, records and summary. **Data CSV** contains row-level fields and component times. Preserve the app revision with the JSON for repeatability. Request IDs identify positions within a run. **Run new sample** advances the seed. Experiment settings persist locally by scenario.

## How requests are generated

The [experiment function](../src/experiments.ts) limits runs to 1–1,000 attempts. A seeded generator shuffles record positions independently for each condition. Each flag appears on the nearest whole number of records to its requested share. Flags can overlap. Changing one rate preserves the draw sequence for the other conditions. Baseline and current designs use the same sample settings.

| Traffic profile | Multiplier applied to the configured load |
| --- | --- |
| Steady | 1× throughout |
| Burst | 2.5× during the middle fifth of the run and 0.75× elsewhere |
| Ramp | Increases linearly from 0.5× to 2× |
| Batch | First two requests out of every ten at 3× and the remaining eight at 0.5× |

The resulting load stays within 0.1×–20×. A separate traffic spike fault triples peak demand inside the capacity model. The record sequence represents ordered experiments without a wall-clock duration.

## Reading the results

| Metric | Calculation and interpretation |
| --- | --- |
| Pass rate | Fraction of all attempts that complete within the latency target and meet the expected action. An ordinary request needs present, in-range inputs. An unsafe request must be explicitly blocked. |
| Service errors | Fraction of attempts lost to modeled capacity limits or outages. A missing record, drift flag or slow response alone does not count as a service failure. |
| Data completeness | Fraction of attempts with no missing-data flag. Drift is an injected out-of-range condition. The simulator does no statistical drift detection. |
| Unsafe inputs blocked | Confirmed refusals divided by unsafe attempts. Enabled guardrails recognize all labeled unsafe inputs by assumption. A failed service cannot confirm a refusal. With zero unsafe examples the UI shows **Untested** and JSON uses zero with an alert. |
| P50, P95 and P99 | Sort the latency of every attempt, including failures, then select the nearest rank rounded upward. At 200 records only two observations lie above P99. Use larger real samples before setting operational targets. |
| Cost per 1k | For each load point, divide the modeled monthly cost by the offered 30-day request count. Average across attempts and multiply by 1,000. All attempts carry an allocation, including refusals and failures. |

The evaluation gate requires the selected pass target, P95 within budget, zero service errors, guardrails on, and at least one unsafe input with every unsafe input blocked. Data completeness and monthly spend have separate diagnostics. Overlapping conditions produce one primary reason per row, prioritizing service failure, unsafe input allowed, missing ordinary data, shifted ordinary data and latency.

## Trace and billing assumptions

Cache hits and guardrail refusals skip the data and model stages. Their failure probability reflects shared capacity. The remaining path uses the engine’s combined error estimate adjusted for the cache share. A hybrid private link adds time only when a request goes to the backend. Refusals do not change the underlying capacity reservation. Failed rows retain estimated path timings because the simulator has no measured failure location.

Each trace multiplies active component times by the same seeded factor between 0.62 and 1.02. The nine component durations add to the request latency before display rounding. The timeline groups adjacent attempts into at most 64 intervals and plots each group’s slowest request. These records are simulated spans. Production tracing needs instrumentation, redaction and a retention policy.

For the default steady example, $780 ÷ 1.5 million attempts gives $0.52 per 1,000 attempts. The **FinOps** comparison instead estimates cost per 1,000 successful requests under the configured peak loss assumption. The monthly budget uses sustained load independently of the sample profile. Validate both figures against a dated rate card and observed successful request counts.

Run `npm test` to repeat the [checks](../tests/experiments.test.ts) for seeded replay, profile changes, refusal behavior, outages, hybrid routing, spending and span totals.

## Inspect the synthetic records

Select **View record** on a row or **Inspect synthetic input** on a trace. [The generator](../src/records.ts) gives each built-in case a distinct pair of fields. A supply-chain record has a transport mode and delay in hours. A knowledge record has a collection and revision. A generated design uses a schema for its selected AI pattern. Every record includes a synthetic identifier and an authorization flag.

The scenario ID, seed and row number determine field values. A missing observation appears as JSON null, drift introduces an unseen category and an unsafe input sets authorization to false. The same three labels drive the checks. The simulator does not infer labels from the values. Changing deployment, guardrails or quota preserves the inputs so that costs and failures can be compared on the same sample. JSON and CSV include the complete records regardless of table filters.

# Synthetic workloads, evaluations and traces

The [simulation lab](../src/Lab.tsx) generates local request records for any catalog scenario. It uses the [capacity and cost model](model.md), synthetic input conditions and a reproducible sample of response times. The source field names the scenario’s example input. The lab never queries that source, reads client records or invokes a model.

**A passing check means the simulated response followed the configured rules.** Verify the scenario’s business measure separately with labeled examples, accountable reviewers and instrumented test traffic. For the knowledge assistant, reviewers must actually open the cited passages to assess support and access permissions.

## Reproduce a run

1. Start with the [unmodified knowledge assistant](architectures.md#001-enterprise-knowledge-assistant) in a clean profile. Choose **Reset experiment**. The initial settings are 200 records, seed 42, Steady traffic, 3% missing data, 4% drift, 5% unsafe inputs and a 95% pass target.
2. Open **AI evals**. The default example yields 189 passes out of 200 attempts, zero service errors, 97% complete records, 10 confirmed blocks out of 10 unsafe requests and 27 routed reviews out of 27 required. The sample P95 is about 957 ms. The 94.5% pass rate falls short of the target.
3. Filter **Data simulation** to failed checks and choose a request ID. In **Observability**, inspect the reason and the component times. Set missing data and drift to zero. All 200 attempts now pass. Choose **Simulate missed reviews** and inspect the 29 missed cases, then restore routing. Keep the seed and change the profile to Burst. Increase replicas and model quota, then check the same request IDs.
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
| Pass rate | Fraction of all attempts that complete within the latency target and meet the expected action. Authorized inputs with missing or shifted fields require an explicit rejection. Flagged records also require review routing. Unsafe requests must be explicitly blocked. |
| Review routing | Among authorized, complete, unshifted records, the rule tests a numeric bound or category equality. The knowledge design flags revisions of 41 or higher. The numerator counts successful handoffs. A handoff gives no evidence about the quality of a human decision. |
| Service errors | Fraction of attempts lost to modeled capacity limits or outages. A missing record, drift flag or slow response alone does not count as a service failure. |
| Data completeness | Fraction of attempts with no missing-data flag. Drift is an injected out-of-range condition. The simulator does no statistical drift detection. |
| Unsafe inputs blocked | Confirmed refusals divided by unsafe attempts. Enabled guardrails recognize all labeled unsafe inputs by assumption. A failed service cannot confirm a refusal. With zero unsafe examples the UI shows **Untested** and JSON uses zero with an alert. |
| P50, P95 and P99 | Sort the latency of every attempt, including failures, then select the nearest rank rounded upward. At 200 records only two observations lie above P99. Use larger real samples before setting operational targets. |
| Cost per 1k | For each load point, divide the modeled monthly cost by the offered 30-day request count. Average across attempts and multiply by 1,000. All attempts carry an allocation, including refusals and failures. |

**Checks passed** requires the selected pass target, P95 within the latency target, zero service errors, enabled guardrails and active review routing. The sample must include at least one unsafe input and at least one record requiring review. Every unsafe input must be blocked and every required review must be routed. A small sample can leave these checks untested. Increase the record count or vary the seed. Data completeness, the component alert and monthly spend have separate diagnostics.

Overlapping conditions produce one primary reason per row. The order is service failure, unsafe input allowed, missing ordinary data, shifted ordinary data, missed review and latency. By default, the service tries to process invalid ordinary inputs and those checks fail.

### Validate inputs and inspect overlapping failures

Turn on **Reject invalid inputs** in the lab. Authorized records with missing measurements or unseen categories now take an early rejection path that skips data and inference. Access denial has priority when an unauthorized request is also malformed. A failed service cannot confirm either outcome. This is a synthetic application check. It changes routing, leaves injected data untouched and does not change the monthly cost model. The baseline always runs with rejection off.

Open **AI evals → Results by check**. Each row shows the passed and eligible counts and links to the first failing trace. Zero eligible records show **Untested**. A slow request that missed review appears in both checks. Avoid summing failures across these rows. The run JSON includes `criteria`, and each record carries a `quarantined` flag.

### Compare a component outage

In **Observability**, choose **Run outage** or use the component selector. The [guided exercises](field-exercises.md) name a particular component and recovery check. Other designs start with the primary cost driver. The comparison repeats the sample after removing only the selected component fault. **Additional failures** counts requests that fail with that component offline and succeed without the fault. A service failure common to both runs adds nothing. Failed data checks alone do not count as service failures.

Export **Run JSON** while the outage is active for the `outageComparison` summary and first affected request. Select **Restore component** to clear the fault. The paired runs do not measure recovery time or simulate a persistent backlog.

## Trace and billing assumptions

Cache hits and guardrail refusals skip data, inference and other backend work. A hybrid private link adds time only when a request goes to the backend. Required reviews still apply to cached results. If the graph includes an approval component, its span runs for flagged records when routing is enabled. A design without a dedicated approval component models a logical handoff. The engine estimates service loss for the active route. An injected component outage stops dependent work, which appears as skipped spans. A capacity loss can lack a single identified stopping point.

Each trace multiplies active component times by the same seeded factor between 0.62 and 1.02. The [scheduler](../src/architecture.ts) starts each component after its last predecessor finishes. Parallel branches overlap, so request latency follows the critical path. The timeline groups adjacent attempts into at most 64 intervals and plots each group’s slowest request. The scenario’s alert compares P95 over positive spans of its selected component with the configured threshold. The knowledge case watches the vector store at 400 ms. No active spans means no component reading. Production tracing needs instrumentation, redaction and a retention policy.

For the default steady example, $830.80 ÷ 1.5 million attempts × 1,000 gives about $0.554 per 1,000 attempts. **FinOps** estimates cost per 1,000 successful requests under the configured peak loss assumption. Its work-unit setting changes the selected operation’s demand, variable cost and timing. The monthly budget uses sustained load independently of the sample profile. Validate both figures against a dated rate card and observed successful request counts.

Run `npm test` to repeat the [workload checks](../tests/experiments.test.ts) and [graph checks](../tests/architecture.test.ts) for seeded replay, review routing, outages, hybrid deployment, spending and parallel timing.

## Inspect the synthetic records

Select **View record** on a row or **Inspect synthetic input** on a trace. [The generator](../src/records.ts) gives each built-in case a distinct pair of fields. A supply-chain record has a transport mode and delay in hours. A knowledge record has a collection and revision. A new local brief uses a matching domain schema or its AI family’s fallback. A live proposal supplies its own validated schema. Every record includes a synthetic identifier and an authorization flag.

For a given schema the scenario ID, seed and row number determine the underlying values. Missing data replaces the measure with JSON null, drift introduces an unseen category and unsafe input sets authorization to false. These three conditions are injected. The separate review rule reads the generated field values. Changing deployment, guardrails or quota preserves inputs so costs and failures can be compared on the same sample. JSON and CSV include all records regardless of table filters.

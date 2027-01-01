# Open-source options for validating AI designs

**Start with a repeatable failure exercise and an independent evaluation set.** Both work with synthetic data and existing exports. They can reveal mistakes in design decisions before the team spends money on infrastructure. Add price reconciliation when there is a reviewed infrastructure plan, and measured traces when there is a running prototype.

The [follow-up engineering review](engineering-review.md) compares six implementations with current studio behavior and links to regression tests.

## What the review established

We examined nine public implementations at their default-branch revisions on 1 January 2027. The sample covered 71 files, including 12 license or asset notices and 21 automated test files. We traced selected code paths and read the assertions in eight candidates. The inference simulator had profiling benchmarks and a lint workflow. We found no conventional test suite in its file inventory.

This was a static review. We did not run upstream code, benchmark throughput, verify a hosted service or audit the complete dependency trees. None of these nine candidates is integrated into either application. The readiness labels below indicate which experiment the evidence supports. They give no production approval. The two browser simulators overlap most closely with the workshop experience. The other seven address narrower engineering questions.

**Forma** derives a dependency graph, a cost estimate and a reproducible synthetic sample. **Rush Hour** follows individual requests through queues, capacity limits, retries and faults. These methods answer different questions. Compare the direction of a change under matched conditions and keep each engine’s raw result.

| Capability | Forma starting point | Rush Hour starting point | Recommended first step |
| --- | --- | --- | --- |
| 1. Fault replay | Component outages, seeded traces | Timed faults, retries, queues | Compare a synthetic replay |
| 2. Incident lessons | Challenges and review notes | On-call exercises and recovery plans | Pilot a workshop exercise |
| 3. Inference scheduling | Token rates and quota | Model service times and waiting | Wait for hardware profiles |
| 4. Graph editing | Dependency validation and layout | Custom drawing and replay | Prototype only for editing needs |
| 5. Executable workflows | Design proposal and review rule | Action steps and safeguards | Require an isolated runtime |
| 6. Infrastructure estimates | Monthly component breakdown | Starter infrastructure and bill | Compare reviewed files |
| 7. Model spending | Token estimate and optional design calls | Calls, retries and unit economics | Require metered requests |
| 8. Distributed traces | Critical paths and component alerts | Wait time, work and outcomes | Test synthetic trace conversion |
| 9. Answer evaluation | Input conditions and expected routing | Test templates and confidence intervals | Pilot held-out cases |

## Implementation findings and proposed tests

### 1. Replay a failure under load

The simulator processes events from a time-ordered heap. It limits how many events one advance can process. At the same timestamp, due work precedes the scheduled fault. A compact topology format preserves a seed and fault schedule and can remap links during decoding. Tests check old encodings, equal-time ordering, slowdown versus waiting, and the onset of retry overload across seeds.

**Approach.** Record a neutral schedule with time from start, logical component, fault, magnitude and recovery. Use the same duration, arrival pattern and retry limit in the request simulator. In Forma, compare steady windows before, during and after the fault. Those windows cannot reproduce a queue that survives the incident.

**Acceptance.** Replay each engine twice with its own fixed seed. Require stable outcomes within that engine, unchanged event order on import and an accounting of all attempts. Include two faults at the same time. Check the point of saturation, recovery time and excess attempts. Equal seeds across engines do not guarantee equal arrivals.

### 2. Teach diagnosis through incident drills

The teaching application separates allowed changes to a design from numeric goals evaluated on a run. It measures recovery relative to the end of a spike and can report failures by originating component. Its incident lesson tests check eight unique exercise references. Separate behavioral tests vary retry budgets and observe the burst. A logarithmic histogram approximates tail percentiles.

**Approach.** Write an original exercise with an initial symptom, hidden fault, allowable changes, measurable recovery criterion and explanation. Let participants predict the cause using Forma’s traces, then test a fix in Rush Hour. Store the hypothesis separately from the result.

**Acceptance.** Give two groups the same timeout incident. A valid fix must restore successful throughput, keep required controls and stay within budget. Reject a fix that merely suppresses calls. Allow for percentile rounding. Require the participant to identify one observation that would disprove their diagnosis.

### 3. Calibrate inference on specific hardware

The inference simulator reads arrival times and input and output lengths. It scales lengths and time separately, caps token totals, fits execution-time predictors from profiles and advances a scheduler through discrete events. Per-request metrics distinguish execution, scheduling delay and preemption. The command-line entry point sets seeds. Profiling utilities exercise hardware communication. We found no regression evidence establishing accuracy for the proposed workload.

**Approach.** Use an isolated offline job only when the proposed deployment controls hardware and batching. Supply synthetic length distributions and matching hardware profiles. Record the fraction of traces changed by token caps. Compare the resulting service-time curve with Forma’s model estimate and Rush Hour’s model service time. Exclude scheduler waiting from service time if the receiving engine already adds a queue.

**Acceptance.** Hold back short, long and bursty requests from calibration. Compare measured throughput and P95 by group at three load levels. Agree on an error tolerance before testing. Retain the existing assumption with an uncertainty note for unsupported hardware or an opaque hosted endpoint.

### 4. Edit a graph without changing its meaning

The diagram library queues node and edge updates and exports shallow copies with viewport coordinates. Connection checks include source and target ports. Tests reject endpoints missing from a proposed connection and suppress duplicates. Browser tests exercise lost key releases during keyboard interaction. The editor cannot decide whether a valid visual connection is a valid AI dependency.

**Approach.** Keep visual position, zoom and selection separate from executable design data. Validate edited dependencies through Forma’s blueprint rules. Preserve Rush Hour’s probabilities, multiplicity, deferred work and side-effect indicators. Reject conversions that silently discard these fields. Deep-copy nested design data when saving a version.

**Acceptance.** Move, zoom, save, reload and undo using pointer and keyboard. Costs, routes and seeded results must remain stable after layout-only changes. Test cycles, duplicate edges, an unreachable model and a missing starting point. Make unsupported edits explicit before applying them.

### 5. Exercise a reviewed workflow

The workflow runtime resolves a stored flow, authorizes the caller and separates synchronous, streaming and background execution. A flow that can pause for human review requires a durable background job. Job metadata and outputs can persist. Tests cover refusal of incompatible modes before any branch runs, suspended background work, caller isolation under configured modes, cancellation and sanitized admission errors.

**Approach.** Start with one manually approved, read-only workflow in an isolated environment. Map only known component roles to predefined steps. Submit synthetic inputs to the stored version. Neither a generated graph nor a drawing should grant execution privileges. Keep workflow credentials out of both browsers. Return job state and permitted output fields to a separate comparison report.

**Acceptance.** Test approval, denial, expiry, duplicate submission and cancellation. Confirm a second user cannot read or resume the first user’s job. Verify that no consequential step starts before approval and that retrying a completed job produces no duplicate action. Inspect persisted input, logs and deletion behavior.

### 6. Reconcile infrastructure costs

The estimator compares a current infrastructure definition or machine-readable plan with a baseline. It matches resources and cost components, calculates signed quantity and monetary differences, and emits structured totals with currency. The summary can distinguish unsupported resources from resources with missing prices. Pricing uses a separate service and cache. Tests cover component matching, missing decimal values and pricing requests.

**Approach.** Review the starter infrastructure from Rush Hour before producing a plan. Run the estimator in a separate restricted build. Map each resource to one bill category. Compare the result with Forma’s fixed and variable service charges and Rush Hour’s itemized estimate. Preserve the original estimate alongside the replacement lines. Record currency, region, rate date, time basis and usage assumptions.

**Acceptance.** Add a replica, remove a component and include an unpriced resource. Reconcile each change once. An unknown rate must remain visible. Exclude overlapping token charges from infrastructure totals. Check hourly conversions explicitly because a 30-day window contains 720 hours and some estimates assume 730.

### 7. Compare forecast and metered model spend

The gateway has a budget reservation step and a separate cost finalization step. A lock protects finalization from duplicate callbacks. The implementation can include guardrail charges, allowances and customer margins. Tests exercise duplicate finalization, cache hits, interrupted counter updates and reporting permissions. A customer charge and a provider invoice can differ even for the same request.

**Approach.** Import aggregated usage from a dedicated test account. Keep design-generation calls in a separate cost center from simulated end-user traffic. Group by period, model version, request class and billing unit. Reconcile input, output, cached usage, retries and standby fees against both forecasts. Preserve provider cost and adjusted charge independently.

**Acceptance.** Exercise a hit, retry, failed call and duplicate callback with known prices. Confirm a reservation cannot become a second settled charge. Compare authorized team totals against a controlled invoice. Hold unexplained differences for investigation before changing the workshop rate card.

### 8. Check the critical path against measured traces

The tracing implementation authenticates ingestion by project and decodes compressed and structured trace batches. It validates span identifiers before processing. One malformed span can cause rejection of a whole batch. The processor extracts parent relationships and usage data. Tests cover malformed exports, empty batches, typed metadata and preservation of large numeric identifiers.

**Approach.** First translate only invented traces. Preserve Forma’s dependency joins and Rush Hour’s separate wait and service intervals. Where a span has multiple prerequisites, record the additional dependencies as links. Tag each dataset as simulated or measured and keep them in separate projects. Allow only approved timing, component and outcome fields. Omit inputs, model responses and credentials.

**Acceptance.** Round-trip a parallel branch, retry, skipped step and late response. Verify trace counts, units, parent relationships and critical-path duration. Submit one malformed batch and confirm a visible rejection with no silent data loss. Compare P95 on matching populations and retain the sample count.

### 9. Check whether a cheaper model preserves quality

The evaluator can run configured providers or consume saved model outputs. It combines weighted assertions and named metrics. A zero-weight subgroup can fail while the overall score remains high. The latency assertion requires an uncached timing measurement. Cost checks require valid provider cost data. Tests cover nested failures, zero-weight costs, grading thresholds and claim attribution to retrieved passages.

**Approach.** Populate Rush Hour’s test templates with synthetic questions, expected answers, forbidden claims and group labels. Use Forma’s review and blocking conditions for separate routing checks. Start with saved outputs from two model versions. Assess correctness and citation support independently of routing. Reserve a held-out group and have a domain reviewer adjudicate disputed scores.

**Acceptance.** Include obsolete sources, absent evidence, restricted documents and a request requiring human review. Report each group’s sample size, failures and uncertainty. A single unauthorized disclosure blocks progression regardless of the aggregate score. Measure latency with fresh requests only after an approved endpoint and cost limit exist.

## A pilot that connects the findings

Use a fictional procurement assistant handling **10,000 questions per day**. At 1,200 input and 200 output tokens per question over 30 days, the baseline is 360 million input and 60 million output tokens. A second pass on 15% of requests adds 54 million input and 9 million output tokens if lengths stay the same. Compare the two routes under identical traffic. Keep approval time, retrieval, retries and cache assumptions explicit.

| Owner | Evidence to collect | Decision |
| --- | --- | --- |
| Architect and reliability lead | Versioned design, workload, seed, timed outage, retry policy, throughput and P95 before and after a fix | Reject a change that shifts failures downstream or bypasses approval. |
| Domain reviewer | Labeled test set, group results, unsafe disclosures, missed reviews and disputed cases | Require evidence for each mandatory outcome before considering aggregate quality. |
| Finance lead | Matched resource lines, token categories, cost per successful answer, excluded items and rate dates | Reconcile the cost difference and resolve missing rates before funding. |
| Platform and privacy leads | Authorized destinations, retained fields, isolation tests, deletion evidence and rollback owner | Permit a connected trial only after access, logging and spend controls are verified. |

Keep comparison artifacts outside the application initially. Each report should identify the design revision, run, engine version, origin of evidence, units, sampling window, request count, exclusions and reviewer. Tie a new result to a new revision. Preserve the old report so reviewers can reproduce the original decision.

## License and adoption limits

The two simulators, inference simulator, diagram library, workflow runtime and evaluator have MIT terms at the reviewed root. One simulator’s bundled font has separate terms. The infrastructure command-line tool uses Apache-2.0. Its hosted pricing and service terms need separate review. The spending and tracing candidates have MIT-licensed cores with separately licensed enterprise directories. Confirm the required feature set and deployment rights before procurement.

Before redistribution, pin the exact release and review dependencies, model terms, assets, applicable notices and any obligations for modified files. The nine root licenses alone cannot establish permission to redistribute a complete hosted offering. No third-party implementation, branding or asset was imported for this assessment.

# How the simulator calculates estimates

**Use the results to compare design options under the same assumptions.** The engine runs deterministic arithmetic locally. It generates no traffic, calls no models and retrieves no live prices. All capacity limits, rates, provider differences and timing constants are illustrative. Confirm regional model availability, rate cards, applicable discounts, service quotas and measured latency before a deployment decision.

The implementation lives in [engine.ts](../src/engine.ts). [Regression tests](../tests/engine.test.ts) check the worked example, failure behavior and catalog coverage. Run `npm test` from the project root.

## Worked example

The enterprise knowledge assistant starts with 10,000 users, five requests each per day, 1× sustained load and an 18× peak factor. Two replicas and one model quota unit serve the nominal workload.

| Calculation | Result |
| --- | --- |
| Daily demand | 10,000 × 5 × 1 = 50,000 requests |
| Monthly demand | 50,000 × 30 = 1.5 million requests |
| Offered peak | 50,000 × 18 ÷ 86,400 ≈ 10.42 requests per second |
| Calls after a 20% response cache hit rate | 1.5 million × 0.8 = 1.2 million model calls per month |
| Peak model traffic | 50,000 × 18 ÷ 86,400 × 0.8 × (1,200 + 240) × 60 = 720,000 tokens per minute |
| Peak quota utilization | 720,000 ÷ 1,200,000 = 60% |
| Input cost | 1,440 million tokens × $0.15 per million = $216 |
| Output cost | 288 million tokens × $0.60 per million = $172.80 |
| Monthly estimate | $388.80 inference + $391.20 services = **$780** |

With a 3× peak spike, offered demand reaches 31.25 requests per second. Model utilization reaches 180% and the application reaches 156.25%. About 43% of requests would be lost under the admission rule below. A 3× quota and four replicas restore capacity. Sustaining 3× demand all month increases the estimated bill. A temporary spike alone leaves monthly demand unchanged.

## Workload assumptions

Each row defines what one uncached request does. Initial replica and quota counts independently target at most 70% utilization, rounded up to whole units and limited to 128 replicas and 64 quota units. The settings remain fixed when the user changes load. ML uses predictions. Other families use input and output tokens **per call**.

| Family | Calls | Data reads | Input | Output | Peak factor | Cache hits |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| RAG | 1 | 2 | 1,200 | 240 | 18× | 20% |
| Agents | 2 | 3 | 1,600 | 240 | 18× | 0% |
| ML | 1 | 1 | — | — | 9× | 0% |
| Multimodal | 1 | 2 | 2,400 | 140 | 12× | 0% |
| Platform | 1 | 2 | 750 | 100 | 12× | 0% |
| Generative AI | 1 | 1 | 1,800 | 700 | 15× | 5% |

Token scenarios start with GPT-4o mini. The ML default is XGBoost with two specialized starting points. The card scoring example uses LightGBM to meet its tight timing target, and the local visual inspection example uses MobileNetV3. Changing models requires fresh quality and compatibility checks.

The cache represents complete, reusable results. It bypasses reads and inference only. Authorization, application handling, enabled guardrails and audit still run. A real cache must check identity, entitlement, tenant, source revision and model version. Exclude sensitive or side-effecting actions. A 100% hit rate is useful only as a boundary test.

## Component rates and limits

Let **U** be daily users times sustained load, **V** be millions of incoming requests in 30 days, **R** be replicas, **M** be the uncached fraction and **D** be reads per miss. Capacity scales as a linked service bundle so the workshop has one replica control. The client row represents the ingress connection budget. The monitor row represents synchronous audit admission.

| Component | Monthly service USD | Capacity per replica | Base delay per request |
| --- | ---: | ---: | ---: |
| Client | 0 | 110 requests/s | 30 ms |
| Gateway | 35 + 3V | 50 requests/s | 15 ms |
| Identity | 15 + 0.001U | 75 requests/s | 12 ms |
| Application | 84R | 10 requests/s | 35 ms |
| Guardrails when enabled | 18V | 22 requests/s | 28 ms |
| Data | 25R + 8VMD | 18 reads/s | 20 ms per read |
| Monitoring | 12R + 5V | 55 events/s | 6 ms |
| Cache when configured | 14R + 2V | 65 requests/s | 4 ms |

Service costs and the optional $95 standby fee use synthetic factors of 1.00 for Azure, 1.04 for AWS and 0.96 for GCP. These deliberately small differences demonstrate sensitivity to negotiated terms. They carry no claim about relative supplier pricing. Line items are rounded to cents before summing.

Model unit prices and base times are listed in the exported `models` array. Token model cost is V × M × calls × (input tokens × input rate + output tokens × output rate). ML cost is V × M × predictions per request × prediction rate. The ML input rate field stores USD per million predictions and token controls have no effect. Each quota unit provides 1,200,000 total tokens per minute or 24 predictions per second. A quota change has no reservation charge here. Verify actual provisioned throughput fees separately.

## Capacity, errors and timing

1. **Offered demand** equals U × requests per user × peak factor ÷ 86,400 in requests per second. Model and data demand scale by misses and calls or reads. Model token demand also multiplies by tokens per call and 60 seconds per minute. The displayed rate includes requests that would be dropped.
2. **Utilization** equals demand divided by capacity. The highest ratio identifies the bottleneck. Values above 100% show unsatisfied demand. Equal ratios resolve in component order.
3. **Admission** uses the highest utilization ratio along each path. At or below capacity the entire path succeeds. Above capacity the served fraction is the reciprocal of the ratio. Cache hits use shared services only. Misses include data and model. Weight the two loss fractions by their traffic shares to obtain the total error percentage. This counts each request once. Estimated successful throughput is offered demand × (1 − error percentage ÷ 100).
4. **P95 proxy** assumes two fixed response times. Hits are faster. Until the hit share reaches 95%, the 95th percentile falls on the miss path. At 95% hits or above it falls on the hit path. Each active stage contributes its base delay multiplied by `1 + 0.1 × min(10, u / max(0.1, 1 − u))`, where u is the utilization ratio. This caps the delay factor at 2×. A token call scales its base time by `0.3 + 0.1 × input / 1200 + 0.6 × output / 240`. Multiple calls execute serially. ML assumes a colocated path with non-model delays scaled to 15% of the table. The proxy cannot establish actual tail latency or a p99 objective.
5. **Health** requires utilization below 100%, zero modeled errors, an estimate within both configured targets and enabled guardrails. Exactly 100% leaves no headroom even when all modeled traffic succeeds. Recorded review evidence, responsible AI checks and real service approval are separate decisions.

## Failure experiments

| Setting | Effect | Suggested check |
| --- | --- | --- |
| Traffic spike | Triples peak demand only | Add both quota and replicas where each is constrained. |
| Slow database | Divides read capacity by five and multiplies read time by five | Restore the data service and compare against adding replicas. |
| Model outage | Unprotected misses fail with a 3,000 ms timeout. Available model capacity reads zero and utilization is marked at least 100% when there is demand. | Enable standby. It supplies the original quota and adds 100 ms on the affected path. |
| Cache offline | Configured cache calls bypass to the backend after a nominal 12 ms delay. Provisioned cache charges remain. | Confirm increased token and read costs. With caching disabled this fault has no effect. |

The monthly estimate budgets for all offered requests even if peak admission fails. It does not discount failed work. A cache outage changes the assumed hit rate throughout the costing period. For partial-month faults, price the two periods separately and prorate their totals.

## Limits and calibration

Family profiles approximate the online serving path. The calculation omits queue dynamics, retries, batching, cold starts, provider-specific token accounting, GPU utilization, model training, media processing, network egress, storage growth, migrations, staffing and taxes. Specialized scenarios such as retraining and fleet operation require separate lifecycle estimates. Staff review time, output quality and regulatory compliance cannot be inferred from capacity.

For a pilot, use redacted traffic distributions and measured component timings. Compare predicted and measured demand, completion rate, tail latency and cost per successful task at equal load. Record the price date, region, contract tier, model version, benchmark window and remaining deviations. Repeat after each material change.

## Cloud agnostic and hybrid choices

All five deployment choices use the same underlying demand and inference rates. The [component map](../src/design.ts) changes the example services and boundary guidance. Model names describe a billing profile. Confirm regional hosting, residency and portability with suppliers.

- **Cloud agnostic** adds a flat $45 per 30 days and 4 ms at the application layer, representing the assumed cost of a portable runtime.
- **Hybrid** adds a private gateway assumption of $125 per 30 days plus $30 per million uncached requests. A backend call adds 24 ms to gateway time. Cache hits and confirmed refusals in the lab avoid this link delay. The example assumes that access control, original records and cache remain on the private side.
- In the default knowledge case, 1.2 million monthly cache misses add $36 in variable link cost. The resulting hybrid estimate is $941 against the $780 Azure baseline. The cloud agnostic estimate is $825.

[FinOps](../src/FinOps.tsx) divides the 30-day bill by offered requests adjusted for estimated peak loss and multiplies by 1,000. If every request fails, the cost per success is undefined. This stress assumption can overstate loss over the entire month. The [lab sample](experiments.md) separately allocates cost across all attempts.

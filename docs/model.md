# How the simulator calculates estimates

**Use the results to compare design options under the same assumptions.** The engine runs deterministic arithmetic locally. It generates no traffic, calls no models and retrieves no live prices. All capacity limits, rates, provider differences and timing constants are illustrative. Confirm regional model availability, rate cards, applicable discounts, service quotas and measured latency before a deployment decision.

The [engine](../src/engine.ts) prices a [dependency graph](../src/architecture.ts) assembled from [local rules](../src/localAgents.ts) or a validated [live proposal](live-agent.md). Each component has a role, example service, capacity, delay and cost. The [inventory](architectures.md) lists every catalog baseline. Run `npm test` for the [estimate checks](../tests/engine.test.ts) and [graph checks](../tests/architecture.test.ts).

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
| Common services | $39.50 gateway + $25 identity + $31 cache + $69.20 data + $168 application + $27 guardrails + $31.50 monitoring = $391.20 |
| Specialist services | $5.50 ingestion + $12.80 embedding + $11 vector queries + $8.40 search + $9.60 reranking + $3.50 delivery = $50.80 |
| Monthly estimate | $388.80 inference + $391.20 common services + $50.80 specialist services = **$830.80** |
| Modeled P95 | **962.83 ms** over the longest path through the [15-component design](architectures.md#001-enterprise-knowledge-assistant) |

With a 3× peak spike, offered demand reaches 31.25 requests per second. Model utilization reaches 180% and the application reaches 156.25%. About 42.76% of requests would be lost under the admission rule below. The temporary spike leaves monthly demand unchanged. Setting sustained load to 3× instead raises the bill to $1,784.40. At that sustained load, a 3× quota and four replicas restore zero modeled errors for $2,088.40.

## Workload assumptions

Each row defines what one uncached request does. Starting counts target at most 70% utilization for the application, data and model, rounded up to whole units and limited to 128 replicas and 64 quota units. The settings remain fixed when the user changes load. ML uses predictions. Other families use input and output tokens **per call**.

| Family | Calls | Data reads | Input | Output | Peak factor | Cache hits |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| RAG | 1 | 2 | 1,200 | 240 | 18× | 20% |
| Agents | 2 | 3 | 1,600 | 240 | 18× | 0% |
| ML | 1 | 1 | — | — | 9× | 0% |
| Multimodal | 1 | 2 | 2,400 | 140 | 12× | 0% |
| Platform | 1 | 2 | 750 | 100 | 12× | 0% |
| Generative AI | 1 | 1 | 1,800 | 700 | 15× | 5% |

Token scenarios start with GPT-4o mini. The ML default is XGBoost with two specialized starting points. The card scoring example uses LightGBM to meet its tight timing target, and the local visual inspection example uses MobileNetV3. Changing models requires fresh quality and compatibility checks.

The cache represents complete, reusable results. Hits bypass reads, inference and specialist backend work such as embedding and ranking. Shared services still run. A required review remains necessary on a cache hit. A real cache must check identity, entitlement, tenant, source revision and model version. Exclude sensitive or side-effecting actions. A 100% hit rate is useful only as a boundary test.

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

Only components in the active graph contribute charges. A local plan can change shape when workload, latency, budget, deployment or failover settings change. For example, a tighter cost target can add a usage ledger. Inspect both graphs before attributing a cost difference to a single rate.

### Audit a FinOps export

The **Export CSV** action in FinOps writes one row per deployment for a 30-day period. The `workshop-usd-v1` rate card identifies synthetic USD assumptions from the [model rates and provider factors](../src/engine.ts) and [specialist rates](../src/architecture.ts). It has no supplier, region or effective market date. Keep the CSV with its design and application revision. Change the rate card identifier when those assumptions change.

- Token models provide separate input and output USD rates per million tokens. ML rows provide USD per million predictions. A blank rate is inapplicable. A zero rate is a numeric assumption.
- `driver_node` identifies the specialist column to check. Multiply `monthly_units` by `driver_usd_per_million_units`, divide by one million, add `driver_fixed_usd_30d` and round to cents. Both rates already include the deployment factor. The result is already part of `monthly_usd`.
- `driver_units_source` distinguishes a local plan, a generated plan and a manual override. A quote keeps a manual quantity only if its driver remains the same. For example, a ledger posting quantity cannot specify the number of transformation passes when the destination plan drops the ledger.

### Specialist services

The [operations table](../src/architecture.ts) assigns each specialist a fixed price per replica, a variable price per million work units, a unit capacity per second and a base delay. Its monthly bill is the provider factor times **(fixed price × R + variable price × V × eligible fraction × work units per request)**. The applicable traffic share is all requests for shared services and uncached requests for backend services.

When an approval component is present, its eligible fraction follows the review rule under uniformly distributed clean inputs, including cache hits. For example, a condition matching one of four categories sends 25% of requests for review. Skipping review removes its variable work. Fixed capacity still costs money. The [lab](experiments.md) counts actual flagged examples in its synthetic sample.

FinOps exposes one work-unit driver per graph. Other specialist operations assume one unit per eligible request. Increasing work units scales peak demand proportionally and base time by the square root of the units. For knowledge retrieval the driver is one vector query per miss. Two replicas at $4 each plus 1.2 million queries at $2.50 per million give the $11 component above. Validate the selected unit and its relationship to actual service use with a supplier.

### Inference

Model unit prices and base times are listed in the exported `models` array. Token model cost is V × M × calls × (input tokens × input rate + output tokens × output rate). ML cost is V × M × predictions per request × prediction rate. The ML input rate field stores USD per million predictions and token controls have no effect. Each quota unit provides 1,200,000 total tokens per minute or 24 predictions per second. A quota change has no reservation charge here. Verify actual provisioned throughput fees separately.

## Capacity, errors and timing

1. **Offered demand** equals U × requests per user × peak factor ÷ 86,400 in requests per second. Model and data demand scale by misses and calls or reads. Model token demand also multiplies by tokens per call and 60 seconds per minute. The displayed rate includes requests that would be dropped.
2. **Utilization** equals demand divided by capacity. The highest ratio identifies the bottleneck. Values above 100% show unsatisfied demand. Equal ratios resolve in component order.
3. **Admission** uses the highest utilization ratio along each path. At or below capacity the entire path succeeds. Above capacity the served fraction is the reciprocal of the ratio. Weight losses by the traffic share using each path, accounting for hits, misses and conditional approval. This counts each request once. Estimated successful throughput is offered demand × (1 − error percentage ÷ 100).
4. **P95 proxy** uses the miss path below 95% cache hits and the hit path at or above 95%. Each active stage contributes its base delay multiplied by `1 + 0.1 × min(10, u / max(0.1, 1 − u))`, where u is the utilization ratio. This caps the delay factor at 2×. A token call scales its base time by `0.3 + 0.1 × input / 1200 + 0.6 × output / 240`. Multiple calls execute serially. ML assumes a colocated path with non-model delays scaled to 15% of the table. Each node starts when its last dependency finishes. The longest path determines latency. For example, the knowledge cache and retrieval branches overlap, so only the longer branch contributes to their join. This estimate cannot establish actual tail latency or a p99 objective.
5. **Health** requires utilization below 100%, zero modeled errors, an estimate within both configured targets, enabled guardrails and review routing. Exactly 100% leaves no headroom even when all modeled traffic succeeds. Recorded review evidence, responsible AI checks and real service approval are separate decisions.

## Failure experiments

| Setting | Effect | Suggested check |
| --- | --- | --- |
| Traffic spike | Triples peak demand only | Add both quota and replicas where each is constrained. |
| Slow database | Divides read capacity by five and multiplies read time by five | Restore the data service and compare against adding replicas. |
| Model outage | Unprotected misses fail with a 3,000 ms timeout. Available model capacity reads zero and utilization is marked at least 100% when there is demand. | Enable standby. It supplies the original quota and adds 100 ms on the affected path. A local plan can also add a routing component with its own cost and delay. |
| Cache offline | Configured cache calls bypass to the backend after a nominal 12 ms delay. Provisioned cache charges remain. | Confirm increased token and read costs. With caching disabled this fault has no effect. |
| Component outage | Sets the selected component's available capacity to zero. Dependent requests can fail. | Inspect the failed request and its skipped descendants in the lab. Restore the component and replay the same seed. |

The monthly estimate budgets for all offered requests even if peak admission fails. It does not discount failed work. A cache outage changes the assumed hit rate throughout the costing period. For partial-month faults, price the two periods separately and prorate their totals.

## Limits and calibration

Family profiles approximate the online serving path. Queue, batching, training and media components use per-request work estimates. A lifecycle estimate must separately address scheduling, retry policy, cold starts, provider-specific token accounting, GPU use, full training runs, media duration, network egress, storage growth, migration, staffing and taxes. Staff review time, output quality and regulatory compliance cannot be inferred from capacity.

For a pilot, use redacted traffic distributions and measured component timings. Compare predicted and measured demand, completion rate, tail latency and cost per successful task at equal load. Record the price date, region, contract tier, model version, benchmark window and remaining deviations. Repeat after each material change.

## Cloud agnostic and hybrid choices

All five deployment choices use the same underlying demand and inference rates. The [component map](../src/design.ts) changes the example services and boundary guidance. Model names describe a billing profile. Confirm regional hosting, residency and portability with suppliers.

- **Cloud agnostic** adds a flat $45 per 30 days and 4 ms at the application layer, representing the assumed cost of a portable runtime.
- **Hybrid** adds a private gateway assumption of $125 per 30 days plus $30 per million uncached requests. A backend call adds 24 ms to gateway time. Cache hits and confirmed refusals in the lab avoid this link delay. The example assumes that access control, original records and cache remain on the private side.
- In the default knowledge case, 1.2 million monthly cache misses add $36 in variable link cost. The resulting hybrid estimate is $991.80 against the $830.80 Azure baseline. The cloud agnostic estimate is $875.80.

[FinOps](../src/FinOps.tsx) divides the 30-day bill by offered requests adjusted for estimated peak loss and multiplies by 1,000. If every request fails, the cost per success is undefined. This stress assumption can overstate loss over the entire month. The [lab sample](experiments.md) separately allocates cost across all attempts.

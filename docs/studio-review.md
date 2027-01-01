# From the demonstration to a working design studio

The supplied single-file HTML is a useful interaction prototype. Its fifty catalog entries share a walkthrough and a simulator. The most consequential change in Forma is carrying the chosen case through the entire experiment, including data, business measures and failure analysis.

## What the uploaded file implements

This is a static reading of the supplied file. It is separate from the [observations of the hosted site](reference-audit.md). The two artifacts may have different implementations.

| Prototype surface | Implementation evidence | Change in Forma |
| --- | --- | --- |
| Landing page | The 1×–15× demo varies load and reveals suggested fixes. It has its own simulation logic. | Open the working studio directly. Cost, controls, charts, provider comparisons and local recommendations use the same [calculation](model.md). |
| Catalog | The `SCENARIOS` array drives 50 cards. `openScenario` looks up a record, writes the lab title and switches the active page. | Each case has a stable route, expected output, source, workload, constraints and test. The [crosswalk](coverage.md) documents the subject mapping. Additional cases cover operations, sectors and lifecycle decisions. |
| Brief | The selected scenario supplies context and a summary. | Inspect risk, acceptance criteria, targets and the selected deployment's component descriptions. A generated design also records its review. |
| Guided build | One eight-entry `WALK_STEPS` sequence describes employee leave. The same array drives navigation and playback across case changes. | Four stages reflect each selected case. A learning path uses explicit preferences. The employee-leave case and the invoice case have different decisions and failure tests. |
| Lab | `SKU_OPTIONS` covers six component groups. `getLabMetrics` starts with 6,000 users and scales 336 million tokens by the user ratio and multiplier. The challenge list is shared. Diagram activity uses a timer. | Workload derives from requests per day, cache behavior, calls, tokens or predictions, capacity and peak demand. A separate experiment generates a record and trace for each request. The five capacity and review challenges remain shared. |
| Enterprise blueprint | It proposes cloud and enterprise capabilities in explanatory content. | Five deployment choices change the diagram and cost assumptions. The [pilot plan](enterprise-deployment.md) keeps organizational controls, identity and hosting decisions explicit. |

For a quick check, compare **Lending review explanations** and **Supply chain disruption planner** at the same traffic level. Inspect **View brief**, the data component, the fields under **Simulation lab → Data simulation → View record**, and the acceptance test. Next change only deployment. The selected record should stay fixed while component names and cost assumptions change.

## Lessons from other work in the account

The review sampled project descriptions and selected source files in the account. These patterns informed the implementation. No private source files, credentials, deployment addresses or original datasets are bundled. The comparisons below describe behavior, with direct links to the new implementation.

| Area | Pattern worth carrying forward | Implemented here | Evidence still needed in a pilot |
| --- | --- | --- | --- |
| FinOps | Relate spend to the business unit of work. Separate calls, cached responses, agent steps and an outage’s lost work. | [Cost comparisons](../src/FinOps.tsx) use 30-day demand, successful-request cost, budget utilization and reversible changes. Each design exposes a work-unit driver such as pages or queries. | Reconcile billing units and failed calls against regional contract prices. Attribute cost by project and model version. |
| Evaluation | Examine distinct failure reasons before considering an aggregate score. | [AI evals](../src/Lab.tsx) checks pass rate, tail latency, availability, guardrails, tested refusals and review routing. A failed sample links to its trace. | Run labeled examples through the actual application. Score domain outcomes and subgroup performance. Verify the decisions made after referral. |
| Observability | Tie request identity to component latency, errors and allocation. Inspect high percentiles and individual examples. | [Request traces](../src/experiments.ts) expose simulated spans, the critical path and skipped work. The lab shows P50, P95 and P99 and tests a component alert. | Correlate real redacted traces, define alert ownership and compare estimates against a controlled test. |
| Synthetic data | Generate from field definitions, use a reproducible seed and inject controlled quality faults. | [Sample schemas](../src/records.ts) cover 100 built-in cases and six family fallbacks. New local briefs can match domain schemas. Live proposals can define new fields. | Have domain owners review ranges and relationships. Preserve provenance and versioned labels. |
| Agent design | Bound the number of calls and separate proposal, critique and mechanical checks. | The [server adapter](../agent.mjs) validates the architecture and simulation plan in sequence before requesting a critique. The [planner](../src/planner.ts) separately tests viable capacity and cost. | Evaluate on a held-out brief set, log request counts without prompts and validate human supervision before allowing any actions. |

## Authored, calculated and generated content

- **Authored content** provides a repeatable curriculum. Each entry includes four stages and a failure test. The [architecture inventory](architectures.md) shows the resulting default dependencies, estimates, sample input, review condition and alert for each case.
- **Local generation** uses the selected family, deployment, industry and requirement. [Domain rules](../src/localAgents.ts) select components, wire dependencies and propose a simulation plan. The capacity planner ranks model, replica and quota combinations. This works offline. Refine the existing case within its original business context. Start a new design for a different data source or decision.
- **Live generation** is disabled by default. No model credentials ship with Forma. The [three-stage service](live-agent.md) uses separate requests to the same configured model for architecture, simulation rules and critique. The user decides whether to apply the proposal. A model-proposed work-unit count can change the estimate, while prices, capacity and timing formulas come from local code. The critique covers the draft. Recheck the final graph after local sizing and edits.
- **Simulation** recalculates locally as controls change. It uses seeded synthetic inputs, illustrative service rates and a dependency scheduler. A queue, training or batch node represents a unit of work in this simplified model. Validate real scheduling, lifecycle cost and quality separately.

The practical boundary for a workshop is a decision about what to validate next. A simulated pass alone cannot justify a production launch.

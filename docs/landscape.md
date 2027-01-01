# Which tools complement the design studio?

**No single kind of tool covers the whole path from an AI use case through cost estimation to enterprise review.** The studio helps a team choose and explain a design. The kinds of tools below help prove it, and most of them have open-source options.

## Where each kind of tool fits

Choose candidates for your own environment, then benchmark them yourself. A feature list alone is no evidence of fit.

| Design question | Kind of tool | How to use it in an enterprise review |
| --- | --- | --- |
| What fails during a traffic spike? | A system simulator that models queues, service times and timeouts, and can replay each injected fault | Hold the seed and load constant. Replay a slowdown with and without retries and compare completed work, errors and tail latency. |
| Can a team explain the failure? | Guided lessons and on-call drills covering cache stampedes, failover and retry budgets | Ask participants to predict the limiting component, change one setting, then justify the observed difference. |
| Will a self-hosted model meet its latency objective? | An inference simulator that combines operator profiles and prediction to compare configurations | Use workload-specific input and output lengths, hardware and batching. Validate finalists on the target hardware. A hosted API quota alone cannot predict GPU performance. |
| How can architects edit a topology? | A diagram library with custom nodes, edges, viewport controls and accessibility guidance | Keep topology and component parameters in a versioned data model. Moving a node must preserve the estimate. |
| Does the proposed flow actually run? | A visual flow builder that connects executable components, tests individual steps and exposes flows through an API | Validate a minimal prototype separately with synthetic inputs, scoped credentials and restricted outbound access. |
| What will provisioned infrastructure cost? | A cost estimator that reads infrastructure definitions and reports what a proposed change would add | Reconcile compute and storage by region and billing unit. Remove overlapping lines before combining with token costs. |
| What did model traffic cost? | A model gateway with spend tracking by token category, provider tier and team | Compare counts and rates against the supplier invoice for the same time window. Distinguish cached tokens, retries and fallback calls. |
| Which step consumed the time? | A tracing service that records retrieval, tool calls and generation alongside model cost and evaluations | Collect aggregate timings using synthetic data first. Review retention, residency and redaction before collecting client traces. |
| Did a cheaper model preserve answer quality? | A test runner that compares models and prompts against repeatable cases | Require a held-out evaluation for every model change. Verify provider destinations before running even a local evaluation. |

## Example pilot for a client delivery team

Consider a procurement assistant that answers contract questions and drafts purchase requests. Compare a single model with a smaller first-pass model and escalation to a larger one. These are proposed pilot tests.

1. **Set the baseline.** Use 10,000 daily questions, 1,200 input tokens and 200 output tokens per request. A single pass over 30 days uses 360 million input and 60 million output tokens. If 15% require a second pass of the same size, add 54 million input and 9 million output tokens at the second model's rates. Record cache assumptions and fixed costs separately.
2. **Exercise failures.** Replay a peak period, a retrieval timeout and a model quota breach. Record completed requests, queue growth, p95 latency and cost per successful answer. Confirm a failed retry cannot create a duplicate purchase request.
3. **Test authority and accuracy.** Include held-out questions with known clauses, inaccessible contracts and missing evidence. Require citations to permitted clauses, refusal on unauthorized access, and a recorded human approval before any purchasing action.
4. **Decide with evidence.** Present both variants under identical demand. Attach the evaluation set version, measured latency distribution, failed cases, dated supplier prices, deployment region and named reviewers. A design estimate is a planning input. Production approval needs independently collected results.

## Reuse and distribution

Before incorporating code, pin the exact release and review its dependency inventory, assets, model licenses and service terms. Preserve [MIT](https://opensource.org/license/mit) notices with copies or substantial portions. For [Apache-2.0](https://www.apache.org/licenses/LICENSE-2.0) redistribution, include the license, retain applicable notices, mark modified files and carry forward applicable NOTICE information. Check what each license covers: some projects keep audit logging and other enterprise modules under separate commercial terms. Nothing here grants rights to third-party branding, screenshots, vendor catalogs or client data.

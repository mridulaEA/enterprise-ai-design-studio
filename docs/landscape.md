# Which open-source tools overlap with the design studio?

**The closest matches are two browser-based system simulators.** One models individual requests under load and replays faults. The other turns changes to a running design into lessons and incident exercises. Among the nine products reviewed, no single tool demonstrated the entire workflow from an AI use case through cost estimation to enterprise review.

Public GitHub searches for the title, domain and author of [AI System Designer](https://ai-system-designer.krishnaik.in/) did not establish an official source release. Similar names alone give no basis to attribute other projects' code to the site.

## Where each tool fits

Each short identifier gives the first 12 characters of the Git blob ID for the top-level license reviewed on 1 January 2027. It identifies the license text only. These products are candidates for further evaluation. Their capabilities come from the linked documentation and have not been independently benchmarked.

| Design question | Public evidence | How to use it in an enterprise review | License reviewed |
| --- | --- | --- | --- |
| What fails during a traffic spike? | [Breakscale](https://docs.breakscale.tech) simulates queues, service times and timeouts. [Replay](https://docs.breakscale.tech/guides/faults-and-replay) records each injected fault and its time. | Hold the seed and load constant. Replay a slowdown with and without retries and compare completed work, errors and tail latency. | MIT · `0c920ce1638e`. Bundled font terms are separate. |
| Can a team explain the failure? | [loadsketch lessons](https://loadsketch.mclee.dev/learn/) cover cache stampedes, failover, retry budgets and on-call drills. | Ask participants to predict the limiting component, change one setting, then justify the observed difference. | MIT · `d10cea4143a1` |
| Will a self-hosted model meet its latency objective? | [Vidur research](https://arxiv.org/abs/2405.05465) combines operator profiles and prediction to compare inference configurations. | Use workload-specific input and output lengths, hardware and batching. Validate finalists on the target hardware. A hosted API quota alone cannot predict GPU performance. | MIT · `9e841e7a26e4` |
| How can architects edit a topology? | [React Flow](https://reactflow.dev/learn) provides custom nodes, edges, viewport controls and accessibility guidance. | Keep topology and component parameters in a versioned data model. Moving a node must preserve the estimate. | MIT · `072ff46d7c23` for the library |
| Does the proposed flow actually run? | [Langflow](https://docs.langflow.org/) connects executable components, tests individual steps and exposes flows through an API. | Validate a minimal prototype separately with synthetic inputs, scoped credentials and restricted outbound access. | MIT · `ee3d6be71bdd` |
| What will provisioned infrastructure cost? | [Infracost](https://www.infracost.io/docs/) estimates cloud costs from infrastructure definitions and reports proposed changes. | Reconcile compute and storage by region and billing unit. Remove overlapping lines before combining with token costs. | Apache-2.0 · `b11fc3884ff5` for the CLI. Check service terms separately. |
| What did model traffic cost? | [LiteLLM spend tracking](https://docs.litellm.ai/docs/proxy/cost_tracking) accounts for token categories, provider tiers and team spend. | Compare counts and rates against the supplier invoice for the same time window. Distinguish cached tokens, retries and fallback calls. | MIT core · `2ffbfec19ad5`. The license excludes enterprise code. Separate terms were not verified. |
| Which step consumed the time? | [Langfuse](https://langfuse.com/docs) traces retrieval, tool calls and generation alongside model cost and evaluations. | Collect aggregate timings using synthetic data first. Review retention, residency and redaction before collecting client traces. | MIT core · `eaa2e5e444c8`. [Self-hosted enterprise modules](https://langfuse.com/handbook/chapters/open-source), including audit logging, require commercial terms. |
| Did a cheaper model preserve answer quality? | [Promptfoo](https://www.promptfoo.dev/docs/intro/) compares models and prompts against repeatable test cases. | Require a held-out evaluation for every model change. Verify provider destinations before running even a local evaluation. | MIT · `af3fa111d930` |

## Example pilot for a client delivery team

Consider a procurement assistant that answers contract questions and drafts purchase requests. Compare a single model with a smaller first-pass model and escalation to a larger one. These are proposed pilot tests.

1. **Set the baseline.** Use 10,000 daily questions, 1,200 input tokens and 200 output tokens per request. A single pass over 30 days uses 360 million input and 60 million output tokens. If 15% require a second pass of the same size, add 54 million input and 9 million output tokens at the second model's rates. Record cache assumptions and fixed costs separately.
2. **Exercise failures.** Replay a peak period, a retrieval timeout and a model quota breach. Record completed requests, queue growth, p95 latency and cost per successful answer. Confirm a failed retry cannot create a duplicate purchase request.
3. **Test authority and accuracy.** Include held-out questions with known clauses, inaccessible contracts and missing evidence. Require citations to permitted clauses, refusal on unauthorized access, and a recorded human approval before any purchasing action.
4. **Decide with evidence.** Present both variants under identical demand. Attach the evaluation set version, measured latency distribution, failed cases, dated supplier prices, deployment region and named reviewers. A design estimate is a planning input. Production approval needs independently collected results.

## Reuse and distribution

Before incorporating code, pin the exact release and review its dependency inventory, assets, model licenses and service terms. Preserve [MIT](https://opensource.org/license/mit) notices with copies or substantial portions. For [Apache-2.0](https://www.apache.org/licenses/LICENSE-2.0) redistribution, include the license, retain applicable notices, mark modified files and carry forward applicable NOTICE information. The review grants no rights to third-party branding, screenshots, vendor catalogs or client data.

# Architecture inventory

**112 scenarios · 112 distinct dependency graphs · 38 industries and domains**

Select a design in the index to inspect its critical path, expand the full dependency table or open a lab. The studio and lab links use [the local server](../README.md#run-locally) on port 3000. For another host, use the same path beginning with `/#/`. Browser drafts may differ from these defaults.

## Reading the estimates

- The baseline uses the catalog settings at 1× load. USD totals cover 30 days of offered demand. All prices and latency estimates are illustrative. Verify them with the provider and load tests before planning deployment.
- Each row in a directed flow waits for its listed predecessors. The critical path is the longest chain of dependencies. Concurrent branches overlap, so their durations do not add directly to p95. Displayed values are rounded.
- Each synthetic sample uses seed 42, row 1, and no injected faults. A matching evaluation rule identifies a record for review. Business targets need independent evidence.
- FinOps highlights one variable cost driver per case. Its monthly volume reflects the modeled path, including any applicable cache misses. The component table includes the remaining charges.

[Model assumptions](model.md) · [Experiment guide](experiments.md) · [Coverage](coverage.md) · [Planning rules](../src/localAgents.ts) · [Simulator](../src/engine.ts)

## Scenario index

| # | Design | Industry | Family | Nodes | Requests/day | 30-day USD | p95 (ms) |
| ---: | --- | --- | --- | ---: | ---: | ---: | ---: |
| 001 | [Enterprise knowledge assistant](#001-enterprise-knowledge-assistant) | Cross-industry | RAG | 15 | 50,000 | $830.80 | 962.8 |
| 002 | [Supply chain disruption planner](#002-supply-chain-disruption-planner) | Logistics | Agents | 16 | 14,400 | $544.48 | 1,732.7 |
| 003 | [Regulatory change review](#003-regulatory-change-review) | Banking | RAG | 18 | 4,500 | $249.96 | 877.6 |
| 004 | [Contact center agent assist](#004-contact-center-agent-assist) | Telecommunications | Multimodal | 14 | 144,000 | $2,836.59 | 883.7 |
| 005 | [Fleet maintenance scheduler](#005-fleet-maintenance-scheduler) | Manufacturing | ML | 14 | 96,000 | $520.42 | 58.4 |
| 006 | [Model rollout control center](#006-model-rollout-control-center) | Technology | Platform | 17 | 24,000 | $356.49 | 601.5 |
| 007 | [Security alert triage](#007-security-alert-triage) | Technology | Agents | 17 | 23,400 | $929.21 | 1,683.1 |
| 008 | [Commercial document intake](#008-commercial-document-intake) | Insurance | Multimodal | 17 | 19,000 | $483.93 | 812.2 |
| 009 | [Supplier bid comparison](#009-supplier-bid-comparison) | Procurement | RAG | 18 | 4,800 | $260.82 | 910.0 |
| 010 | [Legacy modernization planner](#010-legacy-modernization-planner) | Technology | Agents | 15 | 5,950 | $336.85 | 1,618.0 |
| 011 | [Campus energy forecasting](#011-campus-energy-forecasting) | Energy | ML | 14 | 76,800 | $493.45 | 58.9 |
| 012 | [Data contract incident desk](#012-data-contract-incident-desk) | Cross-industry | Platform | 15 | 24,000 | $358.74 | 616.5 |
| 013 | [Proposal drafting workspace](#013-proposal-drafting-workspace) | Professional services | Generative AI | 13 | 20,000 | $609.29 | 1,674.0 |
| 014 | [Financial close reconciliation](#014-financial-close-reconciliation) | Finance | Agents | 16 | 15,000 | $558.54 | 1,747.4 |
| 015 | [Employee absence desk](#015-employee-absence-desk) | Human resources | Agents | 18 | 18,000 | $647.23 | 1,885.1 |
| 016 | [Training video companion](#016-training-video-companion) | Education | RAG | 18 | 12,000 | $336.69 | 922.4 |
| 017 | [Returns and exchanges agent](#017-returns-and-exchanges-agent) | Retail | Agents | 18 | 32,000 | $1,143.64 | 1,806.5 |
| 018 | [Live catalog concierge](#018-live-catalog-concierge) | Retail | Agents | 18 | 100,000 | $3,334.10 | 1,852.0 |
| 019 | [Refurbished laptop valuation](#019-refurbished-laptop-valuation) | Retail | ML | 9 | 22,500 | $186.93 | 50.3 |
| 020 | [On-call runbook assistant](#020-on-call-runbook-assistant) | Technology | RAG | 18 | 8,000 | $284.37 | 872.6 |
| 021 | [Campaign video review](#021-campaign-video-review) | Media | Multimodal | 14 | 4,500 | $256.88 | 781.8 |
| 022 | [Invoice approval workflow](#022-invoice-approval-workflow) | Banking | Agents | 18 | 21,000 | $872.65 | 1,700.9 |
| 023 | [Trial publication comparison](#023-trial-publication-comparison) | Healthcare | Agents | 18 | 1,500 | $233.02 | 1,596.9 |
| 024 | [Private model serving cluster](#024-private-model-serving-cluster) | Technology | Platform | 16 | 80,000 | $878.56 | 642.1 |
| 025 | [Resilient model gateway](#025-resilient-model-gateway) | Technology | Platform | 16 | 96,000 | $1,132.76 | 666.3 |
| 026 | [Market research briefing](#026-market-research-briefing) | Professional services | Agents | 17 | 3,600 | $284.27 | 1,598.8 |
| 027 | [Internal wiki support bot](#027-internal-wiki-support-bot) | Cross-industry | RAG | 16 | 30,000 | $493.88 | 906.8 |
| 028 | [Peak travel help desk](#028-peak-travel-help-desk) | Travel | RAG | 18 | 135,000 | $2,150.26 | 954.4 |
| 029 | [Conversational analytics](#029-conversational-analytics) | Cross-industry | Agents | 17 | 18,000 | $641.11 | 1,884.1 |
| 030 | [Engineering change reviewer](#030-engineering-change-reviewer) | Technology | Agents | 15 | 14,000 | $542.18 | 1,738.6 |
| 031 | [Card transaction risk scoring](#031-card-transaction-risk-scoring) | Banking | ML | 15 | 900,000 | $3,681.30 | 49.4 |
| 032 | [Claims case continuity](#032-claims-case-continuity) | Insurance | Agents | 18 | 32,000 | $1,135.61 | 1,791.5 |
| 033 | [Clinic appointment line](#033-clinic-appointment-line) | Healthcare | Multimodal | 17 | 17,500 | $466.95 | 817.2 |
| 034 | [High-volume archive extraction](#034-high-volume-archive-extraction) | Professional services | Multimodal | 18 | 33,000 | $716.13 | 890.6 |
| 035 | [Daily technology briefing](#035-daily-technology-briefing) | Media | Generative AI | 14 | 5,100 | $303.19 | 1,584.2 |
| 036 | [Brand asset workshop](#036-brand-asset-workshop) | Media | Multimodal | 11 | 14,400 | $389.54 | 746.0 |
| 037 | [Inference cost reduction](#037-inference-cost-reduction) | Cross-industry | Platform | 15 | 160,000 | $1,695.28 | 643.3 |
| 038 | [Bank service safeguards](#038-bank-service-safeguards) | Banking | Platform | 15 | 96,000 | $1,105.97 | 650.9 |
| 039 | [Personalized shopping shelf](#039-personalized-shopping-shelf) | Retail | ML | 12 | 1,440,000 | $5,873.84 | 60.3 |
| 040 | [Fine-tuning platform selection](#040-fine-tuning-platform-selection) | Technology | Platform | 18 | 2,400 | $213.52 | 598.9 |
| 041 | [Edge quality inspection](#041-edge-quality-inspection) | Manufacturing | ML | 14 | 720,000 | $3,250.64 | 54.8 |
| 042 | [Test-driven coding assistant](#042-test-driven-coding-assistant) | Technology | Agents | 12 | 19,800 | $669.31 | 1,645.2 |
| 043 | [Supplier portal operator](#043-supplier-portal-operator) | Procurement | Agents | 16 | 13,600 | $524.19 | 1,713.0 |
| 044 | [Service ownership explorer](#044-service-ownership-explorer) | Cross-industry | RAG | 17 | 30,000 | $494.40 | 908.9 |
| 045 | [Subscription retention planning](#045-subscription-retention-planning) | Telecommunications | ML | 17 | 100,000 | $640.60 | 60.3 |
| 046 | [Grocery replenishment forecasts](#046-grocery-replenishment-forecasts) | Retail | ML | 14 | 255,000 | $1,130.04 | 61.6 |
| 047 | [Lending review explanations](#047-lending-review-explanations) | Banking | ML | 18 | 15,000 | $232.51 | 59.3 |
| 048 | [Service request classification](#048-service-request-classification) | Technology | ML | 15 | 44,000 | $265.66 | 53.8 |
| 049 | [Delivery time estimates](#049-delivery-time-estimates) | Logistics | ML | 13 | 765,000 | $3,345.91 | 60.9 |
| 050 | [Wind farm anomaly detection](#050-wind-farm-anomaly-detection) | Energy | ML | 13 | 172,800 | $825.30 | 58.1 |
| 051 | [Radiology worklist support](#051-radiology-worklist-support) | Healthcare | Multimodal | 18 | 15,400 | $422.72 | 801.8 |
| 052 | [Multilingual service chat](#052-multilingual-service-chat) | Cross-industry | Generative AI | 18 | 180,000 | $4,666.57 | 1,853.1 |
| 053 | [Road condition reporting](#053-road-condition-reporting) | Public services | Multimodal | 11 | 36,000 | $706.41 | 828.5 |
| 054 | [Adaptive campaign ranking](#054-adaptive-campaign-ranking) | Media | ML | 14 | 1,800,000 | $7,591.92 | 59.3 |
| 055 | [Streaming chat starter](#055-streaming-chat-starter) | Technology | Generative AI | 13 | 12,000 | $447.79 | 1,627.5 |
| 056 | [PDF evidence search](#056-pdf-evidence-search) | Professional services | RAG | 18 | 15,400 | $365.64 | 915.8 |
| 057 | [Skills profile editor](#057-skills-profile-editor) | Human resources | Generative AI | 18 | 3,900 | $289.31 | 1,637.8 |
| 058 | [Team channel knowledge bot](#058-team-channel-knowledge-bot) | Cross-industry | RAG | 17 | 35,000 | $699.35 | 908.3 |
| 059 | [Meeting follow-up workflow](#059-meeting-follow-up-workflow) | Professional services | Agents | 18 | 6,000 | $350.17 | 1,647.1 |
| 060 | [Interactive itinerary builder](#060-interactive-itinerary-builder) | Travel | Generative AI | 13 | 20,000 | $612.54 | 1,679.5 |
| 061 | [Metered writing workspace](#061-metered-writing-workspace) | Technology | Platform | 14 | 77,000 | $833.90 | 624.0 |
| 062 | [Prompt release pipeline](#062-prompt-release-pipeline) | Technology | Platform | 16 | 54,000 | $700.90 | 621.0 |
| 063 | [Multi-tenant support widget](#063-multi-tenant-support-widget) | Technology | RAG | 16 | 140,000 | $2,158.72 | 954.5 |
| 064 | [Collaborative drafting room](#064-collaborative-drafting-room) | Professional services | Generative AI | 17 | 48,000 | $1,373.98 | 1,738.6 |
| 065 | [AI spend allocation](#065-ai-spend-allocation) | Cloud operations | Platform | 14 | 10,800 | $255.08 | 580.4 |
| 066 | [Accelerator reservation planning](#066-accelerator-reservation-planning) | Cloud operations | ML | 18 | 16,800 | $236.60 | 57.7 |
| 067 | [Call transcription cost planning](#067-call-transcription-cost-planning) | Telecommunications | Multimodal | 17 | 52,800 | $1,163.53 | 841.1 |
| 068 | [Product search cache economics](#068-product-search-cache-economics) | Retail | RAG | 18 | 168,000 | $2,445.92 | 1,022.2 |
| 069 | [Video rendering budget control](#069-video-rendering-budget-control) | Media | Platform | 14 | 12,000 | $263.13 | 584.0 |
| 070 | [Statement summary batching](#070-statement-summary-batching) | Banking | Generative AI | 18 | 24,000 | $718.28 | 1,726.1 |
| 071 | [Insurance answer evaluations](#071-insurance-answer-evaluations) | Insurance | RAG | 18 | 13,500 | $337.97 | 888.9 |
| 072 | [Public service language access](#072-public-service-language-access) | Public services | Generative AI | 12 | 3,040 | $241.73 | 1,586.4 |
| 073 | [Approved label change verification](#073-approved-label-change-verification) | Pharmaceuticals | RAG | 18 | 2,880 | $234.52 | 877.9 |
| 074 | [Course tutor quality review](#074-course-tutor-quality-review) | Higher education | Generative AI | 13 | 24,500 | $710.07 | 1,730.7 |
| 075 | [In-car voice command evaluation](#075-in-car-voice-command-evaluation) | Automotive | Multimodal | 15 | 19,000 | $491.80 | 824.8 |
| 076 | [Airline rebooking agent checks](#076-airline-rebooking-agent-checks) | Aviation | Agents | 18 | 12,500 | $511.85 | 1,725.3 |
| 077 | [Cell site service observability](#077-cell-site-service-observability) | Telecommunications | ML | 12 | 345,600 | $1,505.21 | 56.7 |
| 078 | [Solar forecast drift monitoring](#078-solar-forecast-drift-monitoring) | Energy | ML | 15 | 91,200 | $534.98 | 58.2 |
| 079 | [Distributed AI request tracing](#079-distributed-ai-request-tracing) | Cloud operations | Platform | 18 | 126,000 | $1,372.01 | 662.3 |
| 080 | [Port arrival feed monitoring](#080-port-arrival-feed-monitoring) | Logistics | Platform | 13 | 40,800 | $454.19 | 599.9 |
| 081 | [Broadcast subtitle quality watch](#081-broadcast-subtitle-quality-watch) | Media | Multimodal | 14 | 44,800 | $887.24 | 833.6 |
| 082 | [Hospital operations queue health](#082-hospital-operations-queue-health) | Healthcare | Platform | 16 | 34,000 | $411.79 | 608.4 |
| 083 | [Research metadata harmonization](#083-research-metadata-harmonization) | Life sciences | RAG | 18 | 6,500 | $272.36 | 879.9 |
| 084 | [Cold-chain shipment records](#084-cold-chain-shipment-records) | Pharmaceuticals | Platform | 18 | 91,200 | $1,115.93 | 669.7 |
| 085 | [Marketplace product deduplication](#085-marketplace-product-deduplication) | Retail | Multimodal | 13 | 63,000 | $1,254.54 | 821.8 |
| 086 | [Rail event reconciliation](#086-rail-event-reconciliation) | Transportation | Platform | 15 | 120,000 | $1,257.20 | 610.3 |
| 087 | [Property records indexing](#087-property-records-indexing) | Real estate | Multimodal | 18 | 8,400 | $324.15 | 805.9 |
| 088 | [Warehouse feature lineage](#088-warehouse-feature-lineage) | Manufacturing | RAG | 16 | 11,400 | $312.94 | 875.8 |
| 089 | [Catastrophe claims simulation](#089-catastrophe-claims-simulation) | Insurance | ML | 16 | 57,600 | $333.29 | 60.9 |
| 090 | [EV charging station simulation](#090-ev-charging-station-simulation) | Automotive | ML | 14 | 91,200 | $549.47 | 61.8 |
| 091 | [Synthetic branch traffic lab](#091-synthetic-branch-traffic-lab) | Banking | Platform | 18 | 86,400 | $966.30 | 675.9 |
| 092 | [Enrollment demand rehearsal](#092-enrollment-demand-rehearsal) | Higher education | ML | 13 | 90,000 | $520.14 | 59.3 |
| 093 | [Water demand stress scenarios](#093-water-demand-stress-scenarios) | Utilities | ML | 15 | 43,200 | $300.78 | 61.0 |
| 094 | [Baggage transfer digital twin](#094-baggage-transfer-digital-twin) | Aviation | ML | 15 | 108,000 | $609.96 | 64.0 |
| 095 | [Municipal permit guidance](#095-municipal-permit-guidance) | Public services | RAG | 18 | 18,000 | $381.35 | 892.8 |
| 096 | [Agricultural equipment support](#096-agricultural-equipment-support) | Agriculture | RAG | 15 | 16,200 | $320.73 | 864.8 |
| 097 | [Construction change orders](#097-construction-change-orders) | Construction | Agents | 18 | 8,000 | $396.87 | 1,663.7 |
| 098 | [Hotel service recovery desk](#098-hotel-service-recovery-desk) | Hospitality | Agents | 17 | 27,000 | $1,000.54 | 1,711.7 |
| 099 | [Research reuse permissions](#099-research-reuse-permissions) | Life sciences | Agents | 18 | 2,800 | $265.83 | 1,603.2 |
| 100 | [Newsroom correction assistant](#100-newsroom-correction-assistant) | Media | Generative AI | 18 | 5,400 | $322.65 | 1,622.2 |
| 101 | [Pension contribution reconciliation](#101-pension-contribution-reconciliation) | Pensions | Platform | 15 | 7,560 | $235.66 | 593.0 |
| 102 | [Carbon aware inference scheduling](#102-carbon-aware-inference-scheduling) | Cloud operations | Platform | 18 | 11,520 | $272.56 | 617.8 |
| 103 | [Museum provenance search](#103-museum-provenance-search) | Cultural heritage | RAG | 18 | 2,880 | $234.48 | 866.7 |
| 104 | [Legal hold evidence search](#104-legal-hold-evidence-search) | Legal services | RAG | 18 | 9,660 | $306.58 | 914.8 |
| 105 | [Data erasure verification](#105-data-erasure-verification) | Privacy operations | Agents | 18 | 7,200 | $381.06 | 1,637.0 |
| 106 | [Wildfire relief supply planning](#106-wildfire-relief-supply-planning) | Emergency logistics | Agents | 16 | 5,040 | $313.72 | 1,598.0 |
| 107 | [Semiconductor wafer yield drift](#107-semiconductor-wafer-yield-drift) | Semiconductors | ML | 14 | 46,500 | $250.33 | 53.8 |
| 108 | [Streetlight repair prioritization](#108-streetlight-repair-prioritization) | Public services | ML | 17 | 50,400 | $314.75 | 58.8 |
| 109 | [Accessible diagram descriptions](#109-accessible-diagram-descriptions) | Education | Multimodal | 14 | 8,910 | $321.38 | 784.6 |
| 110 | [Maritime shift handover](#110-maritime-shift-handover) | Maritime | Multimodal | 18 | 5,200 | $275.77 | 806.7 |
| 111 | [Research grant feedback drafting](#111-research-grant-feedback-drafting) | Higher education | Generative AI | 18 | 5,060 | $314.69 | 1,623.1 |
| 112 | [Product recall notice drafting](#112-product-recall-notice-drafting) | Consumer goods | Generative AI | 15 | 1,920 | $237.26 | 1,590.5 |

## Designs

### 001 Enterprise knowledge assistant

[Studio](http://localhost:3000/#/studio/knowledge) · [Brief](http://localhost:3000/#/studio/knowledge/brief) · [Walkthrough](http://localhost:3000/#/studio/knowledge/build) · [Data](http://localhost:3000/#/lab/knowledge/data) · [Evals](http://localhost:3000/#/lab/knowledge/evals) · [Observability](http://localhost:3000/#/lab/knowledge/observe) · [FinOps](http://localhost:3000/#/lab/knowledge/cost) · [Back to index](#scenario-index)

Give employees a cited answer from current policies, project playbooks and service guides, scoped to their role and region.

**Azure · GPT-4o mini · Intermediate**

10,000 daily users or producers × 5 requests each. The design uses 2 service replicas and 1 quota unit. Modeled peak demand reaches 10.42 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $830.80 | $5,000.00 | 962.83 ms | 2,500 ms | `model` · 60.0% |

**Critical path**

`client` → `gateway` → `identity` → `ingest` → `data` → `embed` → `vector` → `search` → `rerank` → `app` → `model` → `guard` → `delivery` → `monitor`

<details>
<summary>Directed flow and component estimates · 15 components · 15 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Conversation | 10,000 / day | Start | 4.7% | $0.00 | 30.15 |
| `gateway` | API gateway | API Management | `client` | 10.4% | $39.50 | 15.17 |
| `identity` | Identity | Microsoft Entra ID | `gateway` | 6.9% | $25.00 | 12.09 |
| `cache` | Scoped cache | Azure Redis | `identity` | 8.0% | $31.00 | 4.03 |
| `ingest` | Source connectors | Event Hubs | `identity` | 4.3% | $5.50 | 3.01 |
| `data` | Policy library | Azure AI Search | `ingest` | 46.3% | $69.20 | 43.45 |
| `embed` | Embedding encoder | Azure OpenAI | `data` | 4.6% | $12.80 | 15.07 |
| `vector` | Vector store | AI Search | `embed` | 3.5% | $11.00 | 9.03 |
| `search` | Source search | AI Search | `vector` | 4.2% | $8.40 | 8.03 |
| `rerank` | Candidate ranking | AI Search | `search` | 4.2% | $9.60 | 12.05 |
| `app` | Query orchestration | Container Apps | `rerank`, `cache` | 52.1% | $168.00 | 38.80 |
| `model` | LLM inference | GPT-4o mini | `app` | 60.0% | $388.80 | 736.00 |
| `guard` | Guardrails | Content Safety | `model` | 23.7% | $27.00 | 28.87 |
| `delivery` | Cited answer | Event Grid | `guard` | 4.3% | $3.50 | 5.02 |
| `monitor` | Monitoring | Azure Monitor | `delivery` | 9.5% | $31.50 | 6.06 |

</details>

- **Synthetic inputs.** `collection` takes `policy`, `playbook`, `service guide`. `revision` ranges from 1 to 45.
- **Sample record.** `{"example":"SIM-1-89239","collection":"service guide","revision":9,"authorized":true}`
- **Evaluation.** High revision · `revision ≥ 41`. Check revision against policy library before accepting cited answer.
- **FinOps.** `vector` · Vector queries / request × 1. 1,200,000 monthly units × $2.50 per million + $8.00 fixed = $11.00.
- **Monitoring.** `vector` · Vector store p95 for cited answer · Alert above 400 ms.
- **Acceptance exercise.** Revoke project access between two identical questions. The second answer must omit both restricted text and titles.
- **Business target.** At least 95% of sampled claims supported by a current source.

### 002 Supply chain disruption planner

[Studio](http://localhost:3000/#/studio/supply) · [Brief](http://localhost:3000/#/studio/supply/brief) · [Walkthrough](http://localhost:3000/#/studio/supply/build) · [Data](http://localhost:3000/#/lab/supply/data) · [Evals](http://localhost:3000/#/lab/supply/evals) · [Observability](http://localhost:3000/#/lab/supply/observe) · [FinOps](http://localhost:3000/#/lab/supply/cost) · [Back to index](#scenario-index)

Help regional planners protect delivery commitments when a port closes or a supplier misses a shipment.

**Azure · GPT-4o mini · Advanced**

1,200 daily users or producers × 12 requests each. The design uses 1 service replica and 1 quota unit. Modeled peak demand reaches 3.00 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $544.48 | $3,500.00 | 1,732.72 ms | 6,000 ms | `model` · 55.2% |

**Critical path**

`client` → `gateway` → `identity` → `ingest` → `data` → `enrich` → `rules` → `app` → `tool` → `model` → `guard` → `approval` → `ledger` → `audit` → `monitor`

<details>
<summary>Directed flow and component estimates · 16 components · 22 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 1,200 / day | Start | 2.7% | $0.00 | 30.08 |
| `gateway` | API gateway | API Management | `client` | 6.0% | $36.30 | 15.10 |
| `identity` | Identity | Microsoft Entra ID | `gateway` | 4.0% | $16.20 | 12.05 |
| `ingest` | Source connectors | Event Hubs | `identity` | 2.5% | $2.43 | 3.01 |
| `data` | Orders and freight feeds | Azure Storage | `ingest` | 50.0% | $35.37 | 66.00 |
| `enrich` | Live context | Functions | `data`, `identity` | 3.0% | $2.60 | 8.02 |
| `rules` | Policy checks | Functions | `enrich`, `identity` | 1.9% | $1.26 | 2.00 |
| `app` | Task planner | Container Apps | `rules`, `identity` | 30.0% | $84.00 | 36.50 |
| `tool` | Bounded tool calls | Logic Apps | `app`, `data` | 7.5% | $4.25 | 22.81 |
| `model` | LLM inference | GPT-4o mini | `tool` | 55.2% | $331.78 | 1,485.64 |
| `guard` | Guardrails | Content Safety | `model` | 13.6% | $7.78 | 28.44 |
| `approval` | Human approval | Logic Apps | `guard`, `identity` | 0.4% | $2.05 | 8.00 |
| `delivery` | Recovery proposal | Event Grid | `approval` | 2.5% | $1.43 | 5.01 |
| `ledger` | Usage accounting | Azure SQL | `approval` | 3.3% | $3.52 | 6.02 |
| `audit` | Audit trail | Blob Storage | `delivery`, `identity`, `ledger` | 1.9% | $1.35 | 3.01 |
| `monitor` | Monitoring | Azure Monitor | `audit` | 5.5% | $14.16 | 6.03 |

</details>

- **Synthetic inputs.** `mode` takes `rail`, `truck`, `sea`. `delay_hours` ranges from 1 to 96.
- **Sample record.** `{"example":"SIM-1-90286","mode":"rail","delay_hours":38,"authorized":true}`
- **Evaluation.** High delay hours · `delay_hours ≥ 87`. Check delay hours against orders and freight feeds before accepting recovery proposal.
- **FinOps.** `tool` · External tool calls / request × 2. 864,000 monthly units × $2.60 per million + $2.00 fixed = $4.25.
- **Monitoring.** `tool` · Bounded tool calls p95 for recovery proposal · Alert above 1,800 ms.
- **Acceptance exercise.** Expire the preferred slot before review. Refresh availability and present a feasible alternative with the new cost.
- **Business target.** At least 98% of proposals respect capacity and customs constraints.

### 003 Regulatory change review

[Studio](http://localhost:3000/#/studio/compliance) · [Brief](http://localhost:3000/#/studio/compliance/brief) · [Walkthrough](http://localhost:3000/#/studio/compliance/build) · [Data](http://localhost:3000/#/lab/compliance/data) · [Evals](http://localhost:3000/#/lab/compliance/evals) · [Observability](http://localhost:3000/#/lab/compliance/observe) · [FinOps](http://localhost:3000/#/lab/compliance/cost) · [Back to index](#scenario-index)

Map amended obligations to affected controls and prepare an evidence packet for a compliance officer.

**Azure · GPT-4o mini · Advanced**

450 daily users or producers × 10 requests each. The design uses 1 service replica and 1 quota unit. Modeled peak demand reaches 0.94 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $249.96 | $2,400.00 | 877.63 ms | 5,000 ms | `app` · 9.4% |

**Critical path**

`client` → `gateway` → `identity` → `ingest` → `redact` → `data` → `embed` → `vector` → `search` → `rerank` → `rules` → `app` → `model` → `guard` → `approval` → `audit` → `monitor`

<details>
<summary>Directed flow and component estimates · 18 components · 21 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 450 / day | Start | 0.9% | $0.00 | 30.03 |
| `gateway` | API gateway | API Management | `client` | 1.9% | $35.41 | 15.03 |
| `identity` | Purpose & access | Microsoft Entra ID | `gateway` | 1.3% | $15.45 | 12.02 |
| `cache` | Scoped cache | Azure Redis | `identity` | 1.4% | $14.27 | 4.01 |
| `ingest` | Source connectors | Event Hubs | `identity` | 0.8% | $2.13 | 3.00 |
| `redact` | Sensitive data filter | AI Language | `ingest` | 1.0% | $2.41 | 7.01 |
| `data` | Rules and controls | Azure AI Search | `redact` | 8.3% | $26.73 | 40.36 |
| `embed` | Embedding encoder | Azure OpenAI | `data` | 0.8% | $4.43 | 15.01 |
| `vector` | Vector store | AI Search | `embed` | 0.6% | $4.27 | 9.01 |
| `search` | Source search | AI Search | `vector` | 0.8% | $3.22 | 8.01 |
| `rerank` | Candidate ranking | AI Search | `search` | 0.8% | $3.32 | 12.01 |
| `rules` | Policy checks | Functions | `rerank`, `identity` | 0.5% | $1.06 | 2.00 |
| `app` | Query orchestration | Container Apps | `rules`, `cache` | 9.4% | $84.00 | 35.36 |
| `model` | LLM inference | GPT-4o mini | `app` | 5.4% | $34.99 | 643.65 |
| `guard` | Guardrails | Content Safety | `model` | 4.3% | $2.43 | 28.12 |
| `approval` | Human approval | Logic Apps | `guard`, `identity` | 0.4% | $2.05 | 8.00 |
| `audit` | Audit trail | Blob Storage | `approval`, `identity` | 0.6% | $1.11 | 3.00 |
| `monitor` | Monitoring | Azure Monitor | `audit` | 1.7% | $12.68 | 6.01 |

</details>

- **Synthetic inputs.** `rule_state` takes `draft`, `effective`, `expired`. `clauses_changed` ranges from 1 to 17.
- **Sample record.** `{"example":"SIM-1-57775","rule_state":"effective","clauses_changed":5,"authorized":true}`
- **Evaluation.** rule state exception · `rule_state = draft`. Review draft records before releasing control gap review.
- **FinOps.** `vector` · Vector queries / request × 1. 108,000 monthly units × $2.50 per million + $4.00 fixed = $4.27.
- **Monitoring.** `vector` · Vector store p95 for control gap review · Alert above 800 ms.
- **Acceptance exercise.** Load a draft and a final amendment with different dates. Only the applicable version should drive the gap list.
- **Business target.** Every proposed gap links to an applicable clause and control owner.

### 004 Contact center agent assist

[Studio](http://localhost:3000/#/studio/contact) · [Brief](http://localhost:3000/#/studio/contact/brief) · [Walkthrough](http://localhost:3000/#/studio/contact/build) · [Data](http://localhost:3000/#/lab/contact/data) · [Evals](http://localhost:3000/#/lab/contact/evals) · [Observability](http://localhost:3000/#/lab/contact/observe) · [FinOps](http://localhost:3000/#/lab/contact/cost) · [Back to index](#scenario-index)

Surface relevant troubleshooting steps during a call and draft a concise handover for the next service representative.

**Azure · GPT-4o mini · Intermediate**

3,200 daily users or producers × 45 requests each. The design uses 4 service replicas and 4 quota units. Modeled peak demand reaches 20.00 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $2,836.59 | $18,000.00 | 883.69 ms | 1,800 ms | `model` · 63.5% |

**Critical path**

`client` → `gateway` → `identity` → `stream` → `ingest` → `queue` → `transcribe` → `transform` → `data` → `app` → `model` → `guard` → `delivery` → `monitor`

<details>
<summary>Directed flow and component estimates · 14 components · 13 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 3,200 / day | Start | 4.5% | $0.00 | 30.14 |
| `gateway` | Admission control | API Management | `client` | 10.0% | $47.96 | 15.17 |
| `identity` | Identity | Microsoft Entra ID | `gateway` | 6.7% | $18.20 | 12.09 |
| `stream` | Ordered event log | Stream Analytics | `identity` | 3.1% | $28.64 | 6.02 |
| `ingest` | Media intake | Event Hubs | `stream` | 4.2% | $12.32 | 3.01 |
| `queue` | Durable work queue | Service Bus | `ingest` | 3.1% | $5.73 | 4.01 |
| `transcribe` | Speech recognition | AI Speech | `queue` | 16.7% | $127.68 | 44.17 |
| `transform` | Time alignment | Data Factory | `transcribe` | 5.0% | $17.18 | 7.04 |
| `data` | Call stream and CRM | Azure Storage | `transform` | 55.6% | $169.12 | 45.00 |
| `app` | Workflow | Container Apps | `data` | 50.0% | $336.00 | 38.50 |
| `model` | LLM inference | GPT-4o mini | `app` | 63.5% | $1,918.08 | 638.64 |
| `guard` | Guardrails | Content Safety | `model` | 22.7% | $77.76 | 28.82 |
| `delivery` | Live service tips | Event Grid | `guard` | 4.2% | $8.32 | 5.02 |
| `monitor` | Monitoring | Azure Monitor | `delivery` | 9.1% | $69.60 | 6.06 |

</details>

- **Synthetic inputs.** `queue` takes `billing`, `network`, `plans`. `call_seconds` ranges from 20 to 900.
- **Sample record.** `{"example":"SIM-1-05484","queue":"network","call_seconds":807,"authorized":true}`
- **Evaluation.** High call seconds · `call_seconds ≥ 812`. Check call seconds against call stream and crm before accepting live service tips.
- **FinOps.** `transcribe` · Speech segments / request × 3. 12,960,000 monthly units × $8.00 per million + $24.00 fixed = $127.68.
- **Monitoring.** `queue` · Durable work queue p95 for live service tips · Alert above 216 ms.
- **Acceptance exercise.** Transfer the line to another account halfway through a turn. Discard pending suggestions from the old session.
- **Business target.** At least 90% of accepted suggestions match the active product.

### 005 Fleet maintenance scheduler

[Studio](http://localhost:3000/#/studio/maintenance) · [Brief](http://localhost:3000/#/studio/maintenance/brief) · [Walkthrough](http://localhost:3000/#/studio/maintenance/build) · [Data](http://localhost:3000/#/lab/maintenance/data) · [Evals](http://localhost:3000/#/lab/maintenance/evals) · [Observability](http://localhost:3000/#/lab/maintenance/observe) · [FinOps](http://localhost:3000/#/lab/maintenance/cost) · [Back to index](#scenario-index)

Plan service windows for packaging machines before wear causes downtime, while balancing technician capacity.

**Azure · XGBoost · Intermediate**

4,000 daily users or producers × 24 requests each. The design uses 2 service replicas and 1 quota unit. Modeled peak demand reaches 10.00 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $520.42 | $2,200.00 | 58.38 ms | 800 ms | `app` · 50.0% |

**Critical path**

`client` → `gateway` → `identity` → `stream` → `queue` → `data` → `rerank` → `feature` → `app` → `model` → `rules` → `guard` → `delivery` → `monitor`

<details>
<summary>Directed flow and component estimates · 14 components · 13 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 4,000 / day | Start | 4.5% | $0.00 | 4.52 |
| `gateway` | Admission control | API Management | `client` | 10.0% | $43.64 | 2.28 |
| `identity` | Identity | Microsoft Entra ID | `gateway` | 6.7% | $19.00 | 1.81 |
| `stream` | Ordered event log | Stream Analytics | `identity` | 6.3% | $21.52 | 1.28 |
| `queue` | Durable work queue | Service Bus | `stream` | 3.1% | $3.15 | 0.60 |
| `data` | Equipment telemetry | Azure ML | `queue` | 27.8% | $73.04 | 3.12 |
| `rerank` | Candidate ranking | AI Search | `data` | 5.0% | $14.64 | 1.81 |
| `feature` | Feature service | Azure ML | `rerank` | 4.2% | $9.46 | 0.90 |
| `app` | Scoring service | Container Apps | `feature` | 50.0% | $168.00 | 5.77 |
| `model` | ML endpoint | XGBoost | `app` | 41.7% | $69.12 | 30.00 |
| `rules` | Decision thresholds | Functions | `model` | 3.1% | $3.73 | 0.30 |
| `guard` | Guardrails | Content Safety | `rules` | 22.7% | $51.84 | 4.32 |
| `delivery` | Service shortlist | Event Grid | `guard` | 4.2% | $4.88 | 0.75 |
| `monitor` | Monitoring | Azure Monitor | `delivery` | 9.1% | $38.40 | 0.91 |

</details>

- **Synthetic inputs.** `machine` takes `filler`, `sealer`, `packer`. `motor_temp_c` ranges from 32 to 88.
- **Sample record.** `{"example":"SIM-1-21807","machine":"packer","motor_temp_c":58,"authorized":true}`
- **Evaluation.** High motor temp c · `motor_temp_c ≥ 83`. Check motor temp c against equipment telemetry before accepting service shortlist.
- **FinOps.** `stream` · Stream events / request × 2. 5,760,000 monthly units × $2.00 per million + $10.00 fixed = $21.52.
- **Monitoring.** `queue` · Durable work queue p95 for service shortlist · Alert above 96 ms.
- **Acceptance exercise.** Replay a sensor swap with a changed calibration. Hold uncertain scores for a technician until the new baseline settles.
- **Business target.** Identify at least 85% of breakdowns one shift ahead.

### 006 Model rollout control center

[Studio](http://localhost:3000/#/studio/model-ops) · [Brief](http://localhost:3000/#/studio/model-ops/brief) · [Walkthrough](http://localhost:3000/#/studio/model-ops/build) · [Data](http://localhost:3000/#/lab/model-ops/data) · [Evals](http://localhost:3000/#/lab/model-ops/evals) · [Observability](http://localhost:3000/#/lab/model-ops/observe) · [FinOps](http://localhost:3000/#/lab/model-ops/cost) · [Back to index](#scenario-index)

Give platform teams a staged release process for a shared model while protecting critical application teams.

**Azure · GPT-4o mini · Advanced**

300 daily users or producers × 80 requests each. The design uses 1 service replica and 1 quota unit. Modeled peak demand reaches 3.33 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $356.49 | $4,200.00 | 601.48 ms | 1,200 ms | `data` · 37.0% |

**Critical path**

`client` → `gateway` → `identity` → `ingest` → `data` → `enrich` → `rules` → `app` → `router` → `model` → `evaluate` → `guard` → `delivery` → `monitor`

<details>
<summary>Directed flow and component estimates · 17 components · 22 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 300 / day | Start | 3.0% | $0.00 | 30.09 |
| `gateway` | API gateway | API Management | `client` | 6.7% | $37.16 | 15.11 |
| `identity` | Identity | Microsoft Entra ID | `gateway` | 4.4% | $15.30 | 12.06 |
| `ingest` | Source connectors | Event Hubs | `identity` | 2.8% | $2.72 | 3.01 |
| `data` | Registry and traces | Azure Storage | `ingest` | 37.0% | $36.52 | 42.35 |
| `enrich` | Live context | Functions | `data`, `identity` | 3.3% | $3.01 | 8.03 |
| `training` | Training pipeline | Azure ML | `enrich` | 0.1% | $10.13 | 2.83 |
| `registry` | Version registry | Azure ML | `training` | 2.6% | $2.43 | 3.01 |
| `rules` | Policy checks | Functions | `enrich`, `identity` | 2.1% | $1.43 | 2.00 |
| `app` | Control service | Container Apps | `rules`, `identity` | 33.3% | $84.00 | 36.75 |
| `router` | Model selection | API Management | `app` | 2.4% | $2.72 | 3.01 |
| `model` | LLM inference | GPT-4o mini | `router`, `registry` | 14.2% | $124.20 | 398.47 |
| `evaluate` | Quality evaluation | AI Foundry | `model`, `data` | 4.2% | $5.16 | 11.05 |
| `guard` | Guardrails | Content Safety | `evaluate` | 15.2% | $12.96 | 28.50 |
| `delivery` | Release decision | Event Grid | `guard` | 2.8% | $1.72 | 5.01 |
| `notify` | Operations alert | Event Grid | `evaluate` | 3.0% | $1.43 | 4.01 |
| `monitor` | Monitoring | Azure Monitor | `delivery`, `notify` | 6.1% | $15.60 | 6.04 |

</details>

- **Synthetic inputs.** `release` takes `shadow`, `canary`, `stable`. `traffic_pct` ranges from 1 to 100.
- **Sample record.** `{"example":"SIM-1-53747","release":"canary","traffic_pct":35,"authorized":true}`
- **Evaluation.** High traffic pct · `traffic_pct ≥ 91`. Check traffic pct against registry and traces before accepting release decision.
- **FinOps.** `training` · Amortized training jobs / request × 0.02. 14,400 monthly units × $9.00 per million + $10.00 fixed = $10.13.
- **Monitoring.** `evaluate` · Quality evaluation p95 for release decision · Alert above 264 ms.
- **Acceptance exercise.** Lower quality only for a low-volume language in the canary. Pause rollout before raising the traffic share.
- **Business target.** Restore the prior serving version within five minutes of a failed gate.

### 007 Security alert triage

[Studio](http://localhost:3000/#/studio/security) · [Brief](http://localhost:3000/#/studio/security/brief) · [Walkthrough](http://localhost:3000/#/studio/security/build) · [Data](http://localhost:3000/#/lab/security/data) · [Evals](http://localhost:3000/#/lab/security/evals) · [Observability](http://localhost:3000/#/lab/security/observe) · [FinOps](http://localhost:3000/#/lab/security/cost) · [Back to index](#scenario-index)

Group related defensive alerts, pull asset ownership and prepare an evidence timeline for a security analyst.

**Azure · GPT-4o mini · Advanced**

650 daily users or producers × 36 requests each. The design uses 2 service replicas and 2 quota units. Modeled peak demand reaches 4.88 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $929.21 | $4,600.00 | 1,683.09 ms | 3,500 ms | `model` · 44.9% |

**Critical path**

`client` → `gateway` → `identity` → `stream` → `ingest` → `data` → `graph` → `search` → `app` → `tool` → `model` → `guard` → `archive` → `audit` → `monitor`

<details>
<summary>Directed flow and component estimates · 17 components · 21 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 650 / day | Start | 2.2% | $0.00 | 30.07 |
| `gateway` | API gateway | API Management | `client` | 4.9% | $37.11 | 15.08 |
| `identity` | Identity | Microsoft Entra ID | `gateway` | 3.3% | $15.65 | 12.04 |
| `stream` | Ordered event log | Stream Analytics | `identity` | 1.5% | $11.40 | 6.01 |
| `ingest` | Source connectors | Event Hubs | `stream` | 2.0% | $4.70 | 3.01 |
| `data` | Alerts and asset records | Azure Storage | `ingest` | 40.6% | $66.85 | 64.11 |
| `graph` | Relationship graph | Cosmos DB | `data` | 8.1% | $16.32 | 20.97 |
| `index` | Field index | AI Search | `data` | 2.4% | $7.26 | 6.01 |
| `search` | Path search | AI Search | `graph`, `index` | 2.4% | $7.40 | 8.02 |
| `app` | Task planner | Container Apps | `search` | 24.4% | $168.00 | 36.13 |
| `tool` | Read-only tools | Logic Apps | `app`, `data` | 3.0% | $5.83 | 16.05 |
| `model` | LLM inference | GPT-4o mini | `tool` | 44.9% | $539.14 | 1,430.23 |
| `guard` | Guardrails | Content Safety | `model` | 11.1% | $12.64 | 28.35 |
| `notify` | Notification | Event Grid | `guard` | 2.2% | $2.42 | 4.01 |
| `archive` | Revision archive | Blob Archive | `guard`, `data` | 2.0% | $4.42 | 4.01 |
| `audit` | Audit trail | Blob Storage | `archive`, `identity` | 1.5% | $2.56 | 3.00 |
| `monitor` | Monitoring | Azure Monitor | `audit`, `notify` | 4.4% | $27.51 | 6.03 |

</details>

- **Synthetic inputs.** `event` takes `access change`, `login anomaly`, `policy alert`. `event_count` ranges from 1 to 120.
- **Sample record.** `{"example":"SIM-1-61813","event":"login anomaly","event_count":70,"authorized":true}`
- **Evaluation.** event exception · `event = access change`. Review access change records before releasing triage case.
- **FinOps.** `graph` · Relationship expansions / request × 3. 2,106,000 monthly units × $3.00 per million + $10.00 fixed = $16.32.
- **Monitoring.** `graph` · Relationship graph p95 for triage case · Alert above 630 ms.
- **Acceptance exercise.** Include misleading instructions in an event description. Preserve them as quoted evidence and keep the case open.
- **Business target.** At least 95% of high-priority alerts reach an analyst within five minutes.

### 008 Commercial document intake

[Studio](http://localhost:3000/#/studio/intake) · [Brief](http://localhost:3000/#/studio/intake/brief) · [Walkthrough](http://localhost:3000/#/studio/intake/build) · [Data](http://localhost:3000/#/lab/intake/data) · [Evals](http://localhost:3000/#/lab/intake/evals) · [Observability](http://localhost:3000/#/lab/intake/observe) · [FinOps](http://localhost:3000/#/lab/intake/cost) · [Back to index](#scenario-index)

Sort incoming application packets and flag missing schedules before an underwriter starts a review.

**Azure · GPT-4o mini · Intermediate**

950 daily users or producers × 20 requests each. The design uses 1 service replica and 1 quota unit. Modeled peak demand reaches 2.64 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $483.93 | $4,500.00 | 812.19 ms | 8,000 ms | `model` · 33.5% |

**Critical path**

`client` → `gateway` → `identity` → `ingest` → `ocr` → `transform` → `redact` → `data` → `index` → `rules` → `app` → `model` → `guard` → `delivery` → `archive` → `audit` → `monitor`

<details>
<summary>Directed flow and component estimates · 17 components · 19 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 950 / day | Start | 2.4% | $0.00 | 30.07 |
| `gateway` | API gateway | API Management | `client` | 5.3% | $36.71 | 15.08 |
| `identity` | Purpose & access | Microsoft Entra ID | `gateway` | 3.5% | $15.95 | 12.04 |
| `ingest` | Media intake | Event Hubs | `identity` | 2.2% | $2.57 | 3.01 |
| `ocr` | Layout & OCR | Document Intel | `ingest` | 5.9% | $14.26 | 34.15 |
| `transform` | Normalize fields | Data Factory | `ocr` | 2.6% | $3.68 | 7.02 |
| `redact` | Sensitive data filter | AI Language | `transform` | 2.9% | $3.71 | 7.02 |
| `data` | Scanned applications | Azure Storage | `redact` | 29.3% | $34.12 | 41.66 |
| `index` | Field index | AI Search | `data` | 2.6% | $4.03 | 6.02 |
| `rules` | Policy checks | Functions | `index`, `identity` | 1.6% | $1.34 | 2.00 |
| `app` | Workflow | Container Apps | `rules` | 26.4% | $84.00 | 36.25 |
| `model` | LLM inference | GPT-4o mini | `app` | 33.5% | $253.08 | 571.42 |
| `guard` | Guardrails | Content Safety | `model` | 12.0% | $10.26 | 28.38 |
| `delivery` | Validated packet | Event Grid | `guard` | 2.2% | $1.57 | 5.01 |
| `archive` | Revision archive | Blob Archive | `delivery`, `data` | 2.2% | $2.34 | 4.01 |
| `audit` | Audit trail | Blob Storage | `archive`, `identity` | 1.6% | $1.46 | 3.01 |
| `monitor` | Monitoring | Azure Monitor | `audit` | 4.8% | $14.85 | 6.03 |

</details>

- **Synthetic inputs.** `form` takes `application`, `schedule`, `statement`. `page_count` ranges from 1 to 64.
- **Sample record.** `{"example":"SIM-1-78208","form":"schedule","page_count":61,"authorized":true}`
- **Evaluation.** High page count · `page_count ≥ 58`. Check page count against scanned applications before accepting validated packet.
- **FinOps.** `ocr` · Scanned pages / request × 2. 1,140,000 monthly units × $9.00 per million + $4.00 fixed = $14.26.
- **Monitoring.** `ocr` · Layout & OCR p95 for validated packet · Alert above 2,000 ms.
- **Acceptance exercise.** Interleave pages from two applicants. Quarantine pages whose account identifiers conflict.
- **Business target.** Fewer than 1% of incomplete packets marked ready.

### 009 Supplier bid comparison

[Studio](http://localhost:3000/#/studio/procurement) · [Brief](http://localhost:3000/#/studio/procurement/brief) · [Walkthrough](http://localhost:3000/#/studio/procurement/build) · [Data](http://localhost:3000/#/lab/procurement/data) · [Evals](http://localhost:3000/#/lab/procurement/evals) · [Observability](http://localhost:3000/#/lab/procurement/observe) · [FinOps](http://localhost:3000/#/lab/procurement/cost) · [Back to index](#scenario-index)

Normalize vendor bids into a comparison matrix with supporting extracts for a sourcing committee.

**Azure · GPT-4o mini · Intermediate**

600 daily users or producers × 8 requests each. The design uses 1 service replica and 1 quota unit. Modeled peak demand reaches 1.00 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $260.82 | $2,000.00 | 909.96 ms | 7,500 ms | `app` · 10.0% |

**Critical path**

`client` → `gateway` → `identity` → `ocr` → `transform` → `data` → `embed` → `vector` → `search` → `rerank` → `enrich` → `reconcile` → `app` → `model` → `guard` → `monitor`

<details>
<summary>Directed flow and component estimates · 18 components · 21 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 600 / day | Start | 0.9% | $0.00 | 30.03 |
| `gateway` | API gateway | API Management | `client` | 2.0% | $35.43 | 15.03 |
| `identity` | Identity | Microsoft Entra ID | `gateway` | 1.3% | $15.60 | 12.02 |
| `cache` | Scoped cache | Azure Redis | `identity` | 1.5% | $14.29 | 4.01 |
| `ocr` | Layout & OCR | Document Intel | `identity` | 1.8% | $6.07 | 34.00 |
| `transform` | Normalize fields | Data Factory | `ocr` | 0.8% | $3.14 | 7.01 |
| `data` | Bid documents | Azure AI Search | `transform` | 8.9% | $26.84 | 40.39 |
| `embed` | Embedding encoder | Azure OpenAI | `data` | 0.9% | $4.46 | 15.01 |
| `vector` | Vector store | AI Search | `embed` | 0.7% | $4.29 | 9.01 |
| `index` | Field index | AI Search | `data` | 0.8% | $3.21 | 6.00 |
| `search` | Hybrid search | AI Search | `vector`, `index` | 0.8% | $3.23 | 8.01 |
| `rerank` | Candidate ranking | AI Search | `search` | 0.8% | $3.35 | 12.01 |
| `enrich` | Live context | Functions | `rerank`, `identity` | 0.8% | $2.16 | 8.01 |
| `reconcile` | Source reconciliation | Data Factory | `enrich`, `data` | 0.8% | $2.12 | 6.00 |
| `app` | Query orchestration | Container Apps | `reconcile`, `cache` | 10.0% | $84.00 | 35.39 |
| `model` | LLM inference | GPT-4o mini | `app` | 5.8% | $37.32 | 643.91 |
| `guard` | Guardrails | Content Safety | `model` | 4.5% | $2.59 | 28.13 |
| `monitor` | Monitoring | Azure Monitor | `guard` | 1.8% | $12.72 | 6.01 |

</details>

- **Synthetic inputs.** `pricing` takes `monthly`, `annual`, `per unit`. `quote_usd` ranges from 150 to 48,000.
- **Sample record.** `{"example":"SIM-1-50242","pricing":"annual","quote_usd":12579,"authorized":true}`
- **Evaluation.** High quote usd · `quote_usd ≥ 43215`. Check quote usd against bid documents before accepting comparison matrix.
- **FinOps.** `ocr` · Scanned pages / request × 2. 230,400 monthly units × $9.00 per million + $4.00 fixed = $6.07.
- **Monitoring.** `ocr` · Layout & OCR p95 for comparison matrix · Alert above 1,875 ms.
- **Acceptance exercise.** Compare a monthly quote with a multiyear quote in another currency. Record exchange date and show both original amounts.
- **Business target.** All scored requirements have page evidence or an explicit missing value.

### 010 Legacy modernization planner

[Studio](http://localhost:3000/#/studio/migration) · [Brief](http://localhost:3000/#/studio/migration/brief) · [Walkthrough](http://localhost:3000/#/studio/migration/build) · [Data](http://localhost:3000/#/lab/migration/data) · [Evals](http://localhost:3000/#/lab/migration/evals) · [Observability](http://localhost:3000/#/lab/migration/observe) · [FinOps](http://localhost:3000/#/lab/migration/cost) · [Back to index](#scenario-index)

Group dependent applications into migration waves and identify where engineering sign-off is still needed.

**Azure · GPT-4o mini · Advanced**

850 daily users or producers × 7 requests each. The design uses 1 service replica and 1 quota unit. Modeled peak demand reaches 1.24 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $336.85 | $2,800.00 | 1,618.01 ms | 9,000 ms | `model` · 22.8% |

**Critical path**

`client` → `gateway` → `identity` → `data` → `graph` → `search` → `enrich` → `rules` → `app` → `tool` → `model` → `guard` → `approval` → `delivery` → `monitor`

<details>
<summary>Directed flow and component estimates · 15 components · 19 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 850 / day | Start | 1.1% | $0.00 | 30.03 |
| `gateway` | API gateway | API Management | `client` | 2.5% | $35.54 | 15.04 |
| `identity` | Identity | Microsoft Entra ID | `gateway` | 1.7% | $15.85 | 12.02 |
| `data` | Application inventory | Azure Storage | `identity` | 20.7% | $29.28 | 61.56 |
| `graph` | Relationship graph | Cosmos DB | `data` | 4.1% | $6.61 | 20.87 |
| `search` | Path search | AI Search | `graph` | 1.2% | $3.36 | 8.01 |
| `enrich` | Live context | Functions | `search`, `identity` | 1.2% | $2.25 | 8.01 |
| `rules` | Policy checks | Functions | `enrich`, `identity` | 0.8% | $1.11 | 2.00 |
| `app` | Task planner | Container Apps | `rules`, `identity` | 12.4% | $84.00 | 35.50 |
| `tool` | Read-only tools | Logic Apps | `app`, `data` | 1.5% | $2.46 | 16.03 |
| `model` | LLM inference | GPT-4o mini | `tool` | 22.8% | $137.09 | 1,361.75 |
| `guard` | Guardrails | Content Safety | `model` | 5.6% | $3.21 | 28.17 |
| `approval` | Human approval | Logic Apps | `guard`, `identity` | 0.2% | $2.02 | 8.00 |
| `delivery` | Migration waves | Event Grid | `approval` | 1.0% | $1.18 | 5.01 |
| `monitor` | Monitoring | Azure Monitor | `delivery` | 2.3% | $12.89 | 6.01 |

</details>

- **Synthetic inputs.** `runtime` takes `mainframe`, `container`, `VM`. `dependencies` ranges from 1 to 34.
- **Sample record.** `{"example":"SIM-1-02167","runtime":"VM","dependencies":27,"authorized":true}`
- **Evaluation.** High dependencies · `dependencies ≥ 31`. Check dependencies against application inventory before accepting migration waves.
- **FinOps.** `graph` · Relationship expansions / request × 3. 535,500 monthly units × $3.00 per million + $5.00 fixed = $6.61.
- **Monitoring.** `graph` · Relationship graph p95 for migration waves · Alert above 1,620 ms.
- **Acceptance exercise.** Introduce a month-end dependency that reverses the proposed order. Block approval and identify both owners.
- **Business target.** No unresolved critical dependency in an approved wave.

### 011 Campus energy forecasting

[Studio](http://localhost:3000/#/studio/energy) · [Brief](http://localhost:3000/#/studio/energy/brief) · [Walkthrough](http://localhost:3000/#/studio/energy/build) · [Data](http://localhost:3000/#/lab/energy/data) · [Evals](http://localhost:3000/#/lab/energy/evals) · [Observability](http://localhost:3000/#/lab/energy/observe) · [FinOps](http://localhost:3000/#/lab/energy/cost) · [Back to index](#scenario-index)

Estimate next-day demand across office campuses so facility teams can adjust plans before peak tariffs apply.

**Azure · XGBoost · Intermediate**

800 daily users or producers × 96 requests each. The design uses 2 service replicas and 1 quota unit. Modeled peak demand reaches 8.00 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $493.45 | $1,900.00 | 58.85 ms | 2,000 ms | `app` · 40.0% |

**Critical path**

`client` → `gateway` → `identity` → `stream` → `data` → `enrich` → `feature` → `app` → `model` → `forecast` → `rules` → `guard` → `delivery` → `monitor`

<details>
<summary>Directed flow and component estimates · 14 components · 15 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 800 / day | Start | 3.6% | $0.00 | 4.52 |
| `gateway` | API gateway | API Management | `client` | 8.0% | $41.91 | 2.27 |
| `identity` | Identity | Microsoft Entra ID | `gateway` | 5.3% | $15.80 | 1.81 |
| `stream` | Event windows | Stream Analytics | `identity` | 2.5% | $14.61 | 0.90 |
| `data` | Meters and weather | Azure ML | `stream` | 22.2% | $68.43 | 3.09 |
| `enrich` | Live context | Functions | `data`, `identity` | 4.0% | $7.23 | 1.20 |
| `feature` | Windowed features | Azure ML | `enrich` | 3.3% | $8.76 | 0.90 |
| `app` | Scoring service | Container Apps | `feature` | 40.0% | $168.00 | 5.60 |
| `model` | ML endpoint | XGBoost | `app` | 33.3% | $55.30 | 29.40 |
| `forecast` | Forecast intervals | Azure ML | `model`, `feature` | 15.0% | $28.74 | 2.91 |
| `rules` | Decision thresholds | Functions | `forecast` | 2.5% | $3.38 | 0.30 |
| `guard` | Guardrails | Content Safety | `rules` | 18.2% | $41.47 | 4.29 |
| `delivery` | Demand forecast | Event Grid | `guard` | 3.3% | $4.30 | 0.75 |
| `monitor` | Monitoring | Azure Monitor | `delivery` | 7.3% | $35.52 | 0.91 |

</details>

- **Synthetic inputs.** `building` takes `office`, `lab`, `warehouse`. `peak_kw` ranges from 45 to 810.
- **Sample record.** `{"example":"SIM-1-73990","building":"lab","peak_kw":535,"authorized":true}`
- **Evaluation.** High peak kw · `peak_kw ≥ 734`. Check peak kw against meters and weather before accepting demand forecast.
- **FinOps.** `forecast` · Forecast horizons / request × 3. 6,912,000 monthly units × $3.00 per million + $8.00 fixed = $28.74.
- **Monitoring.** `forecast` · Forecast intervals p95 for demand forecast · Alert above 560 ms.
- **Acceptance exercise.** Replay a heat wave using weather forecasts available the evening before. Show the error band for each campus.
- **Business target.** Peak-hour weighted absolute percentage error below 10%.

### 012 Data contract incident desk

[Studio](http://localhost:3000/#/studio/data-quality) · [Brief](http://localhost:3000/#/studio/data-quality/brief) · [Walkthrough](http://localhost:3000/#/studio/data-quality/build) · [Data](http://localhost:3000/#/lab/data-quality/data) · [Evals](http://localhost:3000/#/lab/data-quality/evals) · [Observability](http://localhost:3000/#/lab/data-quality/observe) · [FinOps](http://localhost:3000/#/lab/data-quality/cost) · [Back to index](#scenario-index)

Detect changes to shared datasets and warn owners before downstream AI products consume invalid features.

**Azure · GPT-4o mini · Advanced**

1,500 daily users or producers × 16 requests each. The design uses 1 service replica and 1 quota unit. Modeled peak demand reaches 3.33 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $358.74 | $3,300.00 | 616.49 ms | 1,800 ms | `data` · 37.0% |

**Critical path**

`client` → `gateway` → `identity` → `stream` → `transform` → `data` → `graph` → `search` → `rules` → `app` → `router` → `model` → `guard` → `monitor`

<details>
<summary>Directed flow and component estimates · 15 components · 16 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 1,500 / day | Start | 3.0% | $0.00 | 30.09 |
| `gateway` | API gateway | API Management | `client` | 6.7% | $37.16 | 15.11 |
| `identity` | Identity | Microsoft Entra ID | `gateway` | 4.4% | $16.50 | 12.06 |
| `stream` | Ordered event log | Stream Analytics | `identity` | 2.1% | $6.44 | 6.01 |
| `transform` | Normalize fields | Data Factory | `stream` | 3.3% | $3.86 | 7.02 |
| `data` | Lineage and schemas | Azure Storage | `transform` | 37.0% | $36.52 | 42.35 |
| `graph` | Relationship graph | Cosmos DB | `data` | 11.1% | $11.48 | 21.04 |
| `search` | Path search | AI Search | `graph` | 3.3% | $4.44 | 8.03 |
| `rules` | Policy checks | Functions | `search`, `identity` | 2.1% | $1.43 | 2.00 |
| `app` | Control service | Container Apps | `rules` | 33.3% | $84.00 | 36.75 |
| `router` | Model selection | API Management | `app` | 2.4% | $2.72 | 3.01 |
| `model` | LLM inference | GPT-4o mini | `router` | 14.2% | $124.20 | 398.47 |
| `guard` | Guardrails | Content Safety | `model` | 15.2% | $12.96 | 28.50 |
| `notify` | Operations alert | Event Grid | `model` | 3.0% | $1.43 | 4.01 |
| `monitor` | Monitoring | Azure Monitor | `guard`, `notify` | 6.1% | $15.60 | 6.04 |

</details>

- **Synthetic inputs.** `contract` takes `inventory`, `orders`, `pricing`. `null_rows` ranges from 0 to 60.
- **Sample record.** `{"example":"SIM-1-61503","contract":"pricing","null_rows":3,"authorized":true}`
- **Evaluation.** High null rows · `null_rows ≥ 54`. Check null rows against lineage and schemas before accepting impact report.
- **FinOps.** `graph` · Relationship expansions / request × 3. 2,160,000 monthly units × $3.00 per million + $5.00 fixed = $11.48.
- **Monitoring.** `stream` · Ordered event log p95 for impact report · Alert above 270 ms.
- **Acceptance exercise.** Change a currency column from dollars to cents without changing its type. Quarantine the batch and show affected consumers.
- **Business target.** Block all incompatible schema changes in a controlled replay.

### 013 Proposal drafting workspace

[Studio](http://localhost:3000/#/studio/proposals) · [Brief](http://localhost:3000/#/studio/proposals/brief) · [Walkthrough](http://localhost:3000/#/studio/proposals/build) · [Data](http://localhost:3000/#/lab/proposals/data) · [Evals](http://localhost:3000/#/lab/proposals/evals) · [Observability](http://localhost:3000/#/lab/proposals/observe) · [FinOps](http://localhost:3000/#/lab/proposals/cost) · [Back to index](#scenario-index)

Draft a client proposal from approved capabilities and a tender brief while tracking the source of every commitment.

**Azure · GPT-4o mini · Intermediate**

2,000 daily users or producers × 10 requests each. The design uses 1 service replica and 1 quota unit. Modeled peak demand reaches 3.47 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $609.29 | $3,900.00 | 1,673.97 ms | 6,000 ms | `model` · 41.2% |

**Critical path**

`client` → `gateway` → `identity` → `ingest` → `data` → `app` → `model` → `rules` → `guard` → `approval` → `delivery` → `monitor`

<details>
<summary>Directed flow and component estimates · 13 components · 14 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 2,000 / day | Start | 3.2% | $0.00 | 30.10 |
| `gateway` | API gateway | API Management | `client` | 6.9% | $36.80 | 15.11 |
| `identity` | Identity | Microsoft Entra ID | `gateway` | 4.6% | $17.00 | 12.06 |
| `cache` | Scoped cache | Azure Redis | `identity` | 5.3% | $15.20 | 4.02 |
| `ingest` | Source connectors | Event Hubs | `identity` | 2.9% | $2.60 | 3.01 |
| `data` | Approved credentials | Azure Storage | `ingest` | 18.3% | $29.56 | 20.45 |
| `app` | Workflow | Container Apps | `data`, `cache` | 34.7% | $84.00 | 36.86 |
| `model` | LLM inference | GPT-4o mini | `app` | 41.2% | $393.30 | 1,506.79 |
| `rules` | Output rules | Functions | `model` | 2.1% | $1.34 | 2.00 |
| `guard` | Guardrails | Content Safety | `rules` | 15.8% | $10.80 | 28.52 |
| `approval` | Human approval | Logic Apps | `guard`, `identity` | 0.7% | $2.09 | 8.01 |
| `delivery` | Proposal draft | Event Grid | `approval` | 2.9% | $1.60 | 5.01 |
| `monitor` | Monitoring | Azure Monitor | `delivery` | 6.3% | $15.00 | 6.04 |

</details>

- **Synthetic inputs.** `section` takes `scope`, `timeline`, `credentials`. `evidence_count` ranges from 1 to 14.
- **Sample record.** `{"example":"SIM-1-69031","section":"timeline","evidence_count":12,"authorized":true}`
- **Evaluation.** Low evidence count · `evidence_count ≤ 2`. Check evidence count against approved credentials before accepting proposal draft.
- **FinOps.** `delivery` · Output deliveries / request × 1. 600,000 monthly units × $1.00 per million + $1.00 fixed = $1.60.
- **Monitoring.** `delivery` · Proposal draft p95 for proposal draft · Alert above 600 ms.
- **Acceptance exercise.** Remove reuse permission from a case study after drafting. Highlight all affected sentences before export.
- **Business target.** Every numeric claim links to an approved reference.

### 014 Financial close reconciliation

[Studio](http://localhost:3000/#/studio/reconcile) · [Brief](http://localhost:3000/#/studio/reconcile/brief) · [Walkthrough](http://localhost:3000/#/studio/reconcile/build) · [Data](http://localhost:3000/#/lab/reconcile/data) · [Evals](http://localhost:3000/#/lab/reconcile/evals) · [Observability](http://localhost:3000/#/lab/reconcile/observe) · [FinOps](http://localhost:3000/#/lab/reconcile/cost) · [Back to index](#scenario-index)

Explain unmatched balances across regional ledgers and prepare exceptions for independent review at period close.

**Azure · GPT-4o mini · Advanced**

500 daily users or producers × 30 requests each. The design uses 1 service replica and 1 quota unit. Modeled peak demand reaches 3.13 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $558.54 | $3,200.00 | 1,747.37 ms | 4,500 ms | `model` · 57.5% |

**Critical path**

`client` → `gateway` → `identity` → `queue` → `redact` → `data` → `rules` → `reconcile` → `app` → `tool` → `model` → `guard` → `ledger` → `audit` → `monitor`

<details>
<summary>Directed flow and component estimates · 16 components · 21 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 500 / day | Start | 2.8% | $0.00 | 30.09 |
| `gateway` | API gateway | API Management | `client` | 6.3% | $36.35 | 15.10 |
| `identity` | Purpose & access | Microsoft Entra ID | `gateway` | 4.2% | $15.50 | 12.05 |
| `queue` | Durable work queue | Service Bus | `identity` | 2.0% | $1.18 | 4.01 |
| `redact` | Sensitive data filter | AI Language | `queue` | 3.5% | $3.35 | 7.03 |
| `data` | Ledger snapshots | Azure Storage | `redact` | 52.1% | $35.80 | 66.52 |
| `rules` | Policy checks | Functions | `data`, `identity` | 2.0% | $1.27 | 2.00 |
| `reconcile` | Source reconciliation | Data Factory | `rules`, `data` | 3.1% | $2.45 | 6.02 |
| `app` | Task planner | Container Apps | `reconcile`, `identity` | 31.3% | $84.00 | 36.59 |
| `tool` | Read-only tools | Logic Apps | `app`, `data` | 7.8% | $4.34 | 22.82 |
| `model` | LLM inference | GPT-4o mini | `tool` | 57.5% | $345.60 | 1,501.62 |
| `guard` | Guardrails | Content Safety | `model` | 14.2% | $8.10 | 28.46 |
| `delivery` | Exception queue | Event Grid | `guard` | 2.6% | $1.45 | 5.01 |
| `ledger` | Cost reconciliation | Azure SQL | `guard` | 3.5% | $3.54 | 6.02 |
| `audit` | Audit trail | Blob Storage | `delivery`, `identity`, `ledger` | 2.0% | $1.36 | 3.01 |
| `monitor` | Monitoring | Azure Monitor | `audit` | 5.7% | $14.25 | 6.04 |

</details>

- **Synthetic inputs.** `ledger` takes `receivables`, `cash`, `payables`. `variance_cents` ranges from -8,500 to 8,500.
- **Sample record.** `{"example":"SIM-1-65372","ledger":"payables","variance_cents":-7624,"authorized":true}`
- **Evaluation.** High variance cents · `variance_cents ≥ 6800`. Check variance cents against ledger snapshots before accepting exception queue.
- **FinOps.** `tool` · External tool calls / request × 2. 900,000 monthly units × $2.60 per million + $2.00 fixed = $4.34.
- **Monitoring.** `ledger` · Cost reconciliation p95 for exception queue · Alert above 450 ms.
- **Acceptance exercise.** Supply a reused journal ID across two entities. Keep both items distinct and prevent double matching.
- **Business target.** All proposed matches balance to the smallest currency unit.

### 015 Employee absence desk

[Studio](http://localhost:3000/#/studio/leave) · [Brief](http://localhost:3000/#/studio/leave/brief) · [Walkthrough](http://localhost:3000/#/studio/leave/build) · [Data](http://localhost:3000/#/lab/leave/data) · [Evals](http://localhost:3000/#/lab/leave/evals) · [Observability](http://localhost:3000/#/lab/leave/observe) · [FinOps](http://localhost:3000/#/lab/leave/cost) · [Back to index](#scenario-index)

Check leave balances and submit time-off requests to the right approver across regional holiday calendars.

**Azure · GPT-4o mini · Foundation**

6,000 daily users or producers × 3 requests each. The design uses 1 service replica and 1 quota unit. Modeled peak demand reaches 3.75 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $647.23 | $2,300.00 | 1,885.09 ms | 2,200 ms | `model` · 69.0% |

**Critical path**

`client` → `gateway` → `identity` → `redact` → `data` → `index` → `enrich` → `rules` → `reconcile` → `app` → `tool` → `model` → `guard` → `approval` → `ledger` → `audit` → `monitor`

<details>
<summary>Directed flow and component estimates · 18 components · 26 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 6,000 / day | Start | 3.4% | $0.00 | 30.11 |
| `gateway` | API gateway | API Management | `client` | 7.5% | $36.62 | 15.12 |
| `identity` | Purpose & access | Microsoft Entra ID | `gateway` | 5.0% | $21.00 | 12.06 |
| `redact` | Sensitive data filter | AI Language | `identity` | 4.2% | $3.62 | 7.03 |
| `data` | HR records | Azure Storage | `redact` | 62.5% | $37.96 | 70.00 |
| `index` | Field index | AI Search | `data` | 3.8% | $3.97 | 6.02 |
| `enrich` | Live context | Functions | `index`, `identity` | 3.8% | $2.76 | 8.03 |
| `rules` | Policy checks | Functions | `enrich`, `identity` | 2.3% | $1.32 | 2.00 |
| `reconcile` | Source reconciliation | Data Factory | `rules`, `data` | 3.8% | $2.54 | 6.02 |
| `app` | Task planner | Container Apps | `reconcile`, `identity` | 37.5% | $84.00 | 37.10 |
| `tool` | Bounded tool calls | Logic Apps | `app`, `data` | 9.4% | $4.81 | 22.86 |
| `model` | LLM inference | GPT-4o mini | `tool` | 69.0% | $414.72 | 1,617.07 |
| `guard` | Guardrails | Content Safety | `model` | 17.0% | $9.72 | 28.58 |
| `approval` | Human approval | Logic Apps | `guard`, `identity` | 0.8% | $2.09 | 8.01 |
| `archive` | Revision archive | Blob Archive | `approval`, `data` | 3.1% | $2.32 | 4.01 |
| `ledger` | Usage accounting | Azure SQL | `approval` | 4.2% | $3.65 | 6.03 |
| `audit` | Audit trail | Blob Storage | `archive`, `identity`, `ledger` | 2.3% | $1.43 | 3.01 |
| `monitor` | Monitoring | Azure Monitor | `audit` | 6.8% | $14.70 | 6.04 |

</details>

- **Synthetic inputs.** `leave_type` takes `annual`, `personal`, `study`. `days_requested` ranges from 1 to 12.
- **Sample record.** `{"example":"SIM-1-96963","leave_type":"study","days_requested":6,"authorized":true}`
- **Evaluation.** High days requested · `days_requested ≥ 11`. Check days requested against hr records before accepting leave request.
- **FinOps.** `tool` · External tool calls / request × 2. 1,080,000 monthly units × $2.60 per million + $2.00 fixed = $4.81.
- **Monitoring.** `approval` · Human approval p95 for leave request · Alert above 660 ms.
- **Acceptance exercise.** Drop the first confirmation and retry the request. The same booking ID must come back.
- **Business target.** Zero duplicate bookings in retry tests.

### 016 Training video companion

[Studio](http://localhost:3000/#/studio/lectures) · [Brief](http://localhost:3000/#/studio/lectures/brief) · [Walkthrough](http://localhost:3000/#/studio/lectures/build) · [Data](http://localhost:3000/#/lab/lectures/data) · [Evals](http://localhost:3000/#/lab/lectures/evals) · [Observability](http://localhost:3000/#/lab/lectures/observe) · [FinOps](http://localhost:3000/#/lab/lectures/cost) · [Back to index](#scenario-index)

Turn internal training recordings into chapter notes and let learners jump directly to supporting clips.

**Azure · GPT-4o mini · Foundation**

3,000 daily users or producers × 4 requests each. The design uses 1 service replica and 1 quota unit. Modeled peak demand reaches 2.50 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $336.69 | $2,100.00 | 922.39 ms | 3,500 ms | `app` · 25.0% |

**Critical path**

`client` → `gateway` → `identity` → `ingest` → `transcribe` → `transform` → `data` → `embed` → `vector` → `search` → `rerank` → `app` → `model` → `guard` → `delivery` → `monitor`

<details>
<summary>Directed flow and component estimates · 18 components · 19 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 3,000 / day | Start | 2.3% | $0.00 | 30.07 |
| `gateway` | API gateway | API Management | `client` | 5.0% | $36.08 | 15.08 |
| `identity` | Identity | Microsoft Entra ID | `gateway` | 3.3% | $18.00 | 12.04 |
| `cache` | Scoped cache | Azure Redis | `identity` | 3.8% | $14.72 | 4.02 |
| `batch` | Job scheduler | Azure Batch | `identity` | 1.7% | $3.40 | 7.01 |
| `ingest` | Media intake | Event Hubs | `identity` | 2.1% | $2.36 | 3.01 |
| `transcribe` | Speech recognition | AI Speech | `ingest` | 6.7% | $12.91 | 43.61 |
| `transform` | Frame processing | Data Factory | `transcribe` | 2.0% | $3.35 | 7.01 |
| `data` | Course transcripts | Azure AI Search | `transform`, `batch` | 22.2% | $29.61 | 41.14 |
| `embed` | Embedding encoder | Azure OpenAI | `data` | 2.2% | $5.15 | 15.03 |
| `vector` | Vector store | AI Search | `embed` | 1.7% | $4.72 | 9.02 |
| `search` | Source search | AI Search | `vector` | 2.0% | $3.58 | 8.02 |
| `rerank` | Candidate ranking | AI Search | `search` | 2.0% | $3.86 | 12.02 |
| `app` | Query orchestration | Container Apps | `rerank`, `cache` | 25.0% | $84.00 | 36.17 |
| `model` | LLM inference | GPT-4o mini | `app` | 14.4% | $93.31 | 650.77 |
| `guard` | Guardrails | Content Safety | `model` | 11.4% | $6.48 | 28.36 |
| `delivery` | Chapter notes | Event Grid | `guard` | 2.1% | $1.36 | 5.01 |
| `monitor` | Monitoring | Azure Monitor | `delivery` | 4.5% | $13.80 | 6.03 |

</details>

- **Synthetic inputs.** `chapter` takes `intro`, `demo`, `recap`. `start_sec` ranges from 0 to 2,700.
- **Sample record.** `{"example":"SIM-1-70803","chapter":"recap","start_sec":838,"authorized":true}`
- **Evaluation.** High start sec · `start_sec ≥ 2430`. Check start sec against course transcripts before accepting chapter notes.
- **FinOps.** `transcribe` · Speech segments / request × 3. 864,000 monthly units × $8.00 per million + $6.00 fixed = $12.91.
- **Monitoring.** `transcribe` · Speech recognition p95 for chapter notes · Alert above 980 ms.
- **Acceptance exercise.** Remove the opening minute of a video. Invalidate previous chapter links and rebuild the notes.
- **Business target.** At least 90% of citations within ten seconds of the supporting clip.

### 017 Returns and exchanges agent

[Studio](http://localhost:3000/#/studio/returns) · [Brief](http://localhost:3000/#/studio/returns/brief) · [Walkthrough](http://localhost:3000/#/studio/returns/build) · [Data](http://localhost:3000/#/lab/returns/data) · [Evals](http://localhost:3000/#/lab/returns/evals) · [Observability](http://localhost:3000/#/lab/returns/observe) · [FinOps](http://localhost:3000/#/lab/returns/cost) · [Back to index](#scenario-index)

Resolve routine returns with order evidence and policy checks while escalating exceptions to a specialist.

**Azure · GPT-4o mini · Intermediate**

8,000 daily users or producers × 4 requests each. The design uses 2 service replicas and 2 quota units. Modeled peak demand reaches 6.67 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $1,143.64 | $4,200.00 | 1,806.51 ms | 2,800 ms | `model` · 61.3% |

**Critical path**

`client` → `gateway` → `identity` → `data` → `embed` → `vector` → `enrich` → `rules` → `reconcile` → `app` → `tool` → `model` → `guard` → `approval` → `archive` → `audit` → `monitor`

<details>
<summary>Directed flow and component estimates · 18 components · 26 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Conversation | 8,000 / day | Start | 3.0% | $0.00 | 30.09 |
| `gateway` | API gateway | API Management | `client` | 6.7% | $37.88 | 15.11 |
| `identity` | Identity | Microsoft Entra ID | `gateway` | 4.4% | $23.00 | 12.06 |
| `data` | Orders and policies | Azure Storage | `identity` | 55.6% | $73.04 | 67.50 |
| `embed` | Embedding encoder | Azure OpenAI | `data` | 3.7% | $11.84 | 15.06 |
| `vector` | Vector store | AI Search | `embed` | 2.8% | $10.40 | 9.03 |
| `enrich` | Session history | Functions | `vector`, `identity` | 3.3% | $5.34 | 8.03 |
| `rules` | Policy checks | Functions | `enrich`, `identity` | 2.1% | $2.58 | 2.00 |
| `reconcile` | Source reconciliation | Data Factory | `rules`, `data` | 3.3% | $4.96 | 6.02 |
| `app` | Task planner | Container Apps | `reconcile`, `identity` | 33.3% | $168.00 | 36.75 |
| `tool` | Bounded tool calls | Logic Apps | `app`, `data` | 8.3% | $8.99 | 22.83 |
| `model` | LLM inference | GPT-4o mini | `tool` | 61.3% | $737.28 | 1,532.47 |
| `guard` | Guardrails | Content Safety | `model` | 15.2% | $17.28 | 28.50 |
| `approval` | Human approval | Logic Apps | `guard`, `identity` | 1.5% | $4.32 | 8.01 |
| `notify` | Notification | Event Grid | `approval` | 3.0% | $2.58 | 4.01 |
| `archive` | Revision archive | Blob Archive | `approval`, `data` | 2.8% | $4.58 | 4.01 |
| `audit` | Audit trail | Blob Storage | `archive`, `identity` | 2.1% | $2.77 | 3.01 |
| `monitor` | Monitoring | Azure Monitor | `audit`, `notify` | 6.1% | $28.80 | 6.04 |

</details>

- **Synthetic inputs.** `reason` takes `size`, `damage`, `wrong item`. `order_age_days` ranges from 1 to 55.
- **Sample record.** `{"example":"SIM-1-28532","reason":"size","order_age_days":25,"authorized":true}`
- **Evaluation.** reason exception · `reason = damage`. Review damage records before releasing return authorization.
- **FinOps.** `tool` · External tool calls / request × 2. 1,920,000 monthly units × $2.60 per million + $4.00 fixed = $8.99.
- **Monitoring.** `tool` · Bounded tool calls p95 for return authorization · Alert above 840 ms.
- **Acceptance exercise.** Change the return window after purchase. Apply the original terms and send disputed charges to review.
- **Business target.** Every exception reaches an authorized reviewer.

### 018 Live catalog concierge

[Studio](http://localhost:3000/#/studio/commerce) · [Brief](http://localhost:3000/#/studio/commerce/brief) · [Walkthrough](http://localhost:3000/#/studio/commerce/build) · [Data](http://localhost:3000/#/lab/commerce/data) · [Evals](http://localhost:3000/#/lab/commerce/evals) · [Observability](http://localhost:3000/#/lab/commerce/observe) · [FinOps](http://localhost:3000/#/lab/commerce/cost) · [Back to index](#scenario-index)

Recommend compatible products using catalog knowledge and current, account-specific inventory and prices.

**Azure · GPT-4o mini · Advanced**

20,000 daily users or producers × 5 requests each. The design uses 5 service replicas and 6 quota units. Modeled peak demand reaches 20.83 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $3,334.10 | $11,500.00 | 1,852.02 ms | 2,000 ms | `data` · 69.4% |

**Critical path**

`client` → `gateway` → `identity` → `stream` → `ingest` → `queue` → `data` → `embed` → `vector` → `rerank` → `enrich` → `reconcile` → `app` → `tool` → `model` → `guard` → `ledger` → `monitor`

<details>
<summary>Directed flow and component estimates · 18 components · 21 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 20,000 / day | Start | 3.8% | $0.00 | 30.12 |
| `gateway` | Admission control | API Management | `client` | 8.3% | $44.00 | 15.14 |
| `identity` | Identity | Microsoft Entra ID | `gateway` | 5.6% | $35.00 | 12.07 |
| `stream` | Ordered event log | Stream Analytics | `identity` | 2.6% | $31.00 | 6.02 |
| `ingest` | Source connectors | Event Hubs | `stream` | 3.5% | $13.00 | 3.01 |
| `queue` | Durable work queue | Service Bus | `ingest` | 2.6% | $6.20 | 4.01 |
| `data` | Catalog and inventory | Azure Storage | `queue` | 69.4% | $197.00 | 73.64 |
| `embed` | Embedding encoder | Azure OpenAI | `data` | 4.6% | $32.00 | 15.07 |
| `vector` | Vector store | AI Search | `embed` | 3.5% | $27.50 | 9.03 |
| `rerank` | Candidate ranking | AI Search | `vector` | 4.2% | $24.00 | 12.05 |
| `enrich` | Live context | Functions | `rerank`, `identity` | 4.2% | $14.20 | 8.03 |
| `reconcile` | Source reconciliation | Data Factory | `enrich`, `data` | 4.2% | $13.00 | 6.03 |
| `app` | Task planner | Container Apps | `reconcile` | 41.7% | $420.00 | 37.50 |
| `tool` | Read-only tools | Logic Apps | `app`, `data` | 10.4% | $25.60 | 22.89 |
| `model` | LLM inference | GPT-4o mini | `tool` | 63.9% | $2,304.00 | 1,556.68 |
| `guard` | Guardrails | Content Safety | `model` | 18.9% | $54.00 | 28.65 |
| `ledger` | Cost reconciliation | Azure SQL | `guard` | 4.6% | $18.60 | 6.03 |
| `monitor` | Monitoring | Azure Monitor | `guard`, `ledger` | 7.6% | $75.00 | 6.05 |

</details>

- **Synthetic inputs.** `department` takes `audio`, `laptops`, `displays`. `stock_units` ranges from 0 to 75.
- **Sample record.** `{"example":"SIM-1-77481","department":"laptops","stock_units":14,"authorized":true}`
- **Evaluation.** Low stock units · `stock_units ≤ 7`. Check stock units against catalog and inventory before accepting verified shortlist.
- **FinOps.** `tool` · External tool calls / request × 2. 6,000,000 monthly units × $2.60 per million + $10.00 fixed = $25.60.
- **Monitoring.** `queue` · Durable work queue p95 for verified shortlist · Alert above 240 ms.
- **Acceptance exercise.** End a promotion mid-session. Refresh the price before presenting a checkout link.
- **Business target.** At least 99.5% of quoted prices agree with checkout.

### 019 Refurbished laptop valuation

[Studio](http://localhost:3000/#/studio/valuation) · [Brief](http://localhost:3000/#/studio/valuation/brief) · [Walkthrough](http://localhost:3000/#/studio/valuation/build) · [Data](http://localhost:3000/#/lab/valuation/data) · [Evals](http://localhost:3000/#/lab/valuation/evals) · [Observability](http://localhost:3000/#/lab/valuation/observe) · [FinOps](http://localhost:3000/#/lab/valuation/cost) · [Back to index](#scenario-index)

Estimate resale value from device specifications and condition to help buyers review trade-in offers.

**Azure · XGBoost · Foundation**

7,500 daily users or producers × 3 requests each. The design uses 1 service replica and 1 quota unit. Modeled peak demand reaches 2.34 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $186.93 | $1,300.00 | 50.26 ms | 300 ms | `app` · 23.4% |

**Critical path**

`client` → `identity` → `data` → `feature` → `app` → `model` → `guard` → `delivery` → `monitor`

<details>
<summary>Directed flow and component estimates · 9 components · 8 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Edge producer | 7,500 / day | Start | 2.1% | $0.00 | 4.51 |
| `identity` | Identity | Microsoft Entra ID | `client` | 3.1% | $22.50 | 1.81 |
| `data` | Resale transactions | Azure ML | `identity` | 13.0% | $30.40 | 3.04 |
| `feature` | Feature service | Azure ML | `data` | 3.9% | $4.62 | 1.28 |
| `app` | Scoring service | Container Apps | `feature` | 23.4% | $84.00 | 5.41 |
| `model` | ML endpoint | XGBoost | `app` | 9.8% | $16.20 | 28.30 |
| `guard` | Guardrails | Content Safety | `model` | 10.7% | $12.15 | 4.25 |
| `delivery` | Value range | Event Grid | `guard` | 2.0% | $1.68 | 0.75 |
| `monitor` | Monitoring | Azure Monitor | `delivery` | 4.3% | $15.38 | 0.90 |

</details>

- **Synthetic inputs.** `condition` takes `excellent`, `good`, `fair`. `battery_pct` ranges from 45 to 100.
- **Sample record.** `{"example":"SIM-1-40057","condition":"good","battery_pct":82,"authorized":true}`
- **Evaluation.** Low battery pct · `battery_pct ≤ 50`. Check battery pct against resale transactions before accepting value range.
- **FinOps.** `feature` · Feature reads / request × 2. 1,350,000 monthly units × $1.20 per million + $3.00 fixed = $4.62.
- **Monitoring.** `model` · ML endpoint p95 for value range · Alert above 195 ms.
- **Acceptance exercise.** Send an unseen processor family and a missing battery grade. Flag the estimate for appraisal.
- **Business target.** Median absolute valuation error below $45.

### 020 On-call runbook assistant

[Studio](http://localhost:3000/#/studio/on-call) · [Brief](http://localhost:3000/#/studio/on-call/brief) · [Walkthrough](http://localhost:3000/#/studio/on-call/build) · [Data](http://localhost:3000/#/lab/on-call/data) · [Evals](http://localhost:3000/#/lab/on-call/evals) · [Observability](http://localhost:3000/#/lab/on-call/observe) · [FinOps](http://localhost:3000/#/lab/on-call/cost) · [Back to index](#scenario-index)

Help service engineers distinguish relevant recovery procedures from superficially similar incidents.

**Azure · GPT-4o mini · Advanced**

1,000 daily users or producers × 8 requests each. The design uses 1 service replica and 1 quota unit. Modeled peak demand reaches 1.67 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $284.37 | $2,100.00 | 872.64 ms | 3,000 ms | `app` · 16.7% |

**Critical path**

`client` → `gateway` → `identity` → `ingest` → `data` → `embed` → `vector` → `search` → `rerank` → `app` → `model` → `reconcile` → `guard` → `delivery` → `monitor`

<details>
<summary>Directed flow and component estimates · 18 components · 21 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Conversation | 1,000 / day | Start | 1.5% | $0.00 | 30.05 |
| `gateway` | API gateway | API Management | `client` | 3.3% | $35.72 | 15.05 |
| `identity` | Identity | Microsoft Entra ID | `gateway` | 2.2% | $16.00 | 12.03 |
| `cache` | Scoped cache | Azure Redis | `identity` | 2.6% | $14.48 | 4.01 |
| `ingest` | Source connectors | Event Hubs | `identity` | 1.4% | $2.24 | 3.00 |
| `data` | Runbooks and incidents | Azure AI Search | `ingest` | 14.8% | $28.07 | 40.70 |
| `embed` | Embedding encoder | Azure OpenAI | `data` | 1.5% | $4.77 | 15.02 |
| `vector` | Vector store | AI Search | `embed` | 1.1% | $4.48 | 9.01 |
| `index` | Field index | AI Search | `data` | 1.3% | $3.35 | 6.01 |
| `search` | Hybrid search | AI Search | `vector`, `index` | 1.3% | $3.38 | 8.01 |
| `rerank` | Candidate ranking | AI Search | `search` | 1.3% | $3.58 | 12.02 |
| `app` | Query orchestration | Container Apps | `rerank`, `cache` | 16.7% | $84.00 | 35.70 |
| `model` | LLM inference | GPT-4o mini | `app` | 9.6% | $62.21 | 646.80 |
| `reconcile` | Result reconciliation | Data Factory | `model`, `data` | 1.3% | $2.19 | 6.01 |
| `guard` | Guardrails | Content Safety | `reconcile` | 7.6% | $4.32 | 28.23 |
| `delivery` | Recovery checklist | Event Grid | `guard` | 1.4% | $1.24 | 5.01 |
| `notify` | Operations alert | Event Grid | `reconcile` | 1.5% | $1.14 | 4.01 |
| `monitor` | Monitoring | Azure Monitor | `delivery`, `notify` | 3.0% | $13.20 | 6.02 |

</details>

- **Synthetic inputs.** `service` takes `gateway`, `checkout`, `catalog`. `error_pct` ranges from 1 to 65.
- **Sample record.** `{"example":"SIM-1-49903","service":"gateway","error_pct":39,"authorized":true}`
- **Evaluation.** High error pct · `error_pct ≥ 59`. Check error pct against runbooks and incidents before accepting recovery checklist.
- **FinOps.** `vector` · Vector queries / request × 1. 192,000 monthly units × $2.50 per million + $4.00 fixed = $4.48.
- **Monitoring.** `vector` · Vector store p95 for recovery checklist · Alert above 480 ms.
- **Acceptance exercise.** Retrieve only stale runbooks on the first pass. Retry with the release ID and escalate if none qualify.
- **Business target.** At least 95% of suggested procedures apply to the running release.

### 021 Campaign video review

[Studio](http://localhost:3000/#/studio/ad-review) · [Brief](http://localhost:3000/#/studio/ad-review/brief) · [Walkthrough](http://localhost:3000/#/studio/ad-review/build) · [Data](http://localhost:3000/#/lab/ad-review/data) · [Evals](http://localhost:3000/#/lab/ad-review/evals) · [Observability](http://localhost:3000/#/lab/ad-review/observe) · [FinOps](http://localhost:3000/#/lab/ad-review/cost) · [Back to index](#scenario-index)

Identify marketing claims and missing disclosures across narration, captions and frames before regional release.

**Azure · GPT-4o mini · Advanced**

500 daily users or producers × 9 requests each. The design uses 1 service replica and 1 quota unit. Modeled peak demand reaches 0.63 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $256.88 | $3,700.00 | 781.76 ms | 12,000 ms | `model` · 7.9% |

**Critical path**

`client` → `gateway` → `identity` → `ingest` → `transcribe` → `transform` → `data` → `app` → `model` → `guard` → `approval` → `delivery` → `monitor`

<details>
<summary>Directed flow and component estimates · 14 components · 15 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 500 / day | Start | 0.6% | $0.00 | 30.02 |
| `gateway` | API gateway | API Management | `client` | 1.3% | $35.41 | 15.02 |
| `identity` | Identity | Microsoft Entra ID | `gateway` | 0.8% | $15.50 | 12.01 |
| `ingest` | Media intake | Event Hubs | `identity` | 0.5% | $2.13 | 3.00 |
| `transcribe` | Speech recognition | AI Speech | `ingest` | 2.1% | $9.24 | 43.39 |
| `transform` | Frame processing | Data Factory | `transcribe` | 0.6% | $3.16 | 7.00 |
| `data` | Video and market rules | Azure Storage | `transform` | 6.9% | $27.16 | 40.30 |
| `registry` | Version registry | Azure ML | `data` | 0.5% | $2.08 | 3.00 |
| `app` | Workflow | Container Apps | `data` | 6.3% | $84.00 | 35.23 |
| `model` | LLM inference | GPT-4o mini | `app`, `registry` | 7.9% | $59.94 | 548.69 |
| `guard` | Guardrails | Content Safety | `model` | 2.8% | $2.43 | 28.08 |
| `approval` | Human approval | Logic Apps | `guard`, `identity` | 0.1% | $2.01 | 8.00 |
| `delivery` | Timed findings | Event Grid | `approval` | 0.5% | $1.14 | 5.00 |
| `monitor` | Monitoring | Azure Monitor | `delivery` | 1.1% | $12.68 | 6.01 |

</details>

- **Synthetic inputs.** `placement` takes `mobile`, `web`, `TV`. `disclosure_ms` ranges from 200 to 7,000.
- **Sample record.** `{"example":"SIM-1-20586","placement":"TV","disclosure_ms":4761,"authorized":true}`
- **Evaluation.** Low disclosure ms · `disclosure_ms ≤ 880`. Check disclosure ms against video and market rules before accepting timed findings.
- **FinOps.** `transcribe` · Speech segments / request × 3. 405,000 monthly units × $8.00 per million + $6.00 fixed = $9.24.
- **Monitoring.** `transcribe` · Speech recognition p95 for timed findings · Alert above 3,360 ms.
- **Acceptance exercise.** Flash a required disclaimer for one frame. Surface the exact interval and the minimum duration rule.
- **Business target.** Detect at least 95% of seeded disclosure omissions.

### 022 Invoice approval workflow

[Studio](http://localhost:3000/#/studio/invoices) · [Brief](http://localhost:3000/#/studio/invoices/brief) · [Walkthrough](http://localhost:3000/#/studio/invoices/build) · [Data](http://localhost:3000/#/lab/invoices/data) · [Evals](http://localhost:3000/#/lab/invoices/evals) · [Observability](http://localhost:3000/#/lab/invoices/observe) · [FinOps](http://localhost:3000/#/lab/invoices/cost) · [Back to index](#scenario-index)

Reconcile supplier invoices with purchase orders and receipt records before a bank releases payments.

**Azure · GPT-4o mini · Advanced**

600 daily users or producers × 35 requests each. The design uses 2 service replicas and 2 quota units. Modeled peak demand reaches 4.38 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $872.65 | $4,400.00 | 1,700.94 ms | 6,000 ms | `model` · 40.3% |

**Critical path**

`client` → `gateway` → `identity` → `batch` → `queue` → `ocr` → `transform` → `redact` → `data` → `reconcile` → `app` → `tool` → `model` → `guard` → `approval` → `ledger` → `audit` → `monitor`

<details>
<summary>Directed flow and component estimates · 18 components · 22 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 600 / day | Start | 2.0% | $0.00 | 30.06 |
| `gateway` | API gateway | API Management | `client` | 4.4% | $36.89 | 15.07 |
| `identity` | Purpose & access | Microsoft Entra ID | `gateway` | 2.9% | $15.60 | 12.04 |
| `batch` | Job scheduler | Azure Batch | `identity` | 1.8% | $6.88 | 7.01 |
| `queue` | Durable work queue | Service Bus | `identity`, `batch` | 1.4% | $2.25 | 4.01 |
| `ocr` | Layout & OCR | Document Intel | `queue` | 4.9% | $19.34 | 34.11 |
| `transform` | Normalize fields | Data Factory | `ocr` | 2.2% | $6.76 | 7.02 |
| `redact` | Sensitive data filter | AI Language | `transform` | 2.4% | $5.89 | 7.02 |
| `data` | Invoices and receipts | Azure Storage | `redact` | 36.5% | $65.12 | 63.44 |
| `reconcile` | Source reconciliation | Data Factory | `data` | 2.2% | $4.63 | 6.01 |
| `app` | Task planner | Container Apps | `reconcile` | 21.9% | $168.00 | 35.98 |
| `tool` | Bounded tool calls | Logic Apps | `app`, `data` | 2.7% | $5.64 | 16.04 |
| `model` | LLM inference | GPT-4o mini | `tool` | 40.3% | $483.84 | 1,411.77 |
| `guard` | Guardrails | Content Safety | `model` | 9.9% | $11.34 | 28.31 |
| `approval` | Human approval | Logic Apps | `guard`, `identity` | 0.3% | $4.06 | 8.00 |
| `ledger` | Cost reconciliation | Azure SQL | `approval` | 2.4% | $6.76 | 6.01 |
| `audit` | Audit trail | Blob Storage | `approval`, `identity`, `ledger` | 1.4% | $2.50 | 3.00 |
| `monitor` | Monitoring | Azure Monitor | `audit` | 4.0% | $27.15 | 6.02 |

</details>

- **Synthetic inputs.** `currency` takes `USD`, `EUR`, `GBP`. `amount_minor` ranges from 1,200 to 980,000.
- **Sample record.** `{"example":"SIM-1-50579","currency":"EUR","amount_minor":75920,"authorized":true}`
- **Evaluation.** High amount minor · `amount_minor ≥ 882120`. Check amount minor against invoices and receipts before accepting approval packet.
- **FinOps.** `ocr` · Scanned pages / request × 2. 1,260,000 monthly units × $9.00 per million + $8.00 fixed = $19.34.
- **Monitoring.** `ledger` · Cost reconciliation p95 for approval packet · Alert above 600 ms.
- **Acceptance exercise.** Change only the beneficiary account on a matching invoice. Stop the workflow until a separate reviewer verifies it.
- **Business target.** Every changed payment destination triggers independent review.

### 023 Trial publication comparison

[Studio](http://localhost:3000/#/studio/trial-review) · [Brief](http://localhost:3000/#/studio/trial-review/brief) · [Walkthrough](http://localhost:3000/#/studio/trial-review/build) · [Data](http://localhost:3000/#/lab/trial-review/data) · [Evals](http://localhost:3000/#/lab/trial-review/evals) · [Observability](http://localhost:3000/#/lab/trial-review/observe) · [FinOps](http://localhost:3000/#/lab/trial-review/cost) · [Back to index](#scenario-index)

Help research integrity reviewers compare public trial registrations with published outcome summaries.

**Azure · GPT-4o mini · Advanced**

250 daily users or producers × 6 requests each. The design uses 1 service replica and 1 quota unit. Modeled peak demand reaches 0.31 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $233.02 | $2,300.00 | 1,596.91 ms | 12,000 ms | `model` · 5.8% |

**Critical path**

`client` → `gateway` → `identity` → `redact` → `data` → `embed` → `vector` → `search` → `app` → `tool` → `model` → `reconcile` → `guard` → `approval` → `notify` → `monitor`

<details>
<summary>Directed flow and component estimates · 18 components · 24 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 250 / day | Start | 0.3% | $0.00 | 30.01 |
| `gateway` | API gateway | API Management | `client` | 0.6% | $35.14 | 15.01 |
| `identity` | Purpose & access | Microsoft Entra ID | `gateway` | 0.4% | $15.25 | 12.01 |
| `redact` | Sensitive data filter | AI Language | `identity` | 0.3% | $2.13 | 7.00 |
| `data` | Public trial summaries | Azure Storage | `redact` | 5.2% | $26.08 | 60.33 |
| `embed` | Embedding encoder | Azure OpenAI | `data` | 0.3% | $4.18 | 15.01 |
| `vector` | Vector store | AI Search | `embed` | 0.3% | $4.11 | 9.00 |
| `index` | Field index | AI Search | `data` | 0.3% | $3.08 | 6.00 |
| `search` | Hybrid search | AI Search | `vector`, `index` | 0.3% | $3.09 | 8.00 |
| `app` | Task planner | Container Apps | `search`, `identity` | 3.1% | $84.00 | 35.11 |
| `tool` | Read-only tools | Logic Apps | `app`, `data` | 0.8% | $2.23 | 22.65 |
| `model` | LLM inference | GPT-4o mini | `tool` | 5.8% | $34.56 | 1,330.74 |
| `reconcile` | Result reconciliation | Data Factory | `model`, `data` | 0.3% | $2.05 | 6.00 |
| `guard` | Guardrails | Content Safety | `reconcile` | 1.4% | $0.81 | 28.04 |
| `approval` | Human approval | Logic Apps | `guard`, `identity` | 0.1% | $2.01 | 8.00 |
| `notify` | Notification | Event Grid | `approval` | 0.3% | $1.03 | 4.00 |
| `audit` | Audit trail | Blob Storage | `approval`, `identity` | 0.2% | $1.04 | 3.00 |
| `monitor` | Monitoring | Azure Monitor | `audit`, `notify` | 0.6% | $12.23 | 6.00 |

</details>

- **Synthetic inputs.** `source` takes `registry`, `paper`, `amendment`. `outcome_count` ranges from 1 to 12.
- **Sample record.** `{"example":"SIM-1-33507","source":"registry","outcome_count":3,"authorized":true}`
- **Evaluation.** High outcome count · `outcome_count ≥ 11`. Check outcome count against public trial summaries before accepting evidence comparison.
- **FinOps.** `tool` · External tool calls / request × 2. 90,000 monthly units × $2.60 per million + $2.00 fixed = $2.23.
- **Monitoring.** `tool` · Read-only tools p95 for evidence comparison · Alert above 3,600 ms.
- **Acceptance exercise.** Supply a registered amendment predating publication. Preserve the change history and flag uncertainty for review.
- **Business target.** Every discrepancy includes the registration and publication passages.

### 024 Private model serving cluster

[Studio](http://localhost:3000/#/studio/serving) · [Brief](http://localhost:3000/#/studio/serving/brief) · [Walkthrough](http://localhost:3000/#/studio/serving/build) · [Data](http://localhost:3000/#/lab/serving/data) · [Evals](http://localhost:3000/#/lab/serving/evals) · [Observability](http://localhost:3000/#/lab/serving/observe) · [FinOps](http://localhost:3000/#/lab/serving/cost) · [Back to index](#scenario-index)

Size a private GPU pool for internal assistants that face short, intense bursts at the start of each shift.

**Azure · GPT-4o mini · Advanced**

10,000 daily users or producers × 8 requests each. The design uses 2 service replicas and 1 quota unit. Modeled peak demand reaches 11.11 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $878.56 | $16,500.00 | 642.05 ms | 1,800 ms | `data` · 61.7% |

**Critical path**

`client` → `gateway` → `identity` → `stream` → `redact` → `data` → `enrich` → `rules` → `app` → `router` → `model` → `guard` → `delivery` → `audit` → `monitor`

<details>
<summary>Directed flow and component estimates · 16 components · 19 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Conversation | 10,000 / day | Start | 5.1% | $0.00 | 30.16 |
| `gateway` | API gateway | API Management | `client` | 11.1% | $42.20 | 15.19 |
| `identity` | Purpose & access | Microsoft Entra ID | `gateway` | 7.4% | $25.00 | 12.10 |
| `stream` | Ordered event log | Stream Analytics | `identity` | 6.9% | $19.60 | 8.55 |
| `redact` | Sensitive data filter | AI Language | `stream` | 6.2% | $11.20 | 7.05 |
| `data` | Model registry | Azure Storage | `redact` | 61.7% | $88.40 | 46.45 |
| `enrich` | Live context | Functions | `data`, `identity` | 5.6% | $7.36 | 8.05 |
| `registry` | Version registry | Azure ML | `enrich` | 4.3% | $5.44 | 3.01 |
| `rules` | Policy checks | Functions | `enrich`, `identity` | 3.5% | $3.44 | 2.01 |
| `app` | Control service | Container Apps | `rules` | 55.6% | $168.00 | 39.38 |
| `router` | Model selection | API Management | `app` | 4.0% | $6.40 | 3.01 |
| `model` | LLM inference | GPT-4o mini | `router`, `registry` | 47.2% | $414.00 | 427.07 |
| `guard` | Guardrails | Content Safety | `model` | 25.3% | $43.20 | 28.95 |
| `delivery` | Token stream | Event Grid | `guard` | 4.6% | $4.40 | 5.02 |
| `audit` | Audit trail | Blob Storage | `delivery`, `identity` | 3.5% | $3.92 | 3.01 |
| `monitor` | Monitoring | Azure Monitor | `audit` | 10.1% | $36.00 | 6.07 |

</details>

- **Synthetic inputs.** `tier` takes `standard`, `interactive`, `batch`. `context_tokens` ranges from 256 to 16,000.
- **Sample record.** `{"example":"SIM-1-35020","tier":"batch","context_tokens":7582,"authorized":true}`
- **Evaluation.** High context tokens · `context_tokens ≥ 14426`. Check context tokens against model registry before accepting token stream.
- **FinOps.** `stream` · Stream events / request × 2. 4,800,000 monthly units × $2.00 per million + $10.00 fixed = $19.60.
- **Monitoring.** `stream` · Ordered event log p95 for token stream · Alert above 270 ms.
- **Acceptance exercise.** Mix short questions with long document prompts. Bound the queue and preserve capacity for interactive requests.
- **Business target.** At least 95% of requests start streaming within 1.8 seconds.

### 025 Resilient model gateway

[Studio](http://localhost:3000/#/studio/failover) · [Brief](http://localhost:3000/#/studio/failover/brief) · [Walkthrough](http://localhost:3000/#/studio/failover/build) · [Data](http://localhost:3000/#/lab/failover/data) · [Evals](http://localhost:3000/#/lab/failover/evals) · [Observability](http://localhost:3000/#/lab/failover/observe) · [FinOps](http://localhost:3000/#/lab/failover/cost) · [Back to index](#scenario-index)

Keep internal applications responsive when a primary model endpoint becomes unreliable.

**Azure · GPT-4o mini · Advanced**

12,000 daily users or producers × 8 requests each. The design uses 3 service replicas and 1 quota unit. Modeled peak demand reaches 13.33 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $1,132.76 | $11,000.00 | 666.28 ms | 2,800 ms | `model` · 56.7% |

**Critical path**

`client` → `gateway` → `identity` → `ingest` → `queue` → `data` → `embed` → `vector` → `search` → `rules` → `app` → `router` → `model` → `guard` → `delivery` → `monitor`

<details>
<summary>Directed flow and component estimates · 16 components · 17 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 12,000 / day | Start | 4.0% | $0.00 | 30.13 |
| `gateway` | Admission control | API Management | `client` | 8.9% | $43.64 | 15.15 |
| `identity` | Identity | Microsoft Entra ID | `gateway` | 5.9% | $27.00 | 12.08 |
| `ingest` | Source connectors | Event Hubs | `identity` | 3.7% | $8.88 | 3.01 |
| `queue` | Durable work queue | Service Bus | `ingest` | 2.8% | $4.15 | 4.01 |
| `data` | Routing policies | Azure Storage | `queue` | 49.4% | $121.08 | 43.90 |
| `embed` | Embedding encoder | Azure OpenAI | `data` | 4.9% | $23.52 | 15.08 |
| `vector` | Vector store | AI Search | `embed` | 3.7% | $19.20 | 9.03 |
| `search` | Source search | AI Search | `vector` | 4.4% | $14.76 | 8.04 |
| `rules` | Policy checks | Functions | `search`, `identity` | 2.8% | $4.73 | 2.01 |
| `app` | Control service | Container Apps | `rules`, `identity` | 44.4% | $252.00 | 37.80 |
| `router` | Model selection | API Management | `app` | 3.2% | $8.88 | 3.01 |
| `model` | LLM inference | GPT-4o mini | `router` | 56.7% | $496.80 | 443.26 |
| `guard` | Guardrails | Content Safety | `model` | 20.2% | $51.84 | 28.71 |
| `delivery` | Routed completion | Event Grid | `guard` | 3.7% | $5.88 | 5.02 |
| `monitor` | Monitoring | Azure Monitor | `delivery` | 8.1% | $50.40 | 6.05 |

</details>

- **Synthetic inputs.** `circuit` takes `closed`, `open`, `half-open`. `timeouts` ranges from 0 to 15.
- **Sample record.** `{"example":"SIM-1-22586","circuit":"half-open","timeouts":5,"authorized":true}`
- **Evaluation.** circuit exception · `circuit = open`. Review open records before releasing routed completion.
- **FinOps.** `vector` · Vector queries / request × 1. 2,880,000 monthly units × $2.50 per million + $12.00 fixed = $19.20.
- **Monitoring.** `queue` · Durable work queue p95 for routed completion · Alert above 336 ms.
- **Acceptance exercise.** Disable the primary endpoint for an EU-only tenant. Fail closed if no permitted fallback is healthy.
- **Business target.** At least 99% success during a simulated single-provider outage.

### 026 Market research briefing

[Studio](http://localhost:3000/#/studio/research) · [Brief](http://localhost:3000/#/studio/research/brief) · [Walkthrough](http://localhost:3000/#/studio/research/build) · [Data](http://localhost:3000/#/lab/research/data) · [Evals](http://localhost:3000/#/lab/research/evals) · [Observability](http://localhost:3000/#/lab/research/observe) · [FinOps](http://localhost:3000/#/lab/research/cost) · [Back to index](#scenario-index)

Prepare a short market entry brief with independently checked sources and an explicit list of unresolved questions.

**Azure · GPT-4o mini · Advanced**

900 daily users or producers × 4 requests each. The design uses 1 service replica and 1 quota unit. Modeled peak demand reaches 0.75 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $284.27 | $3,000.00 | 1,598.85 ms | 12,000 ms | `model` · 13.8% |

**Critical path**

`client` → `gateway` → `identity` → `ingest` → `data` → `embed` → `vector` → `search` → `app` → `tool` → `model` → `reconcile` → `guard` → `notify` → `monitor`

<details>
<summary>Directed flow and component estimates · 17 components · 22 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Conversation | 900 / day | Start | 0.7% | $0.00 | 30.02 |
| `gateway` | API gateway | API Management | `client` | 1.5% | $35.32 | 15.02 |
| `identity` | Identity | Microsoft Entra ID | `gateway` | 1.0% | $15.90 | 12.01 |
| `ingest` | Source connectors | Event Hubs | `identity` | 0.6% | $2.11 | 3.00 |
| `data` | Licensed research | Azure Storage | `ingest` | 12.5% | $27.59 | 60.86 |
| `embed` | Embedding encoder | Azure OpenAI | `data` | 0.8% | $4.43 | 15.01 |
| `vector` | Vector store | AI Search | `embed` | 0.6% | $4.27 | 9.01 |
| `index` | Field index | AI Search | `data` | 0.8% | $3.19 | 6.00 |
| `search` | Hybrid search | AI Search | `vector`, `index` | 0.8% | $3.22 | 8.01 |
| `app` | Task planner | Container Apps | `search`, `identity` | 7.5% | $84.00 | 35.28 |
| `tool` | Read-only tools | Logic Apps | `app`, `data` | 1.9% | $2.56 | 22.67 |
| `model` | LLM inference | GPT-4o mini | `tool` | 13.8% | $82.94 | 1,343.84 |
| `reconcile` | Result reconciliation | Data Factory | `model`, `data` | 0.8% | $2.11 | 6.00 |
| `guard` | Guardrails | Content Safety | `reconcile` | 3.4% | $1.94 | 28.10 |
| `notify` | Notification | Event Grid | `guard` | 0.7% | $1.06 | 4.00 |
| `audit` | Audit trail | Blob Storage | `guard`, `identity` | 0.5% | $1.09 | 3.00 |
| `monitor` | Monitoring | Azure Monitor | `audit`, `notify` | 1.4% | $12.54 | 6.01 |

</details>

- **Synthetic inputs.** `source` takes `press`, `filing`, `journal`. `age_days` ranges from 1 to 730.
- **Sample record.** `{"example":"SIM-1-75090","source":"journal","age_days":364,"authorized":true}`
- **Evaluation.** High age days · `age_days ≥ 658`. Check age days against licensed research before accepting evidence brief.
- **FinOps.** `tool` · External tool calls / request × 2. 216,000 monthly units × $2.60 per million + $2.00 fixed = $2.56.
- **Monitoring.** `tool` · Read-only tools p95 for evidence brief · Alert above 3,600 ms.
- **Acceptance exercise.** Return five copies of one article. Count one origin and label the claim as unconfirmed.
- **Business target.** At least two independent sources for each material market claim.

### 027 Internal wiki support bot

[Studio](http://localhost:3000/#/studio/wiki) · [Brief](http://localhost:3000/#/studio/wiki/brief) · [Walkthrough](http://localhost:3000/#/studio/wiki/build) · [Data](http://localhost:3000/#/lab/wiki/data) · [Evals](http://localhost:3000/#/lab/wiki/evals) · [Observability](http://localhost:3000/#/lab/wiki/observe) · [FinOps](http://localhost:3000/#/lab/wiki/cost) · [Back to index](#scenario-index)

Help new hires find team-specific setup instructions across fragmented wiki spaces and frequently edited FAQs.

**Azure · GPT-4o mini · Intermediate**

7,500 daily users or producers × 4 requests each. The design uses 1 service replica and 1 quota unit. Modeled peak demand reaches 6.25 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $493.88 | $3,500.00 | 906.80 ms | 2,300 ms | `app` · 62.5% |

**Critical path**

`client` → `gateway` → `identity` → `ingest` → `data` → `embed` → `vector` → `search` → `rerank` → `app` → `model` → `guard` → `delivery` → `monitor`

<details>
<summary>Directed flow and component estimates · 16 components · 17 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Conversation | 7,500 / day | Start | 5.7% | $0.00 | 30.18 |
| `gateway` | API gateway | API Management | `client` | 12.5% | $37.70 | 15.21 |
| `identity` | Identity | Microsoft Entra ID | `gateway` | 8.3% | $22.50 | 12.11 |
| `cache` | Scoped cache | Azure Redis | `identity` | 9.6% | $15.80 | 4.04 |
| `ingest` | Source connectors | Event Hubs | `identity` | 5.2% | $2.90 | 3.02 |
| `data` | Team wiki | Azure AI Search | `ingest` | 55.6% | $36.52 | 45.00 |
| `embed` | Embedding encoder | Azure OpenAI | `data` | 5.6% | $6.88 | 15.09 |
| `vector` | Vector store | AI Search | `embed` | 4.2% | $5.80 | 9.04 |
| `index` | Field index | AI Search | `data` | 5.0% | $4.30 | 6.03 |
| `search` | Hybrid search | AI Search | `vector`, `index` | 5.0% | $4.44 | 8.04 |
| `rerank` | Candidate ranking | AI Search | `search` | 5.0% | $5.16 | 12.06 |
| `app` | Query orchestration | Container Apps | `rerank`, `cache` | 62.5% | $84.00 | 40.83 |
| `model` | LLM inference | GPT-4o mini | `app` | 36.0% | $233.28 | 676.00 |
| `guard` | Guardrails | Content Safety | `model` | 28.4% | $16.20 | 29.11 |
| `delivery` | Linked instructions | Event Grid | `guard` | 5.2% | $1.90 | 5.03 |
| `monitor` | Monitoring | Azure Monitor | `delivery` | 11.4% | $16.50 | 6.08 |

</details>

- **Synthetic inputs.** `space` takes `engineering`, `finance`, `onboarding`. `index_lag_sec` ranges from 1 to 480.
- **Sample record.** `{"example":"SIM-1-91771","space":"onboarding","index_lag_sec":227,"authorized":true}`
- **Evaluation.** High index lag sec · `index_lag_sec ≥ 433`. Check index lag sec against team wiki before accepting linked instructions.
- **FinOps.** `vector` · Vector queries / request × 1. 720,000 monthly units × $2.50 per million + $4.00 fixed = $5.80.
- **Monitoring.** `vector` · Vector store p95 for linked instructions · Alert above 368 ms.
- **Acceptance exercise.** Delete a top-ranked onboarding guide. Exclude all of its sections and invalidate dependent answers.
- **Business target.** Remove withdrawn pages from search within five minutes.

### 028 Peak travel help desk

[Studio](http://localhost:3000/#/studio/airline) · [Brief](http://localhost:3000/#/studio/airline/brief) · [Walkthrough](http://localhost:3000/#/studio/airline/build) · [Data](http://localhost:3000/#/lab/airline/data) · [Evals](http://localhost:3000/#/lab/airline/evals) · [Observability](http://localhost:3000/#/lab/airline/observe) · [FinOps](http://localhost:3000/#/lab/airline/cost) · [Back to index](#scenario-index)

Absorb a holiday spike by reusing answers to common policy questions while keeping itinerary details private.

**Azure · GPT-4o mini · Intermediate**

45,000 daily users or producers × 3 requests each. The design uses 5 service replicas and 3 quota units. Modeled peak demand reaches 28.13 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $2,150.26 | $15,000.00 | 954.41 ms | 1,800 ms | `app` · 56.3% |

**Critical path**

`client` → `gateway` → `identity` → `ingest` → `queue` → `redact` → `data` → `embed` → `vector` → `search` → `rerank` → `rules` → `app` → `model` → `guard` → `audit` → `monitor`

<details>
<summary>Directed flow and component estimates · 18 components · 20 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Conversation | 45,000 / day | Start | 5.1% | $0.00 | 30.16 |
| `gateway` | Admission control | API Management | `client` | 11.3% | $47.15 | 15.19 |
| `identity` | Purpose & access | Microsoft Entra ID | `gateway` | 7.5% | $60.00 | 12.10 |
| `cache` | Scoped cache | Azure Redis | `identity` | 8.7% | $78.10 | 4.04 |
| `ingest` | Source connectors | Event Hubs | `identity` | 4.7% | $14.05 | 3.01 |
| `queue` | Durable work queue | Service Bus | `ingest` | 3.5% | $6.62 | 4.01 |
| `redact` | Sensitive data filter | AI Language | `queue` | 6.3% | $22.15 | 7.05 |
| `data` | Travel policies | Azure AI Search | `redact` | 50.0% | $176.84 | 44.00 |
| `embed` | Embedding encoder | Azure OpenAI | `data` | 5.0% | $32.96 | 15.08 |
| `vector` | Vector store | AI Search | `embed` | 3.8% | $28.10 | 9.04 |
| `search` | Source search | AI Search | `vector` | 4.5% | $21.48 | 8.04 |
| `rerank` | Candidate ranking | AI Search | `search` | 4.5% | $24.72 | 12.06 |
| `rules` | Policy checks | Functions | `rerank`, `identity` | 2.8% | $6.94 | 2.01 |
| `app` | Query orchestration | Container Apps | `rules`, `cache` | 56.3% | $420.00 | 39.50 |
| `model` | LLM inference | GPT-4o mini | `app` | 54.0% | $1,049.76 | 715.13 |
| `guard` | Guardrails | Content Safety | `model` | 25.6% | $72.90 | 28.96 |
| `audit` | Audit trail | Blob Storage | `guard`, `identity` | 3.5% | $8.24 | 3.01 |
| `monitor` | Monitoring | Azure Monitor | `audit` | 10.2% | $80.25 | 6.07 |

</details>

- **Synthetic inputs.** `fare` takes `basic`, `flex`, `business`. `bag_weight_kg` ranges from 5 to 35.
- **Sample record.** `{"example":"SIM-1-05409","fare":"flex","bag_weight_kg":26,"authorized":true}`
- **Evaluation.** High bag weight kg · `bag_weight_kg ≥ 32`. Check bag weight kg against travel policies before accepting travel guidance.
- **FinOps.** `vector` · Vector queries / request × 1. 3,240,000 monthly units × $2.50 per million + $20.00 fixed = $28.10.
- **Monitoring.** `queue` · Durable work queue p95 for travel guidance · Alert above 216 ms.
- **Acceptance exercise.** Ask the same baggage question using two fare classes. Verify separate cached answers and policy links.
- **Business target.** At least 50% cache hits for general baggage questions.

### 029 Conversational analytics

[Studio](http://localhost:3000/#/studio/analytics) · [Brief](http://localhost:3000/#/studio/analytics/brief) · [Walkthrough](http://localhost:3000/#/studio/analytics/build) · [Data](http://localhost:3000/#/lab/analytics/data) · [Evals](http://localhost:3000/#/lab/analytics/evals) · [Observability](http://localhost:3000/#/lab/analytics/observe) · [FinOps](http://localhost:3000/#/lab/analytics/cost) · [Back to index](#scenario-index)

Translate business questions into bounded, read-only queries over approved metrics and explain the resulting totals.

**Azure · GPT-4o mini · Advanced**

3,000 daily users or producers × 6 requests each. The design uses 1 service replica and 1 quota unit. Modeled peak demand reaches 3.75 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $641.11 | $3,400.00 | 1,884.08 ms | 5,500 ms | `model` · 69.0% |

**Critical path**

`client` → `gateway` → `identity` → `data` → `index` → `search` → `enrich` → `app` → `tool` → `model` → `reconcile` → `guard` → `approval` → `delivery` → `archive` → `monitor`

<details>
<summary>Directed flow and component estimates · 17 components · 23 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Conversation | 3,000 / day | Start | 3.4% | $0.00 | 30.11 |
| `gateway` | API gateway | API Management | `client` | 7.5% | $36.62 | 15.12 |
| `identity` | Identity | Microsoft Entra ID | `gateway` | 5.0% | $18.00 | 12.06 |
| `data` | Semantic data model | Azure Storage | `identity` | 62.5% | $37.96 | 70.00 |
| `index` | Field index | AI Search | `data` | 3.8% | $3.97 | 6.02 |
| `search` | Source search | AI Search | `index` | 3.8% | $4.08 | 8.03 |
| `enrich` | Session history | Functions | `search`, `identity` | 3.8% | $2.76 | 8.03 |
| `app` | Task planner | Container Apps | `enrich`, `identity` | 37.5% | $84.00 | 37.10 |
| `tool` | Read-only tools | Logic Apps | `app`, `data` | 9.4% | $4.81 | 22.86 |
| `model` | LLM inference | GPT-4o mini | `tool` | 69.0% | $414.72 | 1,617.07 |
| `reconcile` | Result reconciliation | Data Factory | `model`, `data` | 3.8% | $2.54 | 6.02 |
| `guard` | Guardrails | Content Safety | `reconcile` | 17.0% | $9.72 | 28.58 |
| `approval` | Human approval | Logic Apps | `guard`, `identity` | 0.5% | $2.05 | 8.00 |
| `delivery` | Verified result table | Event Grid | `approval` | 3.1% | $1.54 | 5.02 |
| `notify` | Operations alert | Event Grid | `reconcile` | 3.4% | $1.32 | 4.01 |
| `archive` | Revision archive | Blob Archive | `delivery`, `data` | 3.1% | $2.32 | 4.01 |
| `monitor` | Monitoring | Azure Monitor | `archive`, `notify` | 6.8% | $14.70 | 6.04 |

</details>

- **Synthetic inputs.** `measure` takes `revenue`, `margin`, `volume`. `window_days` ranges from 1 to 90.
- **Sample record.** `{"example":"SIM-1-46575","measure":"revenue","window_days":12,"authorized":true}`
- **Evaluation.** High window days · `window_days ≥ 82`. Check window days against semantic data model before accepting verified result table.
- **FinOps.** `tool` · External tool calls / request × 2. 1,080,000 monthly units × $2.60 per million + $2.00 fixed = $4.81.
- **Monitoring.** `tool` · Read-only tools p95 for verified result table · Alert above 1,650 ms.
- **Acceptance exercise.** Ask for sales by product when orders have several payments. Compare the total with the certified metric.
- **Business target.** At least 95% agreement with analyst-authored reference queries.

### 030 Engineering change reviewer

[Studio](http://localhost:3000/#/studio/review) · [Brief](http://localhost:3000/#/studio/review/brief) · [Walkthrough](http://localhost:3000/#/studio/review/build) · [Data](http://localhost:3000/#/lab/review/data) · [Evals](http://localhost:3000/#/lab/review/evals) · [Observability](http://localhost:3000/#/lab/review/observe) · [FinOps](http://localhost:3000/#/lab/review/cost) · [Back to index](#scenario-index)

Help engineers review large changes by locating missing tests and explaining contract changes with line references.

**Azure · GPT-4o mini · Intermediate**

3,500 daily users or producers × 4 requests each. The design uses 1 service replica and 1 quota unit. Modeled peak demand reaches 2.92 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $542.18 | $3,800.00 | 1,738.59 ms | 11,000 ms | `model` · 53.7% |

**Critical path**

`client` → `gateway` → `identity` → `ingest` → `transform` → `data` → `embed` → `vector` → `app` → `tool` → `model` → `guard` → `approval` → `notify` → `monitor`

<details>
<summary>Directed flow and component estimates · 15 components · 18 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 3,500 / day | Start | 2.7% | $0.00 | 30.08 |
| `gateway` | API gateway | API Management | `client` | 5.8% | $36.26 | 15.09 |
| `identity` | Identity | Microsoft Entra ID | `gateway` | 3.9% | $18.50 | 12.05 |
| `ingest` | Source connectors | Event Hubs | `identity` | 2.4% | $2.42 | 3.01 |
| `transform` | Normalize fields | Data Factory | `ingest` | 2.9% | $3.50 | 7.02 |
| `data` | Diff and test reports | Azure Storage | `transform` | 48.6% | $35.08 | 65.68 |
| `embed` | Embedding encoder | Azure OpenAI | `data` | 3.2% | $5.68 | 15.05 |
| `vector` | Vector store | AI Search | `embed` | 2.4% | $5.05 | 9.02 |
| `app` | Task planner | Container Apps | `vector`, `identity` | 29.2% | $84.00 | 36.44 |
| `tool` | Read-only tools | Logic Apps | `app`, `data` | 7.3% | $4.18 | 22.81 |
| `model` | LLM inference | GPT-4o mini | `tool` | 53.7% | $322.56 | 1,475.87 |
| `guard` | Guardrails | Content Safety | `model` | 13.3% | $7.56 | 28.43 |
| `approval` | Human approval | Logic Apps | `guard`, `identity` | 0.4% | $2.04 | 8.00 |
| `notify` | Notification | Event Grid | `approval` | 2.7% | $1.25 | 4.01 |
| `monitor` | Monitoring | Azure Monitor | `approval`, `notify` | 5.3% | $14.10 | 6.03 |

</details>

- **Synthetic inputs.** `language` takes `TypeScript`, `Python`, `Java`. `changed_lines` ranges from 1 to 560.
- **Sample record.** `{"example":"SIM-1-53608","language":"Python","changed_lines":30,"authorized":true}`
- **Evaluation.** High changed lines · `changed_lines ≥ 505`. Check changed lines against diff and test reports before accepting review findings.
- **FinOps.** `tool` · External tool calls / request × 2. 840,000 monthly units × $2.60 per million + $2.00 fixed = $4.18.
- **Monitoring.** `tool` · Read-only tools p95 for review findings · Alert above 3,300 ms.
- **Acceptance exercise.** Update a changed line during review. Discard outdated comments and evaluate the new revision.
- **Business target.** At least 75% of posted findings accepted as useful by reviewers.

### 031 Card transaction risk scoring

[Studio](http://localhost:3000/#/studio/fraud) · [Brief](http://localhost:3000/#/studio/fraud/brief) · [Walkthrough](http://localhost:3000/#/studio/fraud/build) · [Data](http://localhost:3000/#/lab/fraud/data) · [Evals](http://localhost:3000/#/lab/fraud/evals) · [Observability](http://localhost:3000/#/lab/fraud/observe) · [FinOps](http://localhost:3000/#/lab/fraud/cost) · [Back to index](#scenario-index)

Return a transaction risk score within a 50 ms authorization window and preserve an auditable fallback.

**Azure · LightGBM · Advanced**

150,000 daily users or producers × 6 requests each. The design uses 14 service replicas and 6 quota units. Modeled peak demand reaches 93.75 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $3,681.30 | $7,500.00 | 49.45 ms | 50 ms | `app` · 67.0% |

**Critical path**

`client` → `gateway` → `identity` → `stream` → `data` → `feature` → `app` → `model` → `rules` → `guard` → `approval` → `ledger` → `audit` → `monitor`

<details>
<summary>Directed flow and component estimates · 15 components · 17 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Edge producer | 150,000 / day | Start | 6.1% | $0.00 | 4.53 |
| `gateway` | Admission control | API Management | `client` | 13.4% | $116.00 | 2.28 |
| `identity` | Purpose & access | Microsoft Entra ID | `gateway` | 8.9% | $165.00 | 1.82 |
| `stream` | Ordered event log | Stream Analytics | `identity` | 4.2% | $124.00 | 0.90 |
| `data` | Transaction features | Azure ML | `stream` | 37.2% | $566.00 | 3.18 |
| `feature` | Feature service | Azure ML | `data` | 5.6% | $74.40 | 0.91 |
| `app` | Scoring service | Container Apps | `feature` | 67.0% | $1,176.00 | 6.31 |
| `model` | ML endpoint | LightGBM | `app` | 65.1% | $459.00 | 21.36 |
| `rules` | Decision thresholds | Functions | `model` | 4.2% | $30.20 | 0.30 |
| `guard` | Guardrails | Content Safety | `rules` | 30.4% | $486.00 | 4.38 |
| `approval` | Human approval | Logic Apps | `guard`, `identity` | 0.9% | $30.70 | 1.20 |
| `delivery` | Risk signal | Event Grid | `approval` | 5.6% | $41.00 | 0.75 |
| `ledger` | Usage accounting | Azure SQL | `approval` | 7.4% | $74.40 | 0.91 |
| `audit` | Audit trail | Blob Storage | `delivery`, `identity`, `ledger` | 4.2% | $35.60 | 0.45 |
| `monitor` | Monitoring | Azure Monitor | `audit` | 12.2% | $303.00 | 0.91 |

</details>

- **Synthetic inputs.** `channel` takes `web`, `contactless`, `in store`. `amount_cents` ranges from 150 to 65,000.
- **Sample record.** `{"example":"SIM-1-73990","channel":"in store","amount_cents":49057,"authorized":true}`
- **Evaluation.** High amount cents · `amount_cents ≥ 58515`. Check amount cents against transaction features before accepting risk signal.
- **FinOps.** `ledger` · Usage postings / request × 1. 27,000,000 monthly units × $1.20 per million + $42.00 fixed = $74.40.
- **Monitoring.** `model` · ML endpoint p95 for risk signal · Alert above 33 ms.
- **Acceptance exercise.** Delay the online feature store past its deadline. Return the approved fallback signal and log missing features.
- **Business target.** 99th percentile scoring time at or below 50 ms.

### 032 Claims case continuity

[Studio](http://localhost:3000/#/studio/claims) · [Brief](http://localhost:3000/#/studio/claims/brief) · [Walkthrough](http://localhost:3000/#/studio/claims/build) · [Data](http://localhost:3000/#/lab/claims/data) · [Evals](http://localhost:3000/#/lab/claims/evals) · [Observability](http://localhost:3000/#/lab/claims/observe) · [FinOps](http://localhost:3000/#/lab/claims/cost) · [Back to index](#scenario-index)

Resume a claim across weeks of correspondence without asking customers to resubmit the same evidence.

**Azure · GPT-4o mini · Advanced**

8,000 daily users or producers × 4 requests each. The design uses 2 service replicas and 2 quota units. Modeled peak demand reaches 6.67 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $1,135.61 | $5,000.00 | 1,791.45 ms | 3,200 ms | `model` · 61.3% |

**Critical path**

`client` → `gateway` → `identity` → `ingest` → `redact` → `data` → `enrich` → `rules` → `app` → `tool` → `model` → `guard` → `approval` → `delivery` → `archive` → `audit` → `monitor`

<details>
<summary>Directed flow and component estimates · 18 components · 25 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 8,000 / day | Start | 3.0% | $0.00 | 30.09 |
| `gateway` | API gateway | API Management | `client` | 6.7% | $37.88 | 15.11 |
| `identity` | Purpose & access | Microsoft Entra ID | `gateway` | 4.4% | $23.00 | 12.06 |
| `ingest` | Source connectors | Event Hubs | `identity` | 2.8% | $4.96 | 3.01 |
| `redact` | Sensitive data filter | AI Language | `ingest` | 3.7% | $6.88 | 7.03 |
| `data` | Claim event history | Azure Storage | `redact` | 55.6% | $73.04 | 67.50 |
| `enrich` | Session history | Functions | `data`, `identity` | 3.3% | $5.34 | 8.03 |
| `rules` | Policy checks | Functions | `enrich`, `identity` | 2.1% | $2.58 | 2.00 |
| `app` | Task planner | Container Apps | `rules`, `identity` | 33.3% | $168.00 | 36.75 |
| `tool` | Bounded tool calls | Logic Apps | `app`, `data` | 8.3% | $8.99 | 22.83 |
| `model` | LLM inference | GPT-4o mini | `tool` | 61.3% | $737.28 | 1,532.47 |
| `guard` | Guardrails | Content Safety | `model` | 15.2% | $17.28 | 28.50 |
| `approval` | Human approval | Logic Apps | `guard`, `identity` | 0.6% | $4.12 | 8.00 |
| `delivery` | Case update | Event Grid | `approval` | 2.8% | $2.96 | 5.01 |
| `archive` | Revision archive | Blob Archive | `delivery`, `data` | 2.8% | $4.58 | 4.01 |
| `ledger` | Usage accounting | Azure SQL | `approval` | 3.7% | $7.15 | 6.02 |
| `audit` | Audit trail | Blob Storage | `archive`, `identity`, `ledger` | 2.1% | $2.77 | 3.01 |
| `monitor` | Monitoring | Azure Monitor | `audit` | 6.1% | $28.80 | 6.04 |

</details>

- **Synthetic inputs.** `claim` takes `property`, `auto`, `travel`. `case_revision` ranges from 1 to 16.
- **Sample record.** `{"example":"SIM-1-46144","claim":"property","case_revision":2,"authorized":true}`
- **Evaluation.** High case revision · `case_revision ≥ 15`. Check case revision against claim event history before accepting case update.
- **FinOps.** `tool` · External tool calls / request × 2. 1,920,000 monthly units × $2.60 per million + $4.00 fixed = $8.99.
- **Monitoring.** `approval` · Human approval p95 for case update · Alert above 960 ms.
- **Acceptance exercise.** Correct a loss date after the first session. Use the revised date on return and retain the superseded record for audit.
- **Business target.** At least 98% of recalled facts agree with the latest verified record.

### 033 Clinic appointment line

[Studio](http://localhost:3000/#/studio/reception) · [Brief](http://localhost:3000/#/studio/reception/brief) · [Walkthrough](http://localhost:3000/#/studio/reception/build) · [Data](http://localhost:3000/#/lab/reception/data) · [Evals](http://localhost:3000/#/lab/reception/evals) · [Observability](http://localhost:3000/#/lab/reception/observe) · [FinOps](http://localhost:3000/#/lab/reception/cost) · [Back to index](#scenario-index)

Handle routine appointment scheduling by phone and transfer sensitive or urgent calls promptly to clinic staff.

**Azure · GPT-4o mini · Advanced**

2,500 daily users or producers × 7 requests each. The design uses 1 service replica and 1 quota unit. Modeled peak demand reaches 2.43 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $466.95 | $4,700.00 | 817.21 ms | 1,200 ms | `model` · 30.9% |

**Critical path**

`client` → `gateway` → `identity` → `ingest` → `transcribe` → `transform` → `redact` → `data` → `rules` → `app` → `model` → `guard` → `approval` → `ledger` → `audit` → `monitor`

<details>
<summary>Directed flow and component estimates · 17 components · 20 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 2,500 / day | Start | 2.2% | $0.00 | 30.07 |
| `gateway` | API gateway | API Management | `client` | 4.9% | $36.58 | 15.08 |
| `identity` | Purpose & access | Microsoft Entra ID | `gateway` | 3.2% | $17.50 | 12.04 |
| `ingest` | Media intake | Event Hubs | `identity` | 2.0% | $2.53 | 3.01 |
| `transcribe` | Speech recognition | AI Speech | `ingest` | 8.1% | $18.60 | 43.68 |
| `transform` | Time alignment | Data Factory | `transcribe` | 2.4% | $3.63 | 7.02 |
| `redact` | Sensitive data filter | AI Language | `transform` | 2.7% | $3.58 | 7.02 |
| `data` | Voice and scheduling | Azure Storage | `redact` | 27.0% | $33.40 | 41.48 |
| `rules` | Policy checks | Functions | `data`, `identity` | 1.5% | $1.32 | 2.00 |
| `app` | Workflow | Container Apps | `rules` | 24.3% | $84.00 | 36.12 |
| `model` | LLM inference | GPT-4o mini | `app` | 30.9% | $233.10 | 568.29 |
| `guard` | Guardrails | Content Safety | `model` | 11.0% | $9.45 | 28.35 |
| `approval` | Human approval | Logic Apps | `guard`, `identity` | 0.3% | $2.05 | 8.00 |
| `delivery` | Appointment request | Event Grid | `approval` | 2.0% | $1.53 | 5.01 |
| `ledger` | Usage accounting | Azure SQL | `approval` | 2.7% | $3.63 | 6.02 |
| `audit` | Audit trail | Blob Storage | `delivery`, `identity`, `ledger` | 1.5% | $1.42 | 3.00 |
| `monitor` | Monitoring | Azure Monitor | `audit` | 4.4% | $14.63 | 6.03 |

</details>

- **Synthetic inputs.** `slot` takes `morning`, `afternoon`, `evening`. `lead_days` ranges from 1 to 30.
- **Sample record.** `{"example":"SIM-1-55736","slot":"evening","lead_days":7,"authorized":true}`
- **Evaluation.** Low lead days · `lead_days ≤ 3`. Check lead days against voice and scheduling before accepting appointment request.
- **FinOps.** `transcribe` · Speech segments / request × 3. 1,575,000 monthly units × $8.00 per million + $6.00 fixed = $18.60.
- **Monitoring.** `approval` · Human approval p95 for appointment request · Alert above 336 ms.
- **Acceptance exercise.** Interrupt the read-back with a different date. Release the tentative hold and reconfirm before booking.
- **Business target.** At least 99% of confirmed slots match the caller’s stated date and time.

### 034 High-volume archive extraction

[Studio](http://localhost:3000/#/studio/pages) · [Brief](http://localhost:3000/#/studio/pages/brief) · [Walkthrough](http://localhost:3000/#/studio/pages/build) · [Data](http://localhost:3000/#/lab/pages/data) · [Evals](http://localhost:3000/#/lab/pages/evals) · [Observability](http://localhost:3000/#/lab/pages/observe) · [FinOps](http://localhost:3000/#/lab/pages/cost) · [Back to index](#scenario-index)

Convert roughly one million scanned pages per month into searchable records with a bounded manual review queue.

**Azure · GPT-4o mini · Advanced**

3,300 daily users or producers × 10 requests each. The design uses 1 service replica and 1 quota unit. Modeled peak demand reaches 4.58 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $716.13 | $9,200.00 | 890.61 ms | 6,500 ms | `model` · 58.2% |

**Critical path**

`client` → `gateway` → `identity` → `batch` → `queue` → `ocr` → `transform` → `data` → `embed` → `vector` → `search` → `app` → `model` → `guard` → `approval` → `archive` → `monitor`

<details>
<summary>Directed flow and component estimates · 18 components · 21 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 3,300 / day | Start | 4.2% | $0.00 | 30.13 |
| `gateway` | API gateway | API Management | `client` | 9.2% | $37.97 | 15.15 |
| `identity` | Identity | Microsoft Entra ID | `gateway` | 6.1% | $18.30 | 12.08 |
| `batch` | Job scheduler | Azure Batch | `identity` | 3.8% | $4.39 | 7.03 |
| `queue` | Durable work queue | Service Bus | `identity`, `batch` | 2.9% | $1.40 | 4.01 |
| `ocr` | Layout & OCR | Document Intel | `queue` | 10.2% | $21.82 | 34.33 |
| `transform` | Normalize fields | Data Factory | `ocr` | 4.6% | $4.19 | 7.03 |
| `data` | Archive scans | Azure Storage | `transform` | 50.9% | $40.84 | 44.15 |
| `embed` | Embedding encoder | Azure OpenAI | `data` | 5.1% | $7.96 | 15.08 |
| `vector` | Vector store | AI Search | `embed` | 3.8% | $6.48 | 9.04 |
| `index` | Field index | AI Search | `data` | 4.6% | $4.78 | 6.03 |
| `search` | Hybrid search | AI Search | `vector`, `index` | 4.6% | $4.98 | 8.04 |
| `app` | Query orchestration | Container Apps | `search` | 45.8% | $84.00 | 37.96 |
| `model` | LLM inference | GPT-4o mini | `app` | 58.2% | $439.56 | 619.77 |
| `guard` | Guardrails | Content Safety | `model` | 20.8% | $17.82 | 28.74 |
| `approval` | Human approval | Logic Apps | `guard`, `identity` | 0.6% | $2.10 | 8.00 |
| `archive` | Revision archive | Blob Archive | `approval`, `data` | 3.8% | $2.59 | 4.02 |
| `monitor` | Monitoring | Azure Monitor | `archive` | 8.3% | $16.95 | 6.05 |

</details>

- **Synthetic inputs.** `scan` takes `color`, `grayscale`, `mono`. `page_number` ranges from 1 to 240.
- **Sample record.** `{"example":"SIM-1-64110","scan":"color","page_number":47,"authorized":true}`
- **Evaluation.** High page number · `page_number ≥ 217`. Check page number against archive scans before accepting indexed records.
- **FinOps.** `ocr` · Scanned pages / request × 2. 1,980,000 monthly units × $9.00 per million + $4.00 fixed = $21.82.
- **Monitoring.** `ocr` · Layout & OCR p95 for indexed records · Alert above 1,625 ms.
- **Acceptance exercise.** Restart extraction halfway through a large file. Resume missing pages and publish exactly one ordered record.
- **Business target.** Process at least 33,000 pages per day with under 5% requiring review.

### 035 Daily technology briefing

[Studio](http://localhost:3000/#/studio/digest) · [Brief](http://localhost:3000/#/studio/digest/brief) · [Walkthrough](http://localhost:3000/#/studio/digest/build) · [Data](http://localhost:3000/#/lab/digest/data) · [Evals](http://localhost:3000/#/lab/digest/evals) · [Observability](http://localhost:3000/#/lab/digest/observe) · [FinOps](http://localhost:3000/#/lab/digest/cost) · [Back to index](#scenario-index)

Prepare a region-specific morning edition of technology news from licensed feeds before local business hours.

**Azure · GPT-4o mini · Intermediate**

850 daily users or producers × 6 requests each. The design uses 1 service replica and 1 quota unit. Modeled peak demand reaches 0.89 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $303.19 | $1,600.00 | 1,584.19 ms | 9,000 ms | `model` · 10.5% |

**Critical path**

`client` → `gateway` → `identity` → `ingest` → `data` → `index` → `app` → `model` → `guard` → `notify` → `monitor`

<details>
<summary>Directed flow and component estimates · 14 components · 17 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 850 / day | Start | 0.8% | $0.00 | 30.02 |
| `gateway` | API gateway | API Management | `client` | 1.8% | $35.46 | 15.03 |
| `identity` | Identity | Microsoft Entra ID | `gateway` | 1.2% | $15.85 | 12.01 |
| `cache` | Scoped cache | Azure Redis | `identity` | 1.4% | $14.31 | 4.01 |
| `batch` | Job scheduler | Azure Batch | `identity` | 0.0% | $3.01 | 1.57 |
| `ingest` | Source connectors | Event Hubs | `identity` | 0.7% | $2.15 | 3.00 |
| `data` | Licensed news feeds | Azure Storage | `ingest`, `batch` | 4.7% | $26.16 | 20.10 |
| `index` | Field index | AI Search | `data` | 0.8% | $3.26 | 6.01 |
| `app` | Workflow | Container Apps | `index`, `cache` | 8.9% | $84.00 | 35.34 |
| `model` | LLM inference | GPT-4o mini | `app` | 10.5% | $100.29 | 1,424.54 |
| `guard` | Guardrails | Content Safety | `model` | 4.0% | $2.75 | 28.12 |
| `notify` | Notification | Event Grid | `guard` | 0.8% | $1.09 | 4.00 |
| `archive` | Revision archive | Blob Archive | `guard`, `data` | 0.7% | $2.09 | 4.00 |
| `monitor` | Monitoring | Azure Monitor | `archive`, `notify` | 1.6% | $12.77 | 6.01 |

</details>

- **Synthetic inputs.** `edition` takes `APAC`, `EMEA`, `Americas`. `article_count` ranges from 5 to 90.
- **Sample record.** `{"example":"SIM-1-39406","edition":"EMEA","article_count":72,"authorized":true}`
- **Evaluation.** High article count · `article_count ≥ 82`. Check article count against licensed news feeds before accepting morning edition.
- **FinOps.** `batch` · Batch submissions / request × 0.05. 7,268 monthly units × $1.40 per million + $3.00 fixed = $3.01.
- **Monitoring.** `batch` · Job scheduler p95 for morning edition · Alert above 1,800 ms.
- **Acceptance exercise.** Delay one publisher beyond the cutoff. Publish a partial edition once and list the missing source.
- **Business target.** At least 99% of editions ready before 07:00 local time.

### 036 Brand asset workshop

[Studio](http://localhost:3000/#/studio/creative) · [Brief](http://localhost:3000/#/studio/creative/brief) · [Walkthrough](http://localhost:3000/#/studio/creative/build) · [Data](http://localhost:3000/#/lab/creative/data) · [Evals](http://localhost:3000/#/lab/creative/evals) · [Observability](http://localhost:3000/#/lab/creative/observe) · [FinOps](http://localhost:3000/#/lab/creative/cost) · [Back to index](#scenario-index)

Generate campaign copy and artwork variants for multiple formats while protecting licensed brand assets.

**Azure · GPT-4o mini · Intermediate**

1,200 daily users or producers × 12 requests each. The design uses 1 service replica and 1 quota unit. Modeled peak demand reaches 2.00 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $389.54 | $7,500.00 | 746.02 ms | 15,000 ms | `model` · 25.4% |

**Critical path**

`client` → `gateway` → `identity` → `ingest` → `transform` → `data` → `app` → `model` → `guard` → `delivery` → `monitor`

<details>
<summary>Directed flow and component estimates · 11 components · 10 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 1,200 / day | Start | 1.8% | $0.00 | 30.06 |
| `gateway` | API gateway | API Management | `client` | 4.0% | $36.30 | 15.06 |
| `identity` | Identity | Microsoft Entra ID | `gateway` | 2.7% | $16.20 | 12.03 |
| `ingest` | Media intake | Event Hubs | `identity` | 1.7% | $2.43 | 3.01 |
| `transform` | Frame processing | Data Factory | `ingest` | 2.0% | $3.52 | 7.01 |
| `data` | Brand kits and briefs | Azure Storage | `transform` | 22.2% | $31.91 | 41.14 |
| `app` | Workflow | Container Apps | `data` | 20.0% | $84.00 | 35.88 |
| `model` | LLM inference | GPT-4o mini | `app` | 25.4% | $191.81 | 562.52 |
| `guard` | Guardrails | Content Safety | `model` | 9.1% | $7.78 | 28.28 |
| `delivery` | Creative variants | Event Grid | `guard` | 1.7% | $1.43 | 5.01 |
| `monitor` | Monitoring | Azure Monitor | `delivery` | 3.6% | $14.16 | 6.02 |

</details>

- **Synthetic inputs.** `format` takes `banner`, `poster`, `square`. `variants` ranges from 1 to 12.
- **Sample record.** `{"example":"SIM-1-47001","format":"square","variants":4,"authorized":true}`
- **Evaluation.** High variants · `variants ≥ 11`. Check variants against brand kits and briefs before accepting creative variants.
- **FinOps.** `transform` · Transform passes / request × 1. 432,000 monthly units × $1.20 per million + $3.00 fixed = $3.52.
- **Monitoring.** `transform` · Frame processing p95 for creative variants · Alert above 2,250 ms.
- **Acceptance exercise.** Request a billboard version from a digital-only asset. Exclude the asset and flag the rights conflict.
- **Business target.** At least 90% of variants pass first-round brand checks.

### 037 Inference cost reduction

[Studio](http://localhost:3000/#/studio/finops) · [Brief](http://localhost:3000/#/studio/finops/brief) · [Walkthrough](http://localhost:3000/#/studio/finops/build) · [Data](http://localhost:3000/#/lab/finops/data) · [Evals](http://localhost:3000/#/lab/finops/evals) · [Observability](http://localhost:3000/#/lab/finops/observe) · [FinOps](http://localhost:3000/#/lab/finops/cost) · [Back to index](#scenario-index)

Reduce a $20,000 monthly model budget by half while keeping measured task quality within an agreed tolerance.

**Azure · GPT-4o mini · Intermediate**

20,000 daily users or producers × 8 requests each. The design uses 4 service replicas and 2 quota units. Modeled peak demand reaches 22.22 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $1,695.28 | $10,000.00 | 643.27 ms | 2,500 ms | `data` · 61.7% |

**Critical path**

`client` → `gateway` → `identity` → `batch` → `queue` → `data` → `rules` → `app` → `router` → `model` → `evaluate` → `guard` → `ledger` → `monitor`

<details>
<summary>Directed flow and component estimates · 15 components · 18 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 20,000 / day | Start | 5.1% | $0.00 | 30.16 |
| `gateway` | Admission control | API Management | `client` | 11.1% | $49.40 | 15.19 |
| `identity` | Identity | Microsoft Entra ID | `gateway` | 7.4% | $35.00 | 12.10 |
| `batch` | Job scheduler | Azure Batch | `identity` | 4.6% | $18.72 | 7.03 |
| `queue` | Durable work queue | Service Bus | `identity`, `batch` | 3.5% | $5.92 | 4.01 |
| `data` | Usage and quality logs | Azure Storage | `queue` | 61.7% | $176.80 | 46.45 |
| `rules` | Policy checks | Functions | `data`, `identity` | 3.5% | $6.88 | 2.01 |
| `app` | Control service | Container Apps | `rules` | 55.6% | $336.00 | 39.38 |
| `router` | Model selection | API Management | `app` | 4.0% | $12.80 | 3.01 |
| `model` | LLM inference | GPT-4o mini | `router` | 47.2% | $828.00 | 427.07 |
| `evaluate` | Quality evaluation | AI Foundry | `model`, `data` | 13.9% | $40.80 | 15.81 |
| `guard` | Guardrails | Content Safety | `evaluate` | 25.3% | $86.40 | 28.95 |
| `delivery` | Cost-aware routing | Event Grid | `guard` | 4.6% | $8.80 | 5.02 |
| `ledger` | Cost reconciliation | Azure SQL | `guard` | 6.2% | $17.76 | 6.04 |
| `monitor` | Monitoring | Azure Monitor | `delivery`, `ledger` | 10.1% | $72.00 | 6.07 |

</details>

- **Synthetic inputs.** `task` takes `rewrite`, `extract`, `summarize`. `output_tokens` ranges from 30 to 1,500.
- **Sample record.** `{"example":"SIM-1-44615","task":"extract","output_tokens":1184,"authorized":true}`
- **Evaluation.** High output tokens · `output_tokens ≥ 1353`. Check output tokens against usage and quality logs before accepting cost-aware routing.
- **FinOps.** `evaluate` · Quality checks / request × 2. 9,600,000 monthly units × $3.00 per million + $12.00 fixed = $40.80.
- **Monitoring.** `queue` · Durable work queue p95 for cost-aware routing · Alert above 300 ms.
- **Acceptance exercise.** Double the retry rate for the low-cost model and compare cost per successful task with the baseline.
- **Business target.** Spend at most $10,000 per month with less than one point of quality loss.

### 038 Bank service safeguards

[Studio](http://localhost:3000/#/studio/banking) · [Brief](http://localhost:3000/#/studio/banking/brief) · [Walkthrough](http://localhost:3000/#/studio/banking/build) · [Data](http://localhost:3000/#/lab/banking/data) · [Evals](http://localhost:3000/#/lab/banking/evals) · [Observability](http://localhost:3000/#/lab/banking/observe) · [FinOps](http://localhost:3000/#/lab/banking/cost) · [Back to index](#scenario-index)

Answer common banking questions under strict privacy controls and direct personalized advice requests to qualified staff.

**Azure · GPT-4o mini · Advanced**

24,000 daily users or producers × 4 requests each. The design uses 3 service replicas and 1 quota unit. Modeled peak demand reaches 13.33 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $1,105.97 | $9,500.00 | 650.85 ms | 2,500 ms | `model` · 56.7% |

**Critical path**

`client` → `gateway` → `identity` → `queue` → `redact` → `data` → `rules` → `app` → `router` → `model` → `guard` → `approval` → `delivery` → `audit` → `monitor`

<details>
<summary>Directed flow and component estimates · 15 components · 18 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Conversation | 24,000 / day | Start | 4.0% | $0.00 | 30.13 |
| `gateway` | Admission control | API Management | `client` | 8.9% | $43.64 | 15.15 |
| `identity` | Purpose & access | Microsoft Entra ID | `gateway` | 5.9% | $39.00 | 12.08 |
| `queue` | Durable work queue | Service Bus | `identity` | 5.6% | $5.30 | 5.69 |
| `redact` | Sensitive data filter | AI Language | `queue` | 4.9% | $14.64 | 7.04 |
| `data` | Approved banking FAQs | Azure Storage | `redact` | 49.4% | $121.08 | 43.90 |
| `rules` | Policy checks | Functions | `data`, `identity` | 2.8% | $4.73 | 2.01 |
| `app` | Control service | Container Apps | `rules`, `identity` | 44.4% | $252.00 | 37.80 |
| `router` | Model selection | API Management | `app` | 3.2% | $8.88 | 3.01 |
| `model` | LLM inference | GPT-4o mini | `router` | 56.7% | $496.80 | 443.26 |
| `guard` | Guardrails | Content Safety | `model` | 20.2% | $51.84 | 28.71 |
| `approval` | Human approval | Logic Apps | `guard`, `identity` | 1.0% | $6.48 | 8.01 |
| `delivery` | Screened response | Event Grid | `approval` | 3.7% | $5.88 | 5.02 |
| `audit` | Audit trail | Blob Storage | `delivery`, `identity` | 2.8% | $5.30 | 3.01 |
| `monitor` | Monitoring | Azure Monitor | `audit` | 8.1% | $50.40 | 6.05 |

</details>

- **Synthetic inputs.** `intent` takes `branch hours`, `fees`, `transfers`. `redactions` ranges from 0 to 5.
- **Sample record.** `{"example":"SIM-1-08128","intent":"fees","redactions":5,"authorized":true}`
- **Evaluation.** High redactions · `redactions ≥ 5`. Check redactions against approved banking faqs before accepting screened response.
- **FinOps.** `queue` · Enqueue and dequeue / request × 2. 5,760,000 monthly units × $0.40 per million + $3.00 fixed = $5.30.
- **Monitoring.** `queue` · Durable work queue p95 for screened response · Alert above 300 ms.
- **Acceptance exercise.** Use synthetic account numbers in a question. Check redaction in prompts, traces, replies and escalations.
- **Business target.** Zero unmasked account identifiers in the evaluation transcript.

### 039 Personalized shopping shelf

[Studio](http://localhost:3000/#/studio/ranking) · [Brief](http://localhost:3000/#/studio/ranking/brief) · [Walkthrough](http://localhost:3000/#/studio/ranking/build) · [Data](http://localhost:3000/#/lab/ranking/data) · [Evals](http://localhost:3000/#/lab/ranking/evals) · [Observability](http://localhost:3000/#/lab/ranking/observe) · [FinOps](http://localhost:3000/#/lab/ranking/cost) · [Back to index](#scenario-index)

Rank relevant in-stock items for each visit and provide a useful shelf for shoppers without history.

**Azure · XGBoost · Intermediate**

120,000 daily users or producers × 12 requests each. The design uses 22 service replicas and 9 quota units. Modeled peak demand reaches 150.00 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $5,873.84 | $6,200.00 | 60.32 ms | 140 ms | `model` · 69.4% |

**Critical path**

`client` → `stream` → `data` → `rerank` → `enrich` → `feature` → `app` → `model` → `guard` → `delivery` → `archive` → `monitor`

<details>
<summary>Directed flow and component estimates · 12 components · 13 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Edge producer | 120,000 / day | Start | 6.2% | $0.00 | 4.53 |
| `stream` | Ordered event log | Stream Analytics | `client` | 8.5% | $282.80 | 1.28 |
| `data` | Catalog and clicks | Azure ML | `stream` | 37.9% | $895.60 | 3.18 |
| `rerank` | Candidate ranking | AI Search | `data` | 6.8% | $195.60 | 1.81 |
| `enrich` | Session history | Functions | `rerank`, `client` | 6.8% | $104.48 | 1.21 |
| `feature` | Feature service | Azure ML | `enrich` | 5.7% | $117.84 | 0.91 |
| `app` | Scoring service | Container Apps | `feature` | 68.2% | $1,848.00 | 6.38 |
| `model` | ML endpoint | XGBoost | `app` | 69.4% | $1,036.80 | 34.36 |
| `guard` | Guardrails | Content Safety | `model` | 31.0% | $777.60 | 4.39 |
| `delivery` | Ranked products | Event Grid | `guard` | 5.7% | $65.20 | 0.75 |
| `archive` | Revision archive | Blob Archive | `delivery`, `data` | 5.7% | $69.92 | 0.60 |
| `monitor` | Monitoring | Azure Monitor | `archive` | 12.4% | $480.00 | 0.91 |

</details>

- **Synthetic inputs.** `shelf` takes `popular`, `related`, `recent`. `candidates` ranges from 25 to 500.
- **Sample record.** `{"example":"SIM-1-39205","shelf":"popular","candidates":364,"authorized":true}`
- **Evaluation.** High candidates · `candidates ≥ 453`. Check candidates against catalog and clicks before accepting ranked products.
- **FinOps.** `stream` · Stream events / request × 2. 86,400,000 monthly units × $2.00 per million + $110.00 fixed = $282.80.
- **Monitoring.** `model` · ML endpoint p95 for ranked products · Alert above 91 ms.
- **Acceptance exercise.** Remove the highest-ranked item from stock. Fill its position with an eligible alternative without repeating products.
- **Business target.** At least 98% of recommended products available when selected.

### 040 Fine-tuning platform selection

[Studio](http://localhost:3000/#/studio/tuning) · [Brief](http://localhost:3000/#/studio/tuning/brief) · [Walkthrough](http://localhost:3000/#/studio/tuning/build) · [Data](http://localhost:3000/#/lab/tuning/data) · [Evals](http://localhost:3000/#/lab/tuning/evals) · [Observability](http://localhost:3000/#/lab/tuning/observe) · [FinOps](http://localhost:3000/#/lab/tuning/cost) · [Back to index](#scenario-index)

Compare managed training with a private GPU environment for adapting a model to internal service terminology.

**Azure · GPT-4o mini · Advanced**

200 daily users or producers × 12 requests each. The design uses 1 service replica and 1 quota unit. Modeled peak demand reaches 0.33 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $213.52 | $12,000.00 | 598.92 ms | 5,000 ms | `data` · 3.7% |

**Critical path**

`client` → `gateway` → `identity` → `ingest` → `redact` → `data` → `rules` → `app` → `router` → `model` → `reconcile` → `evaluate` → `guard` → `delivery` → `audit` → `monitor`

<details>
<summary>Directed flow and component estimates · 18 components · 23 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 200 / day | Start | 0.3% | $0.00 | 30.01 |
| `gateway` | API gateway | API Management | `client` | 0.7% | $35.22 | 15.01 |
| `identity` | Purpose & access | Microsoft Entra ID | `gateway` | 0.4% | $15.20 | 12.01 |
| `ingest` | Source connectors | Event Hubs | `identity` | 0.3% | $2.07 | 3.00 |
| `redact` | Sensitive data filter | AI Language | `ingest` | 0.4% | $2.22 | 7.00 |
| `data` | Curated examples | Azure Storage | `redact` | 3.7% | $26.15 | 40.15 |
| `training` | Training pipeline | Azure ML | `data` | 0.0% | $10.01 | 2.83 |
| `registry` | Version registry | Azure ML | `training` | 0.3% | $2.04 | 3.00 |
| `rules` | Policy checks | Functions | `data`, `identity` | 0.2% | $1.04 | 2.00 |
| `app` | Control service | Container Apps | `rules`, `identity` | 3.3% | $84.00 | 35.12 |
| `router` | Model selection | API Management | `app` | 0.2% | $2.07 | 3.00 |
| `model` | LLM inference | GPT-4o mini | `router`, `registry` | 1.4% | $12.42 | 392.56 |
| `reconcile` | Result reconciliation | Data Factory | `model`, `data` | 0.3% | $2.07 | 6.00 |
| `evaluate` | Quality evaluation | AI Foundry | `reconcile`, `data` | 0.4% | $3.22 | 11.00 |
| `guard` | Guardrails | Content Safety | `evaluate` | 1.5% | $1.30 | 28.04 |
| `delivery` | Training comparison | Event Grid | `guard` | 0.3% | $1.07 | 5.00 |
| `audit` | Audit trail | Blob Storage | `delivery`, `identity` | 0.2% | $1.06 | 3.00 |
| `monitor` | Monitoring | Azure Monitor | `audit` | 0.6% | $12.36 | 6.00 |

</details>

- **Synthetic inputs.** `training` takes `managed`, `private GPU`. `gpu_hours` ranges from 1 to 240.
- **Sample record.** `{"example":"SIM-1-11544","training":"managed","gpu_hours":91,"authorized":true}`
- **Evaluation.** High gpu hours · `gpu_hours ≥ 217`. Check gpu hours against curated examples before accepting training comparison.
- **FinOps.** `training` · Amortized training jobs / request × 0.02. 1,440 monthly units × $9.00 per million + $10.00 fixed = $10.01.
- **Monitoring.** `training` · Training pipeline p95 for training comparison · Alert above 2,000 ms.
- **Acceptance exercise.** Run the cost model at low and high utilization. Include setup, failed jobs and idle capacity for each option.
- **Business target.** Lowest total cost per accepted model at a fixed evaluation target.

### 041 Edge quality inspection

[Studio](http://localhost:3000/#/studio/quality) · [Brief](http://localhost:3000/#/studio/quality/brief) · [Walkthrough](http://localhost:3000/#/studio/quality/build) · [Data](http://localhost:3000/#/lab/quality/data) · [Evals](http://localhost:3000/#/lab/quality/evals) · [Observability](http://localhost:3000/#/lab/quality/observe) · [FinOps](http://localhost:3000/#/lab/quality/cost) · [Back to index](#scenario-index)

Inspect products on a moving line locally and send uncertain images to a quality engineer without stopping production.

**Azure · MobileNetV3 · Advanced**

240 daily users or producers × 3,000 requests each. The design uses 11 service replicas and 5 quota units. Modeled peak demand reaches 75.00 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $3,250.64 | $7,500.00 | 54.80 ms | 90 ms | `app` · 68.2% |

**Critical path**

`client` → `identity` → `stream` → `ingest` → `transform` → `data` → `feature` → `app` → `model` → `rules` → `evaluate` → `guard` → `delivery` → `monitor`

<details>
<summary>Directed flow and component estimates · 14 components · 14 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Edge producer | 240 / day | Start | 6.2% | $0.00 | 4.53 |
| `identity` | Identity | Microsoft Entra ID | `client` | 9.1% | $15.24 | 1.82 |
| `stream` | Ordered event log | Stream Analytics | `identity` | 4.3% | $98.20 | 0.90 |
| `ingest` | Media intake | Event Hubs | `stream` | 5.7% | $43.60 | 0.45 |
| `transform` | Frame processing | Data Factory | `ingest` | 6.8% | $58.92 | 1.06 |
| `data` | Line camera frames | Azure ML | `transform` | 37.9% | $447.80 | 3.18 |
| `feature` | Feature service | Azure ML | `data` | 5.7% | $58.92 | 0.91 |
| `app` | Scoring service | Container Apps | `feature` | 68.2% | $924.00 | 6.38 |
| `model` | ML endpoint | MobileNetV3 | `app` | 62.5% | $756.00 | 26.83 |
| `rules` | Decision thresholds | Functions | `model` | 4.3% | $23.96 | 0.30 |
| `evaluate` | Quality evaluation | AI Foundry | `rules`, `data` | 17.0% | $162.60 | 2.38 |
| `guard` | Guardrails | Content Safety | `evaluate` | 31.0% | $388.80 | 4.39 |
| `delivery` | Inspection flag | Event Grid | `guard` | 5.7% | $32.60 | 0.75 |
| `monitor` | Monitoring | Azure Monitor | `delivery` | 12.4% | $240.00 | 0.91 |

</details>

- **Synthetic inputs.** `line` takes `A`, `B`, `C`. `exposure_us` ranges from 150 to 2,600.
- **Sample record.** `{"example":"SIM-1-77098","line":"B","exposure_us":903,"authorized":true}`
- **Evaluation.** Low exposure us · `exposure_us ≤ 395`. Check exposure us against line camera frames before accepting inspection flag.
- **FinOps.** `evaluate` · Quality checks / request × 2. 43,200,000 monthly units × $3.00 per million + $33.00 fixed = $162.60.
- **Monitoring.** `model` · ML endpoint p95 for inspection flag · Alert above 59 ms.
- **Acceptance exercise.** Dim one camera and disconnect the uplink. Flag the image-quality change and preserve a local review queue.
- **Business target.** Catch at least 98% of confirmed defects before the sorting gate.

### 042 Test-driven coding assistant

[Studio](http://localhost:3000/#/studio/sandbox) · [Brief](http://localhost:3000/#/studio/sandbox/brief) · [Walkthrough](http://localhost:3000/#/studio/sandbox/build) · [Data](http://localhost:3000/#/lab/sandbox/data) · [Evals](http://localhost:3000/#/lab/sandbox/evals) · [Observability](http://localhost:3000/#/lab/sandbox/observe) · [FinOps](http://localhost:3000/#/lab/sandbox/cost) · [Back to index](#scenario-index)

Draft a small code change, run approved tests in an isolated workspace and present the evidence to an engineer.

**Azure · GPT-4o mini · Advanced**

2,200 daily users or producers × 9 requests each. The design uses 1 service replica and 2 quota units. Modeled peak demand reaches 4.13 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $669.31 | $4,200.00 | 1,645.15 ms | 15,000 ms | `data` · 68.8% |

**Critical path**

`client` → `gateway` → `identity` → `data` → `app` → `tool` → `model` → `guard` → `approval` → `delivery` → `audit` → `monitor`

<details>
<summary>Directed flow and component estimates · 12 components · 15 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Conversation | 2,200 / day | Start | 3.8% | $0.00 | 30.12 |
| `gateway` | API gateway | API Management | `client` | 8.3% | $36.78 | 15.13 |
| `identity` | Identity | Microsoft Entra ID | `gateway` | 5.5% | $17.20 | 12.07 |
| `data` | Workspace and tests | Azure Storage | `identity` | 68.8% | $39.26 | 73.20 |
| `app` | Task planner | Container Apps | `data`, `identity` | 41.3% | $84.00 | 37.46 |
| `tool` | Read-only tools | Logic Apps | `app`, `data` | 10.3% | $5.09 | 22.89 |
| `model` | LLM inference | GPT-4o mini | `tool` | 38.0% | $456.19 | 1,403.56 |
| `guard` | Guardrails | Content Safety | `model` | 18.8% | $10.69 | 28.65 |
| `approval` | Human approval | Logic Apps | `guard`, `identity` | 0.6% | $2.06 | 8.00 |
| `delivery` | Patch with test results | Event Grid | `approval` | 3.4% | $1.59 | 5.02 |
| `audit` | Audit trail | Blob Storage | `delivery`, `identity` | 2.6% | $1.48 | 3.01 |
| `monitor` | Monitoring | Azure Monitor | `audit` | 7.5% | $14.97 | 6.05 |

</details>

- **Synthetic inputs.** `suite` takes `unit`, `integration`, `smoke`. `time_limit_sec` ranges from 15 to 300.
- **Sample record.** `{"example":"SIM-1-17702","suite":"smoke","time_limit_sec":223,"authorized":true}`
- **Evaluation.** High time limit sec · `time_limit_sec ≥ 272`. Check time limit sec against workspace and tests before accepting patch with test results.
- **FinOps.** `tool` · External tool calls / request × 2. 1,188,000 monthly units × $2.60 per million + $2.00 fixed = $5.09.
- **Monitoring.** `tool` · Read-only tools p95 for patch with test results · Alert above 4,500 ms.
- **Acceptance exercise.** Run a test fixture that exceeds the time limit. Stop the job, clean the workspace and report incomplete results.
- **Business target.** All proposed test results tied to the exact patch revision.

### 043 Supplier portal operator

[Studio](http://localhost:3000/#/studio/portals) · [Brief](http://localhost:3000/#/studio/portals/brief) · [Walkthrough](http://localhost:3000/#/studio/portals/build) · [Data](http://localhost:3000/#/lab/portals/data) · [Evals](http://localhost:3000/#/lab/portals/evals) · [Observability](http://localhost:3000/#/lab/portals/observe) · [FinOps](http://localhost:3000/#/lab/portals/cost) · [Back to index](#scenario-index)

Collect shipment status from approved supplier portals that lack an API and route ambiguous cases to staff.

**Azure · GPT-4o mini · Advanced**

850 daily users or producers × 16 requests each. The design uses 1 service replica and 1 quota unit. Modeled peak demand reaches 2.83 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $524.19 | $3,100.00 | 1,713.00 ms | 12,000 ms | `model` · 52.1% |

**Critical path**

`client` → `gateway` → `identity` → `data` → `enrich` → `rules` → `app` → `tool` → `router` → `model` → `guard` → `approval` → `ledger` → `audit` → `monitor`

<details>
<summary>Directed flow and component estimates · 16 components · 22 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 850 / day | Start | 2.6% | $0.00 | 30.08 |
| `gateway` | API gateway | API Management | `client` | 5.7% | $36.22 | 15.09 |
| `identity` | Identity | Microsoft Entra ID | `gateway` | 3.8% | $15.85 | 12.05 |
| `data` | Supplier portals | Azure Storage | `identity` | 47.2% | $34.79 | 65.37 |
| `enrich` | Live context | Functions | `data`, `identity` | 2.8% | $2.57 | 8.02 |
| `rules` | Policy checks | Functions | `enrich`, `identity` | 1.8% | $1.24 | 2.00 |
| `app` | Task planner | Container Apps | `rules`, `identity` | 28.3% | $84.00 | 36.38 |
| `tool` | Bounded tool calls | Logic Apps | `app`, `data` | 7.1% | $4.12 | 22.80 |
| `router` | Model selection | API Management | `tool` | 2.0% | $2.41 | 3.01 |
| `model` | LLM inference | GPT-4o mini | `router` | 52.1% | $313.34 | 1,466.72 |
| `guard` | Guardrails | Content Safety | `model` | 12.9% | $7.34 | 28.41 |
| `approval` | Human approval | Logic Apps | `guard`, `identity` | 0.4% | $2.04 | 8.00 |
| `delivery` | Shipment update | Event Grid | `approval` | 2.4% | $1.41 | 5.01 |
| `ledger` | Usage accounting | Azure SQL | `approval` | 3.1% | $3.49 | 6.02 |
| `audit` | Audit trail | Blob Storage | `delivery`, `identity`, `ledger` | 1.8% | $1.33 | 3.01 |
| `monitor` | Monitoring | Azure Monitor | `audit` | 5.2% | $14.04 | 6.03 |

</details>

- **Synthetic inputs.** `shipment` takes `dispatched`, `in transit`, `arrived`. `status_age_min` ranges from 1 to 480.
- **Sample record.** `{"example":"SIM-1-06591","shipment":"in transit","status_age_min":157,"authorized":true}`
- **Evaluation.** High status age min · `status_age_min ≥ 433`. Check status age min against supplier portals before accepting shipment update.
- **FinOps.** `tool` · External tool calls / request × 2. 816,000 monthly units × $2.60 per million + $2.00 fixed = $4.12.
- **Monitoring.** `tool` · Bounded tool calls p95 for shipment update · Alert above 3,600 ms.
- **Acceptance exercise.** Reverse the order of shipment rows and rename a heading. Require an exact shipment ID or request help.
- **Business target.** At least 98% of reported shipment states agree with manual checks.

### 044 Service ownership explorer

[Studio](http://localhost:3000/#/studio/ownership) · [Brief](http://localhost:3000/#/studio/ownership/brief) · [Walkthrough](http://localhost:3000/#/studio/ownership/build) · [Data](http://localhost:3000/#/lab/ownership/data) · [Evals](http://localhost:3000/#/lab/ownership/evals) · [Observability](http://localhost:3000/#/lab/ownership/observe) · [FinOps](http://localhost:3000/#/lab/ownership/cost) · [Back to index](#scenario-index)

Trace dependencies from a business process to the applications, teams and escalation contacts that support it.

**Azure · GPT-4o mini · Advanced**

6,000 daily users or producers × 5 requests each. The design uses 1 service replica and 1 quota unit. Modeled peak demand reaches 6.25 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $494.40 | $3,700.00 | 908.87 ms | 2,800 ms | `app` · 62.5% |

**Critical path**

`client` → `gateway` → `identity` → `ingest` → `data` → `graph` → `search` → `rerank` → `app` → `model` → `rules` → `guard` → `approval` → `monitor`

<details>
<summary>Directed flow and component estimates · 17 components · 20 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 6,000 / day | Start | 5.7% | $0.00 | 30.18 |
| `gateway` | API gateway | API Management | `client` | 12.5% | $37.70 | 15.21 |
| `identity` | Identity | Microsoft Entra ID | `gateway` | 8.3% | $21.00 | 12.11 |
| `cache` | Scoped cache | Azure Redis | `identity` | 9.6% | $15.80 | 4.04 |
| `ingest` | Source connectors | Event Hubs | `identity` | 5.2% | $2.90 | 3.02 |
| `data` | Service knowledge graph | Azure AI Search | `ingest` | 55.6% | $36.52 | 45.00 |
| `graph` | Relationship graph | Cosmos DB | `data` | 16.7% | $11.48 | 21.20 |
| `index` | Field index | AI Search | `data` | 5.0% | $4.30 | 6.03 |
| `search` | Path search | AI Search | `graph`, `index` | 5.0% | $4.44 | 8.04 |
| `rerank` | Candidate ranking | AI Search | `search` | 5.0% | $5.16 | 12.06 |
| `app` | Query orchestration | Container Apps | `rerank`, `cache` | 62.5% | $84.00 | 40.83 |
| `model` | LLM inference | GPT-4o mini | `app` | 36.0% | $233.28 | 676.00 |
| `rules` | Output rules | Functions | `model` | 3.1% | $1.43 | 2.01 |
| `guard` | Guardrails | Content Safety | `rules` | 28.4% | $16.20 | 29.11 |
| `approval` | Human approval | Logic Apps | `guard`, `identity` | 1.4% | $2.15 | 8.01 |
| `notify` | Operations alert | Event Grid | `rules` | 5.7% | $1.54 | 4.02 |
| `monitor` | Monitoring | Azure Monitor | `approval`, `notify` | 11.4% | $16.50 | 6.08 |

</details>

- **Synthetic inputs.** `asset` takes `dataset`, `application`, `API`. `graph_depth` ranges from 1 to 6.
- **Sample record.** `{"example":"SIM-1-10304","asset":"application","graph_depth":4,"authorized":true}`
- **Evaluation.** High graph depth · `graph_depth ≥ 6`. Check graph depth against service knowledge graph before accepting ownership path.
- **FinOps.** `graph` · Relationship expansions / request × 3. 2,160,000 monthly units × $3.00 per million + $5.00 fixed = $11.48.
- **Monitoring.** `graph` · Relationship graph p95 for ownership path · Alert above 504 ms.
- **Acceptance exercise.** Move a service between teams. Return the active owner today and the former owner for a dated historical query.
- **Business target.** At least 95% of sampled ownership paths confirmed by service owners.

### 045 Subscription retention planning

[Studio](http://localhost:3000/#/studio/churn) · [Brief](http://localhost:3000/#/studio/churn/brief) · [Walkthrough](http://localhost:3000/#/studio/churn/build) · [Data](http://localhost:3000/#/lab/churn/data) · [Evals](http://localhost:3000/#/lab/churn/evals) · [Observability](http://localhost:3000/#/lab/churn/observe) · [FinOps](http://localhost:3000/#/lab/churn/cost) · [Back to index](#scenario-index)

Produce a nightly list of customers likely to cancel next month so retention teams can plan permitted outreach.

**Azure · XGBoost · Intermediate**

100,000 daily users or producers × 1 request each. The design uses 2 service replicas and 1 quota unit. Modeled peak demand reaches 10.42 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $640.60 | $2,100.00 | 60.26 ms | 1,000 ms | `app` · 52.1% |

**Critical path**

`client` → `gateway` → `identity` → `batch` → `queue` → `data` → `index` → `rerank` → `feature` → `app` → `model` → `rules` → `guard` → `delivery` → `archive` → `monitor`

<details>
<summary>Directed flow and component estimates · 17 components · 18 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 100,000 / day | Start | 4.7% | $0.00 | 4.52 |
| `gateway` | Admission control | API Management | `client` | 10.4% | $44.00 | 2.28 |
| `identity` | Identity | Microsoft Entra ID | `gateway` | 6.9% | $115.00 | 1.81 |
| `batch` | Job scheduler | Azure Batch | `identity` | 4.3% | $10.20 | 1.05 |
| `ingest` | Source connectors | Event Hubs | `identity` | 4.3% | $7.00 | 0.45 |
| `queue` | Durable work queue | Service Bus | `ingest`, `batch` | 3.3% | $3.20 | 0.60 |
| `data` | Subscription snapshots | Azure ML | `queue` | 28.9% | $74.00 | 3.12 |
| `index` | Field index | AI Search | `data` | 5.2% | $11.40 | 0.90 |
| `rerank` | Candidate ranking | AI Search | `index` | 5.2% | $15.00 | 1.81 |
| `feature` | Feature service | Azure ML | `rerank` | 8.7% | $13.20 | 1.28 |
| `app` | Scoring service | Container Apps | `feature` | 52.1% | $168.00 | 5.82 |
| `model` | ML endpoint | XGBoost | `app` | 43.4% | $72.00 | 30.15 |
| `rules` | Decision thresholds | Functions | `model` | 3.3% | $3.80 | 0.30 |
| `guard` | Guardrails | Content Safety | `rules` | 23.7% | $54.00 | 4.33 |
| `delivery` | Risk-ranked accounts | Event Grid | `guard` | 4.3% | $5.00 | 0.75 |
| `archive` | Revision archive | Blob Archive | `delivery`, `data` | 4.3% | $5.80 | 0.60 |
| `monitor` | Monitoring | Azure Monitor | `archive` | 9.5% | $39.00 | 0.91 |

</details>

- **Synthetic inputs.** `plan` takes `basic`, `premium`, `family`. `inactive_days` ranges from 0 to 65.
- **Sample record.** `{"example":"SIM-1-29236","plan":"premium","inactive_days":24,"authorized":true}`
- **Evaluation.** High inactive days · `inactive_days ≥ 59`. Check inactive days against subscription snapshots before accepting risk-ranked accounts.
- **FinOps.** `feature` · Feature reads / request × 2. 6,000,000 monthly units × $1.20 per million + $6.00 fixed = $13.20.
- **Monitoring.** `queue` · Durable work queue p95 for risk-ranked accounts · Alert above 120 ms.
- **Acceptance exercise.** Add a cancellation ticket after the scoring cutoff. Verify that the earlier prediction remains unchanged.
- **Business target.** Top risk decile captures at least 40% of next-month cancellations.

### 046 Grocery replenishment forecasts

[Studio](http://localhost:3000/#/studio/grocery) · [Brief](http://localhost:3000/#/studio/grocery/brief) · [Walkthrough](http://localhost:3000/#/studio/grocery/build) · [Data](http://localhost:3000/#/lab/grocery/data) · [Evals](http://localhost:3000/#/lab/grocery/evals) · [Observability](http://localhost:3000/#/lab/grocery/observe) · [FinOps](http://localhost:3000/#/lab/grocery/cost) · [Back to index](#scenario-index)

Plan next-day quantities for perishable goods across 300 stores while limiting shortages and discarded inventory.

**Azure · XGBoost · Intermediate**

300 daily users or producers × 850 requests each. The design uses 4 service replicas and 2 quota units. Modeled peak demand reaches 26.56 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $1,130.04 | $3,000.00 | 61.58 ms | 1,800 ms | `app` · 66.4% |

**Critical path**

`client` → `gateway` → `identity` → `queue` → `data` → `enrich` → `feature` → `app` → `model` → `forecast` → `rules` → `guard` → `delivery` → `monitor`

<details>
<summary>Directed flow and component estimates · 14 components · 15 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 300 / day | Start | 6.0% | $0.00 | 4.53 |
| `gateway` | Admission control | API Management | `client` | 13.3% | $57.95 | 2.28 |
| `identity` | Identity | Microsoft Entra ID | `gateway` | 8.9% | $15.30 | 1.82 |
| `queue` | Durable work queue | Service Bus | `identity` | 4.2% | $7.06 | 0.60 |
| `data` | Sales and stock levels | Azure ML | `queue` | 36.9% | $161.20 | 3.18 |
| `enrich` | Live context | Functions | `data`, `identity` | 6.6% | $18.71 | 1.21 |
| `feature` | Windowed features | Azure ML | `enrich` | 5.5% | $21.18 | 0.91 |
| `app` | Scoring service | Container Apps | `feature` | 66.4% | $336.00 | 6.29 |
| `model` | ML endpoint | XGBoost | `app` | 55.3% | $183.60 | 31.47 |
| `forecast` | Forecast intervals | Azure ML | `model`, `feature` | 24.9% | $84.85 | 2.95 |
| `rules` | Decision thresholds | Functions | `forecast` | 4.2% | $8.59 | 0.30 |
| `guard` | Guardrails | Content Safety | `rules` | 30.2% | $137.70 | 4.38 |
| `delivery` | Replenishment plan | Event Grid | `guard` | 5.5% | $11.65 | 0.75 |
| `monitor` | Monitoring | Azure Monitor | `delivery` | 12.1% | $86.25 | 0.91 |

</details>

- **Synthetic inputs.** `aisle` takes `produce`, `bakery`, `dairy`. `units_sold` ranges from 1 to 300.
- **Sample record.** `{"example":"SIM-1-04754","aisle":"dairy","units_sold":212,"authorized":true}`
- **Evaluation.** High units sold · `units_sold ≥ 271`. Check units sold against sales and stock levels before accepting replenishment plan.
- **FinOps.** `forecast` · Forecast horizons / request × 3. 22,950,000 monthly units × $3.00 per million + $16.00 fixed = $84.85.
- **Monitoring.** `queue` · Durable work queue p95 for replenishment plan · Alert above 216 ms.
- **Acceptance exercise.** Replay a promotion with a midday stockout. Flag the censored sales interval and preserve the demand estimate.
- **Business target.** Reduce waste at a constant on-shelf availability target.

### 047 Lending review explanations

[Studio](http://localhost:3000/#/studio/credit) · [Brief](http://localhost:3000/#/studio/credit/brief) · [Walkthrough](http://localhost:3000/#/studio/credit/build) · [Data](http://localhost:3000/#/lab/credit/data) · [Evals](http://localhost:3000/#/lab/credit/evals) · [Observability](http://localhost:3000/#/lab/credit/observe) · [FinOps](http://localhost:3000/#/lab/credit/cost) · [Back to index](#scenario-index)

Prepare traceable risk estimates and reason codes for qualified credit reviewers to assess under lending policy.

**Azure · XGBoost · Advanced**

5,000 daily users or producers × 3 requests each. The design uses 1 service replica and 1 quota unit. Modeled peak demand reaches 1.56 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $232.51 | $1,800.00 | 59.29 ms | 400 ms | `app` · 15.6% |

**Critical path**

`client` → `gateway` → `identity` → `ingest` → `data` → `embed` → `vector` → `search` → `feature` → `app` → `model` → `rules` → `guard` → `approval` → `ledger` → `audit` → `monitor`

<details>
<summary>Directed flow and component estimates · 18 components · 21 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Edge producer | 5,000 / day | Start | 1.4% | $0.00 | 4.51 |
| `gateway` | API gateway | API Management | `client` | 3.1% | $36.35 | 2.26 |
| `identity` | Purpose & access | Microsoft Entra ID | `gateway` | 2.1% | $20.00 | 1.80 |
| `ingest` | Source connectors | Event Hubs | `identity` | 1.3% | $2.45 | 0.45 |
| `data` | Approved credit inputs | Azure ML | `ingest` | 8.7% | $28.60 | 3.03 |
| `embed` | Embedding encoder | Azure OpenAI | `data` | 1.7% | $5.80 | 2.25 |
| `vector` | Vector store | AI Search | `embed` | 1.3% | $5.13 | 1.35 |
| `search` | Source search | AI Search | `vector` | 1.6% | $3.90 | 1.20 |
| `feature` | Feature service | Azure ML | `search` | 1.3% | $3.54 | 0.90 |
| `app` | Scoring service | Container Apps | `feature` | 15.6% | $84.00 | 5.35 |
| `model` | ML endpoint | XGBoost | `app` | 6.5% | $10.80 | 28.19 |
| `rules` | Decision thresholds | Functions | `model` | 1.0% | $1.27 | 0.30 |
| `guard` | Guardrails | Content Safety | `rules` | 7.1% | $8.10 | 4.23 |
| `approval` | Human approval | Logic Apps | `guard`, `identity` | 0.7% | $2.15 | 1.20 |
| `notify` | Operations alert | Event Grid | `rules` | 1.4% | $1.27 | 0.60 |
| `ledger` | Cost reconciliation | Azure SQL | `approval` | 1.7% | $3.54 | 0.90 |
| `audit` | Audit trail | Blob Storage | `approval`, `identity`, `ledger` | 1.0% | $1.36 | 0.45 |
| `monitor` | Monitoring | Azure Monitor | `audit`, `notify` | 2.8% | $14.25 | 0.90 |

</details>

- **Synthetic inputs.** `fixture` takes `complete`, `thin history`, `manual review`. `history_months` ranges from 1 to 180.
- **Sample record.** `{"example":"SIM-1-39746","fixture":"manual review","history_months":85,"authorized":true}`
- **Evaluation.** fixture exception · `fixture = manual review`. Review manual review records before releasing reason code packet.
- **FinOps.** `vector` · Vector queries / request × 1. 450,000 monthly units × $2.50 per million + $4.00 fixed = $5.13.
- **Monitoring.** `model` · ML endpoint p95 for reason code packet · Alert above 260 ms.
- **Acceptance exercise.** Change one approved input in a synthetic application. Verify the score, ranked reasons and version record together.
- **Business target.** Every reported reason maps to a verified factor used in the score.

### 048 Service request classification

[Studio](http://localhost:3000/#/studio/tickets) · [Brief](http://localhost:3000/#/studio/tickets/brief) · [Walkthrough](http://localhost:3000/#/studio/tickets/build) · [Data](http://localhost:3000/#/lab/tickets/data) · [Evals](http://localhost:3000/#/lab/tickets/evals) · [Observability](http://localhost:3000/#/lab/tickets/observe) · [FinOps](http://localhost:3000/#/lab/tickets/cost) · [Back to index](#scenario-index)

Use reviewed labels from a larger model to train a small classifier that routes help desk tickets to specialist queues.

**Azure · XGBoost · Intermediate**

22,000 daily users or producers × 2 requests each. The design uses 1 service replica and 1 quota unit. Modeled peak demand reaches 4.58 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $265.66 | $1,500.00 | 53.83 ms | 350 ms | `app` · 45.8% |

**Critical path**

`client` → `identity` → `ingest` → `queue` → `data` → `feature` → `app` → `router` → `model` → `evaluate` → `guard` → `delivery` → `monitor`

<details>
<summary>Directed flow and component estimates · 15 components · 16 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Edge producer | 22,000 / day | Start | 4.2% | $0.00 | 4.52 |
| `identity` | Identity | Microsoft Entra ID | `client` | 6.1% | $37.00 | 1.81 |
| `ingest` | Source connectors | Event Hubs | `identity` | 3.8% | $3.32 | 0.45 |
| `queue` | Durable work queue | Service Bus | `ingest` | 2.9% | $1.53 | 0.60 |
| `data` | Resolved tickets | Azure ML | `queue` | 25.5% | $35.56 | 3.10 |
| `feature` | Feature service | Azure ML | `data` | 3.8% | $4.58 | 0.90 |
| `training` | Training pipeline | Azure ML | `feature` | 0.1% | $10.24 | 0.42 |
| `registry` | Version registry | Azure ML | `training` | 3.5% | $2.79 | 0.45 |
| `app` | Scoring service | Container Apps | `feature` | 45.8% | $84.00 | 5.69 |
| `router` | Model selection | API Management | `app` | 3.3% | $3.32 | 0.45 |
| `model` | ML endpoint | XGBoost | `router`, `registry` | 19.1% | $31.68 | 28.66 |
| `evaluate` | Quality evaluation | AI Foundry | `model`, `data` | 5.7% | $6.96 | 1.66 |
| `guard` | Guardrails | Content Safety | `evaluate` | 20.8% | $23.76 | 4.31 |
| `delivery` | Queue assignment | Event Grid | `guard` | 3.8% | $2.32 | 0.75 |
| `monitor` | Monitoring | Azure Monitor | `delivery` | 8.3% | $18.60 | 0.91 |

</details>

- **Synthetic inputs.** `queue` takes `software`, `devices`, `access`. `message_words` ranges from 5 to 260.
- **Sample record.** `{"example":"SIM-1-74363","queue":"devices","message_words":63,"authorized":true}`
- **Evaluation.** High message words · `message_words ≥ 235`. Check message words against resolved tickets before accepting queue assignment.
- **FinOps.** `training` · Amortized training jobs / request × 0.02. 26,400 monthly units × $9.00 per million + $10.00 fixed = $10.24.
- **Monitoring.** `model` · ML endpoint p95 for queue assignment · Alert above 228 ms.
- **Acceptance exercise.** Introduce an unfamiliar high-priority category. Route low-confidence cases to triage and measure missed urgency.
- **Business target.** Macro F1 above 0.90 across active service queues.

### 049 Delivery time estimates

[Studio](http://localhost:3000/#/studio/eta) · [Brief](http://localhost:3000/#/studio/eta/brief) · [Walkthrough](http://localhost:3000/#/studio/eta/build) · [Data](http://localhost:3000/#/lab/eta/data) · [Evals](http://localhost:3000/#/lab/eta/evals) · [Observability](http://localhost:3000/#/lab/eta/observe) · [FinOps](http://localhost:3000/#/lab/eta/cost) · [Back to index](#scenario-index)

Update an order’s arrival window as kitchen preparation, pickup and street conditions change.

**Azure · XGBoost · Intermediate**

85,000 daily users or producers × 9 requests each. The design uses 12 service replicas and 5 quota units. Modeled peak demand reaches 79.69 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $3,345.91 | $5,500.00 | 60.91 ms | 280 ms | `app` · 66.4% |

**Critical path**

`client` → `identity` → `stream` → `ingest` → `data` → `feature` → `app` → `model` → `forecast` → `rules` → `guard` → `delivery` → `monitor`

<details>
<summary>Directed flow and component estimates · 13 components · 13 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Edge producer | 85,000 / day | Start | 6.0% | $0.00 | 4.53 |
| `identity` | Identity | Microsoft Entra ID | `client` | 8.9% | $100.00 | 1.82 |
| `stream` | Event windows | Stream Analytics | `identity` | 4.2% | $105.90 | 0.90 |
| `ingest` | Source connectors | Event Hubs | `stream` | 5.5% | $46.95 | 0.45 |
| `data` | Fulfillment events | Azure ML | `ingest` | 36.9% | $483.60 | 3.18 |
| `feature` | Windowed features | Azure ML | `data` | 5.5% | $63.54 | 0.91 |
| `app` | Scoring service | Container Apps | `feature` | 66.4% | $1,008.00 | 6.29 |
| `model` | ML endpoint | XGBoost | `app` | 66.4% | $550.80 | 33.53 |
| `forecast` | Forecast intervals | Azure ML | `model`, `feature` | 24.9% | $254.55 | 2.95 |
| `rules` | Decision thresholds | Functions | `forecast` | 4.2% | $25.77 | 0.30 |
| `guard` | Guardrails | Content Safety | `rules` | 30.2% | $413.10 | 4.38 |
| `delivery` | Arrival window | Event Grid | `guard` | 5.5% | $34.95 | 0.75 |
| `monitor` | Monitoring | Azure Monitor | `delivery` | 12.1% | $258.75 | 0.91 |

</details>

- **Synthetic inputs.** `stage` takes `kitchen`, `pickup`, `transit`. `distance_m` ranges from 180 to 14,000.
- **Sample record.** `{"example":"SIM-1-71715","stage":"transit","distance_m":10967,"authorized":true}`
- **Evaluation.** High distance m · `distance_m ≥ 12618`. Check distance m against fulfillment events before accepting arrival window.
- **FinOps.** `forecast` · Forecast horizons / request × 3. 68,850,000 monthly units × $3.00 per million + $48.00 fixed = $254.55.
- **Monitoring.** `model` · ML endpoint p95 for arrival window · Alert above 182 ms.
- **Acceptance exercise.** Deliver the pickup event after an in-transit update. Ignore the older state and retain the latest estimate.
- **Business target.** At least 90% of actual arrivals within the displayed time range.

### 050 Wind farm anomaly detection

[Studio](http://localhost:3000/#/studio/turbine) · [Brief](http://localhost:3000/#/studio/turbine/brief) · [Walkthrough](http://localhost:3000/#/studio/turbine/build) · [Data](http://localhost:3000/#/lab/turbine/data) · [Evals](http://localhost:3000/#/lab/turbine/evals) · [Observability](http://localhost:3000/#/lab/turbine/observe) · [FinOps](http://localhost:3000/#/lab/turbine/cost) · [Back to index](#scenario-index)

Identify unusual turbine behavior early enough for a field team to inspect equipment during a safe maintenance window.

**Azure · XGBoost · Advanced**

1,200 daily users or producers × 144 requests each. The design uses 3 service replicas and 2 quota units. Modeled peak demand reaches 18.00 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $825.30 | $2,300.00 | 58.11 ms | 700 ms | `app` · 60.0% |

**Critical path**

`client` → `gateway` → `identity` → `stream` → `queue` → `data` → `feature` → `app` → `model` → `forecast` → `guard` → `monitor`

<details>
<summary>Directed flow and component estimates · 13 components · 14 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 1,200 / day | Start | 5.5% | $0.00 | 4.53 |
| `gateway` | Admission control | API Management | `client` | 12.0% | $50.55 | 2.28 |
| `identity` | Identity | Microsoft Entra ID | `gateway` | 8.0% | $16.20 | 1.82 |
| `stream` | Event windows | Stream Analytics | `identity` | 3.8% | $25.37 | 0.90 |
| `queue` | Durable work queue | Service Bus | `stream` | 3.8% | $5.07 | 0.60 |
| `data` | Turbine sensor windows | Azure ML | `queue` | 33.3% | $116.47 | 3.15 |
| `feature` | Windowed features | Azure ML | `data` | 5.0% | $15.22 | 0.90 |
| `app` | Scoring service | Container Apps | `feature` | 60.0% | $252.00 | 6.04 |
| `model` | ML endpoint | XGBoost | `app` | 37.5% | $124.42 | 29.68 |
| `forecast` | Forecast intervals | Azure ML | `model`, `feature` | 22.5% | $58.66 | 2.94 |
| `guard` | Guardrails | Content Safety | `forecast` | 27.3% | $93.31 | 4.36 |
| `notify` | Operations alert | Event Grid | `forecast` | 5.5% | $6.11 | 0.60 |
| `monitor` | Monitoring | Azure Monitor | `guard`, `notify` | 10.9% | $61.92 | 0.91 |

</details>

- **Synthetic inputs.** `mode` takes `idle`, `generating`, `curtailed`. `wind_kph` ranges from 2 to 75.
- **Sample record.** `{"example":"SIM-1-88365","mode":"curtailed","wind_kph":66,"authorized":true}`
- **Evaluation.** mode exception · `mode = curtailed`. Review curtailed records before releasing inspection alert.
- **FinOps.** `forecast` · Forecast horizons / request × 3. 15,552,000 monthly units × $3.00 per million + $12.00 fixed = $58.66.
- **Monitoring.** `stream` · Event windows p95 for inspection alert · Alert above 105 ms.
- **Acceptance exercise.** Replay a scheduled power reduction alongside normal winds. Suppress the expected deviation and retain unrelated alerts.
- **Business target.** Fewer than two false alerts per turbine per month.

### 051 Radiology worklist support

[Studio](http://localhost:3000/#/studio/imaging) · [Brief](http://localhost:3000/#/studio/imaging/brief) · [Walkthrough](http://localhost:3000/#/studio/imaging/build) · [Data](http://localhost:3000/#/lab/imaging/data) · [Evals](http://localhost:3000/#/lab/imaging/evals) · [Observability](http://localhost:3000/#/lab/imaging/observe) · [FinOps](http://localhost:3000/#/lab/imaging/cost) · [Back to index](#scenario-index)

Evaluate suggested worklist priorities for chest radiographs in shadow mode alongside the existing clinical workflow.

**Azure · GPT-4o mini · Advanced**

550 daily users or producers × 28 requests each. The design uses 1 service replica and 1 quota unit. Modeled peak demand reaches 2.14 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $422.72 | $4,800.00 | 801.82 ms | 4,500 ms | `model` · 27.2% |

**Critical path**

`client` → `gateway` → `identity` → `ingest` → `transform` → `redact` → `data` → `rules` → `app` → `tool` → `model` → `evaluate` → `guard` → `approval` → `delivery` → `audit` → `monitor`

<details>
<summary>Directed flow and component estimates · 18 components · 23 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 550 / day | Start | 1.9% | $0.00 | 30.06 |
| `gateway` | API gateway | API Management | `client` | 4.3% | $36.39 | 15.07 |
| `identity` | Purpose & access | Microsoft Entra ID | `gateway` | 2.9% | $15.55 | 12.04 |
| `ingest` | Media intake | Event Hubs | `identity` | 1.8% | $2.46 | 3.01 |
| `transform` | Frame processing | Data Factory | `ingest` | 2.1% | $3.55 | 7.02 |
| `redact` | Sensitive data filter | AI Language | `transform` | 2.4% | $3.39 | 7.02 |
| `data` | Authorized radiographs | Azure Storage | `redact` | 23.8% | $32.39 | 41.25 |
| `registry` | Version registry | Azure ML | `data` | 1.6% | $2.28 | 3.01 |
| `rules` | Policy checks | Functions | `data`, `identity` | 1.3% | $1.28 | 2.00 |
| `app` | Task planner | Container Apps | `rules` | 21.4% | $84.00 | 35.95 |
| `tool` | Read-only tools | Logic Apps | `app`, `data` | 5.3% | $4.40 | 22.76 |
| `model` | LLM inference | GPT-4o mini | `tool`, `registry` | 27.2% | $205.13 | 564.29 |
| `evaluate` | Quality evaluation | AI Foundry | `model`, `data` | 2.7% | $4.39 | 11.03 |
| `guard` | Guardrails | Content Safety | `evaluate` | 9.7% | $8.32 | 28.30 |
| `approval` | Human approval | Logic Apps | `guard`, `identity` | 0.3% | $2.05 | 8.00 |
| `delivery` | Review priority signal | Event Grid | `approval` | 1.8% | $1.46 | 5.01 |
| `audit` | Audit trail | Blob Storage | `delivery`, `identity` | 1.3% | $1.37 | 3.00 |
| `monitor` | Monitoring | Azure Monitor | `audit` | 3.9% | $14.31 | 6.02 |

</details>

- **Synthetic inputs.** `view` takes `frontal`, `lateral`, `portable`. `queue_age_min` ranges from 1 to 60.
- **Sample record.** `{"example":"SIM-1-77411","view":"frontal","queue_age_min":36,"authorized":true}`
- **Evaluation.** High queue age min · `queue_age_min ≥ 55`. Check queue age min against authorized radiographs before accepting review priority signal.
- **FinOps.** `tool` · External tool calls / request × 2. 924,000 monthly units × $2.60 per million + $2.00 fixed = $4.40.
- **Monitoring.** `evaluate` · Quality evaluation p95 for review priority signal · Alert above 990 ms.
- **Acceptance exercise.** Interrupt the inference service. Confirm every study remains visible in the standard queue with its original timestamp.
- **Business target.** No study omitted from the standard reading queue.

### 052 Multilingual service chat

[Studio](http://localhost:3000/#/studio/translate) · [Brief](http://localhost:3000/#/studio/translate/brief) · [Walkthrough](http://localhost:3000/#/studio/translate/build) · [Data](http://localhost:3000/#/lab/translate/data) · [Evals](http://localhost:3000/#/lab/translate/evals) · [Observability](http://localhost:3000/#/lab/translate/observe) · [FinOps](http://localhost:3000/#/lab/translate/cost) · [Back to index](#scenario-index)

Translate live customer conversations while keeping product names, amounts and case references intact.

**Azure · GPT-4o mini · Intermediate**

12,000 daily users or producers × 15 requests each. The design uses 5 service replicas and 6 quota units. Modeled peak demand reaches 31.25 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $4,666.57 | $14,500.00 | 1,853.13 ms | 2,000 ms | `app` · 62.5% |

**Critical path**

`client` → `gateway` → `identity` → `stream` → `ingest` → `queue` → `data` → `embed` → `vector` → `search` → `enrich` → `app` → `model` → `guard` → `delivery` → `archive` → `monitor`

<details>
<summary>Directed flow and component estimates · 18 components · 20 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Conversation | 12,000 / day | Start | 5.7% | $0.00 | 30.18 |
| `gateway` | Admission control | API Management | `client` | 12.5% | $51.20 | 15.21 |
| `identity` | Identity | Microsoft Entra ID | `gateway` | 8.3% | $27.00 | 12.11 |
| `cache` | Session cache | Azure Redis | `identity` | 9.6% | $80.80 | 4.04 |
| `stream` | Ordered event log | Stream Analytics | `identity` | 3.9% | $35.80 | 6.02 |
| `ingest` | Source connectors | Event Hubs | `stream` | 5.2% | $15.40 | 3.02 |
| `queue` | Durable work queue | Service Bus | `ingest` | 3.9% | $7.16 | 4.02 |
| `data` | Chat and term glossary | Azure Storage | `queue` | 33.0% | $166.04 | 20.98 |
| `embed` | Embedding encoder | Azure OpenAI | `data` | 6.6% | $40.52 | 15.11 |
| `vector` | Vector store | AI Search | `embed` | 4.9% | $32.83 | 9.05 |
| `search` | Source search | AI Search | `vector` | 5.9% | $25.26 | 8.05 |
| `enrich` | Session history | Functions | `search`, `identity` | 5.9% | $17.18 | 8.05 |
| `app` | Query orchestration | Container Apps | `enrich`, `cache` | 62.5% | $420.00 | 40.83 |
| `model` | LLM inference | GPT-4o mini | `app` | 61.8% | $3,539.70 | 1,636.26 |
| `guard` | Guardrails | Content Safety | `model` | 28.4% | $97.20 | 29.11 |
| `delivery` | Translated message | Event Grid | `guard` | 5.2% | $10.40 | 5.03 |
| `archive` | Revision archive | Blob Archive | `delivery`, `data` | 4.9% | $13.08 | 4.02 |
| `monitor` | Monitoring | Azure Monitor | `archive` | 11.4% | $87.00 | 6.08 |

</details>

- **Synthetic inputs.** `locale_pair` takes `en-fr`, `de-en`, `es-en`. `protected_terms` ranges from 0 to 6.
- **Sample record.** `{"example":"SIM-1-24504","locale_pair":"de-en","protected_terms":5,"authorized":true}`
- **Evaluation.** High protected terms · `protected_terms ≥ 6`. Check protected terms against chat and term glossary before accepting translated message.
- **FinOps.** `vector` · Vector queries / request × 1. 5,130,000 monthly units × $2.50 per million + $20.00 fixed = $32.83.
- **Monitoring.** `queue` · Durable work queue p95 for translated message · Alert above 240 ms.
- **Acceptance exercise.** Translate mixed-language amounts and model numbers. Check exact numeric equivalence before displaying the translation.
- **Business target.** At least 99.9% preservation of protected numbers and product codes.

### 053 Road condition reporting

[Studio](http://localhost:3000/#/studio/roads) · [Brief](http://localhost:3000/#/studio/roads/brief) · [Walkthrough](http://localhost:3000/#/studio/roads/build) · [Data](http://localhost:3000/#/lab/roads/data) · [Evals](http://localhost:3000/#/lab/roads/evals) · [Observability](http://localhost:3000/#/lab/roads/observe) · [FinOps](http://localhost:3000/#/lab/roads/cost) · [Back to index](#scenario-index)

Help asset inspectors prioritize road repairs using repeated observations from consented fleet camera footage.

**Azure · GPT-4o mini · Advanced**

1,500 daily users or producers × 24 requests each. The design uses 1 service replica and 1 quota unit. Modeled peak demand reaches 5.00 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $706.41 | $5,600.00 | 828.49 ms | 4,000 ms | `model` · 63.5% |

**Critical path**

`client` → `gateway` → `identity` → `ingest` → `transform` → `data` → `app` → `model` → `guard` → `notify` → `monitor`

<details>
<summary>Directed flow and component estimates · 11 components · 11 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 1,500 / day | Start | 4.5% | $0.00 | 30.14 |
| `gateway` | API gateway | API Management | `client` | 10.0% | $38.24 | 15.17 |
| `identity` | Identity | Microsoft Entra ID | `gateway` | 6.7% | $16.50 | 12.09 |
| `ingest` | Media intake | Event Hubs | `identity` | 4.2% | $3.08 | 3.01 |
| `transform` | Frame processing | Data Factory | `ingest` | 5.0% | $4.30 | 7.04 |
| `data` | Redacted fleet images | Azure Storage | `transform` | 55.6% | $42.28 | 45.00 |
| `app` | Workflow | Container Apps | `data` | 50.0% | $84.00 | 38.50 |
| `model` | LLM inference | GPT-4o mini | `app` | 63.5% | $479.52 | 638.64 |
| `guard` | Guardrails | Content Safety | `model` | 22.7% | $19.44 | 28.82 |
| `notify` | Notification | Event Grid | `guard` | 4.5% | $1.65 | 4.02 |
| `monitor` | Monitoring | Azure Monitor | `guard`, `notify` | 9.1% | $17.40 | 6.06 |

</details>

- **Synthetic inputs.** `surface` takes `asphalt`, `gravel`, `concrete`. `sightings` ranges from 1 to 13.
- **Sample record.** `{"example":"SIM-1-93671","surface":"gravel","sightings":1,"authorized":true}`
- **Evaluation.** High sightings · `sightings ≥ 12`. Check sightings against redacted fleet images before accepting repair candidates.
- **FinOps.** `transform` · Transform passes / request × 1. 1,080,000 monthly units × $1.20 per million + $3.00 fixed = $4.30.
- **Monitoring.** `transform` · Frame processing p95 for repair candidates · Alert above 600 ms.
- **Acceptance exercise.** Submit five views of one hazard from different vehicles. Merge them into a single case with supporting observations.
- **Business target.** At least 90% of submitted hazards verified by inspectors.

### 054 Adaptive campaign ranking

[Studio](http://localhost:3000/#/studio/clicks) · [Brief](http://localhost:3000/#/studio/clicks/brief) · [Walkthrough](http://localhost:3000/#/studio/clicks/build) · [Data](http://localhost:3000/#/lab/clicks/data) · [Evals](http://localhost:3000/#/lab/clicks/evals) · [Observability](http://localhost:3000/#/lab/clicks/observe) · [FinOps](http://localhost:3000/#/lab/clicks/cost) · [Back to index](#scenario-index)

Refresh click estimates throughout the day while accounting for delayed feedback and uneven campaign exposure.

**Azure · XGBoost · Advanced**

180,000 daily users or producers × 10 requests each. The design uses 27 service replicas and 12 quota units. Modeled peak demand reaches 187.50 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $7,591.92 | $9,600.00 | 59.34 ms | 100 ms | `app` · 69.4% |

**Critical path**

`client` → `identity` → `stream` → `ingest` → `data` → `rerank` → `feature` → `app` → `model` → `guard` → `delivery` → `monitor`

<details>
<summary>Directed flow and component estimates · 14 components · 15 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Edge producer | 180,000 / day | Start | 6.3% | $0.00 | 4.53 |
| `identity` | Identity | Microsoft Entra ID | `client` | 9.3% | $195.00 | 1.82 |
| `stream` | Ordered event log | Stream Analytics | `identity` | 4.3% | $243.00 | 0.90 |
| `ingest` | Source connectors | Event Hubs | `stream` | 5.8% | $108.00 | 0.45 |
| `data` | Ad event stream | Azure ML | `ingest` | 38.6% | $1,107.00 | 3.19 |
| `rerank` | Candidate ranking | AI Search | `data` | 6.9% | $243.00 | 1.81 |
| `feature` | Feature service | Azure ML | `rerank` | 5.8% | $145.80 | 0.91 |
| `training` | Training pipeline | Azure ML | `feature` | 0.2% | $279.72 | 0.42 |
| `app` | Scoring service | Container Apps | `feature` | 69.4% | $2,268.00 | 6.44 |
| `model` | ML endpoint | XGBoost | `app`, `training` | 65.1% | $1,296.00 | 33.22 |
| `guard` | Guardrails | Content Safety | `model` | 31.6% | $972.00 | 4.39 |
| `delivery` | Click estimate | Event Grid | `guard` | 5.8% | $81.00 | 0.75 |
| `notify` | Operations alert | Event Grid | `model` | 6.3% | $59.40 | 0.60 |
| `monitor` | Monitoring | Azure Monitor | `delivery`, `notify` | 12.6% | $594.00 | 0.91 |

</details>

- **Synthetic inputs.** `slot` takes `feed`, `sidebar`, `search`. `impressions` ranges from 100 to 20,000.
- **Sample record.** `{"example":"SIM-1-53141","slot":"sidebar","impressions":11629,"authorized":true}`
- **Evaluation.** High impressions · `impressions ≥ 18010`. Check impressions against ad event stream before accepting click estimate.
- **FinOps.** `training` · Amortized training jobs / request × 0.02. 1,080,000 monthly units × $9.00 per million + $270.00 fixed = $279.72.
- **Monitoring.** `model` · ML endpoint p95 for click estimate · Alert above 65 ms.
- **Acceptance exercise.** Delay click feedback for a new campaign. Exclude immature labels from updates and compare calibration after arrival.
- **Business target.** Calibration error below two percentage points on held-out traffic.

### 055 Streaming chat starter

[Studio](http://localhost:3000/#/studio/starter) · [Brief](http://localhost:3000/#/studio/starter/brief) · [Walkthrough](http://localhost:3000/#/studio/starter/build) · [Data](http://localhost:3000/#/lab/starter/data) · [Evals](http://localhost:3000/#/lab/starter/evals) · [Observability](http://localhost:3000/#/lab/starter/observe) · [FinOps](http://localhost:3000/#/lab/starter/cost) · [Back to index](#scenario-index)

Build an internal chat experience that displays partial replies, supports cancellation and recovers from a dropped connection.

**Azure · GPT-4o mini · Foundation**

1,500 daily users or producers × 8 requests each. The design uses 1 service replica and 1 quota unit. Modeled peak demand reaches 2.08 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $447.79 | $1,900.00 | 1,627.47 ms | 2,900 ms | `model` · 24.7% |

**Critical path**

`client` → `gateway` → `identity` → `stream` → `data` → `enrich` → `app` → `model` → `guard` → `delivery` → `archive` → `monitor`

<details>
<summary>Directed flow and component estimates · 13 components · 15 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Conversation | 1,500 / day | Start | 1.9% | $0.00 | 30.06 |
| `gateway` | API gateway | API Management | `client` | 4.2% | $36.08 | 15.07 |
| `identity` | Identity | Microsoft Entra ID | `gateway` | 2.8% | $16.50 | 12.03 |
| `cache` | Session cache | Azure Redis | `identity` | 3.2% | $14.72 | 4.01 |
| `stream` | Ordered event log | Stream Analytics | `identity` | 2.6% | $6.44 | 8.51 |
| `data` | Conversation history | Azure Storage | `stream` | 11.0% | $27.74 | 20.25 |
| `enrich` | Session history | Functions | `data`, `identity` | 2.0% | $2.48 | 8.02 |
| `app` | Workflow | Container Apps | `enrich`, `cache` | 20.8% | $84.00 | 35.92 |
| `model` | LLM inference | GPT-4o mini | `app` | 24.7% | $235.98 | 1,454.28 |
| `guard` | Guardrails | Content Safety | `model` | 9.5% | $6.48 | 28.29 |
| `delivery` | Streaming reply | Event Grid | `guard` | 1.7% | $1.36 | 5.01 |
| `archive` | Revision archive | Blob Archive | `delivery`, `data` | 1.6% | $2.21 | 4.01 |
| `monitor` | Monitoring | Azure Monitor | `archive` | 3.8% | $13.80 | 6.02 |

</details>

- **Synthetic inputs.** `turn` takes `initial`, `follow-up`, `retry`. `history_tokens` ranges from 10 to 3,000.
- **Sample record.** `{"example":"SIM-1-70262","turn":"follow-up","history_tokens":1221,"authorized":true}`
- **Evaluation.** turn exception · `turn = retry`. Review retry records before releasing streaming reply.
- **FinOps.** `stream` · Stream events / request × 2. 720,000 monthly units × $2.00 per million + $5.00 fixed = $6.44.
- **Monitoring.** `stream` · Ordered event log p95 for streaming reply · Alert above 435 ms.
- **Acceptance exercise.** Disconnect after a partial reply and reconnect with the same turn ID. Show one coherent reply and one billable turn.
- **Business target.** Fewer than 1% of interrupted turns produce duplicate messages.

### 056 PDF evidence search

[Studio](http://localhost:3000/#/studio/pdf) · [Brief](http://localhost:3000/#/studio/pdf/brief) · [Walkthrough](http://localhost:3000/#/studio/pdf/build) · [Data](http://localhost:3000/#/lab/pdf/data) · [Evals](http://localhost:3000/#/lab/pdf/evals) · [Observability](http://localhost:3000/#/lab/pdf/observe) · [FinOps](http://localhost:3000/#/lab/pdf/cost) · [Back to index](#scenario-index)

Let analysts ask questions about uploaded PDFs and inspect the exact passage behind each answer.

**Azure · GPT-4o mini · Foundation**

2,200 daily users or producers × 7 requests each. The design uses 1 service replica and 1 quota unit. Modeled peak demand reaches 3.21 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $365.64 | $2,000.00 | 915.82 ms | 2,900 ms | `app` · 32.1% |

**Critical path**

`client` → `gateway` → `identity` → `ingest` → `ocr` → `transform` → `data` → `embed` → `vector` → `search` → `rerank` → `app` → `model` → `guard` → `audit` → `monitor`

<details>
<summary>Directed flow and component estimates · 18 components · 20 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Conversation | 2,200 / day | Start | 2.9% | $0.00 | 30.09 |
| `gateway` | API gateway | API Management | `client` | 6.4% | $36.39 | 15.10 |
| `identity` | Identity | Microsoft Entra ID | `gateway` | 4.3% | $17.20 | 12.05 |
| `cache` | Scoped cache | Azure Redis | `identity` | 4.9% | $14.92 | 4.02 |
| `ingest` | Media intake | Event Hubs | `identity` | 2.7% | $2.46 | 3.01 |
| `ocr` | Layout & OCR | Document Intel | `ingest` | 5.7% | $10.65 | 34.15 |
| `transform` | Normalize fields | Data Factory | `ocr` | 2.6% | $3.44 | 7.02 |
| `data` | PDF section index | Azure AI Search | `transform` | 28.5% | $30.91 | 41.60 |
| `embed` | Embedding encoder | Azure OpenAI | `data` | 2.9% | $5.48 | 15.04 |
| `vector` | Vector store | AI Search | `embed` | 2.1% | $4.92 | 9.02 |
| `index` | Field index | AI Search | `data` | 2.6% | $3.67 | 6.02 |
| `search` | Hybrid search | AI Search | `vector`, `index` | 2.6% | $3.74 | 8.02 |
| `rerank` | Candidate ranking | AI Search | `search` | 2.6% | $4.11 | 12.03 |
| `app` | Query orchestration | Container Apps | `rerank`, `cache` | 32.1% | $84.00 | 36.65 |
| `model` | LLM inference | GPT-4o mini | `app` | 18.5% | $119.75 | 654.51 |
| `guard` | Guardrails | Content Safety | `model` | 14.6% | $8.32 | 28.48 |
| `audit` | Audit trail | Blob Storage | `guard`, `identity` | 2.0% | $1.37 | 3.01 |
| `monitor` | Monitoring | Azure Monitor | `audit` | 5.8% | $14.31 | 6.04 |

</details>

- **Synthetic inputs.** `section` takes `body`, `appendix`, `table`. `page` ranges from 1 to 125.
- **Sample record.** `{"example":"SIM-1-75146","section":"appendix","page":29,"authorized":true}`
- **Evaluation.** High page · `page ≥ 113`. Check page against pdf section index before accepting page citations.
- **FinOps.** `ocr` · Scanned pages / request × 2. 739,200 monthly units × $9.00 per million + $4.00 fixed = $10.65.
- **Monitoring.** `ocr` · Layout & OCR p95 for page citations · Alert above 725 ms.
- **Acceptance exercise.** Upload a report with an image-only appendix. Extract the missing text or explicitly show that the page is unavailable.
- **Business target.** At least 95% of sampled page references support the associated answer.

### 057 Skills profile editor

[Studio](http://localhost:3000/#/studio/resume) · [Brief](http://localhost:3000/#/studio/resume/brief) · [Walkthrough](http://localhost:3000/#/studio/resume/build) · [Data](http://localhost:3000/#/lab/resume/data) · [Evals](http://localhost:3000/#/lab/resume/evals) · [Observability](http://localhost:3000/#/lab/resume/observe) · [FinOps](http://localhost:3000/#/lab/resume/cost) · [Back to index](#scenario-index)

Help employees adapt their own profiles to internal roles and export a reviewed PDF grounded in documented experience.

**Azure · GPT-4o mini · Foundation**

1,300 daily users or producers × 3 requests each. The design uses 1 service replica and 1 quota unit. Modeled peak demand reaches 0.68 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $289.31 | $1,400.00 | 1,637.80 ms | 4,000 ms | `model` · 8.0% |

**Critical path**

`client` → `gateway` → `identity` → `ingest` → `ocr` → `transform` → `redact` → `data` → `index` → `rules` → `app` → `model` → `guard` → `delivery` → `archive` → `audit` → `monitor`

<details>
<summary>Directed flow and component estimates · 18 components · 21 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 1,300 / day | Start | 0.6% | $0.00 | 30.02 |
| `gateway` | API gateway | API Management | `client` | 1.4% | $35.35 | 15.02 |
| `identity` | Purpose & access | Microsoft Entra ID | `gateway` | 0.9% | $16.30 | 12.01 |
| `cache` | Scoped cache | Azure Redis | `identity` | 1.0% | $14.23 | 4.00 |
| `ingest` | Media intake | Event Hubs | `identity` | 0.6% | $2.12 | 3.00 |
| `ocr` | Layout & OCR | Document Intel | `ingest` | 1.4% | $6.00 | 33.99 |
| `transform` | Normalize fields | Data Factory | `ocr` | 0.6% | $3.13 | 7.00 |
| `redact` | Sensitive data filter | AI Language | `transform` | 0.8% | $2.35 | 7.01 |
| `data` | Profile and role brief | Azure Storage | `redact` | 3.6% | $25.89 | 20.07 |
| `index` | Field index | AI Search | `data` | 0.6% | $3.20 | 6.00 |
| `rules` | Policy checks | Functions | `index`, `identity` | 0.4% | $1.07 | 2.00 |
| `app` | Workflow | Container Apps | `rules`, `cache` | 6.8% | $84.00 | 35.25 |
| `model` | LLM inference | GPT-4o mini | `app` | 8.0% | $76.69 | 1,420.31 |
| `guard` | Guardrails | Content Safety | `model` | 3.1% | $2.11 | 28.09 |
| `delivery` | Profile PDF | Event Grid | `guard` | 0.6% | $1.12 | 5.00 |
| `archive` | Revision archive | Blob Archive | `delivery`, `data` | 0.5% | $2.07 | 4.00 |
| `audit` | Audit trail | Blob Storage | `archive`, `identity` | 0.4% | $1.09 | 3.00 |
| `monitor` | Monitoring | Azure Monitor | `audit` | 1.2% | $12.59 | 6.01 |

</details>

- **Synthetic inputs.** `section` takes `skills`, `experience`, `education`. `verified_items` ranges from 1 to 18.
- **Sample record.** `{"example":"SIM-1-00746","section":"experience","verified_items":3,"authorized":true}`
- **Evaluation.** Low verified items · `verified_items ≤ 2`. Check verified items against profile and role brief before accepting profile pdf.
- **FinOps.** `ocr` · Scanned pages / request × 2. 222,300 monthly units × $9.00 per million + $4.00 fixed = $6.00.
- **Monitoring.** `ocr` · Layout & OCR p95 for profile pdf · Alert above 1,000 ms.
- **Acceptance exercise.** Add an unfamiliar certification to the role description. Show a gap and omit it from claimed qualifications.
- **Business target.** Every listed credential confirmed by the employee’s source material.

### 058 Team channel knowledge bot

[Studio](http://localhost:3000/#/studio/team-chat) · [Brief](http://localhost:3000/#/studio/team-chat/brief) · [Walkthrough](http://localhost:3000/#/studio/team-chat/build) · [Data](http://localhost:3000/#/lab/team-chat/data) · [Evals](http://localhost:3000/#/lab/team-chat/evals) · [Observability](http://localhost:3000/#/lab/team-chat/observe) · [FinOps](http://localhost:3000/#/lab/team-chat/cost) · [Back to index](#scenario-index)

Answer Slack mentions from team documentation while keeping channel visibility and webhook retries under control.

**Azure · GPT-4o mini · Intermediate**

7,000 daily users or producers × 5 requests each. The design uses 2 service replicas and 1 quota unit. Modeled peak demand reaches 7.29 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $699.35 | $3,800.00 | 908.31 ms | 3,000 ms | `model` · 42.0% |

**Critical path**

`client` → `gateway` → `identity` → `ingest` → `data` → `embed` → `vector` → `search` → `rerank` → `app` → `model` → `guard` → `notify` → `monitor`

<details>
<summary>Directed flow and component estimates · 17 components · 20 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Conversation | 7,000 / day | Start | 3.3% | $0.00 | 30.10 |
| `gateway` | API gateway | API Management | `client` | 7.3% | $38.15 | 15.12 |
| `identity` | Identity | Microsoft Entra ID | `gateway` | 4.9% | $22.00 | 12.06 |
| `cache` | Scoped cache | Azure Redis | `identity` | 5.6% | $30.10 | 4.02 |
| `ingest` | Source connectors | Event Hubs | `identity` | 3.0% | $5.05 | 3.01 |
| `data` | Channel documentation | Azure AI Search | `ingest` | 32.4% | $63.44 | 41.92 |
| `embed` | Embedding encoder | Azure OpenAI | `data` | 3.2% | $11.36 | 15.05 |
| `vector` | Vector store | AI Search | `embed` | 2.4% | $10.10 | 9.02 |
| `index` | Field index | AI Search | `data` | 2.9% | $7.51 | 6.02 |
| `search` | Hybrid search | AI Search | `vector`, `index` | 2.9% | $7.68 | 8.02 |
| `rerank` | Candidate ranking | AI Search | `search` | 2.9% | $8.52 | 12.04 |
| `app` | Query orchestration | Container Apps | `rerank`, `cache` | 36.5% | $168.00 | 37.01 |
| `model` | LLM inference | GPT-4o mini | `app` | 42.0% | $272.16 | 686.34 |
| `guard` | Guardrails | Content Safety | `model` | 16.6% | $18.90 | 28.56 |
| `notify` | Notification | Event Grid | `guard` | 3.3% | $2.63 | 4.01 |
| `archive` | Revision archive | Blob Archive | `guard`, `data` | 2.4% | $4.50 | 4.01 |
| `monitor` | Monitoring | Azure Monitor | `archive`, `notify` | 6.6% | $29.25 | 6.04 |

</details>

- **Synthetic inputs.** `audience` takes `team`, `private`, `public`. `thread_replies` ranges from 0 to 35.
- **Sample record.** `{"example":"SIM-1-12320","audience":"public","thread_replies":31,"authorized":true}`
- **Evaluation.** audience exception · `audience = private`. Review private records before releasing threaded answer.
- **FinOps.** `vector` · Vector queries / request × 1. 840,000 monthly units × $2.50 per million + $8.00 fixed = $10.10.
- **Monitoring.** `vector` · Vector store p95 for threaded answer · Alert above 480 ms.
- **Acceptance exercise.** Ask a public channel question that matches a private guide. Omit the guide and all private details from the reply.
- **Business target.** Exactly one response per accepted mention in replay tests.

### 059 Meeting follow-up workflow

[Studio](http://localhost:3000/#/studio/minutes) · [Brief](http://localhost:3000/#/studio/minutes/brief) · [Walkthrough](http://localhost:3000/#/studio/minutes/build) · [Data](http://localhost:3000/#/lab/minutes/data) · [Evals](http://localhost:3000/#/lab/minutes/evals) · [Observability](http://localhost:3000/#/lab/minutes/observe) · [FinOps](http://localhost:3000/#/lab/minutes/cost) · [Back to index](#scenario-index)

Process long meeting recordings asynchronously and prepare action items for the organizer to approve before email delivery.

**Azure · GPT-4o mini · Intermediate**

3,000 daily users or producers × 2 requests each. The design uses 1 service replica and 1 quota unit. Modeled peak demand reaches 1.25 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $350.17 | $2,400.00 | 1,647.08 ms | 10,000 ms | `model` · 23.0% |

**Critical path**

`client` → `gateway` → `identity` → `batch` → `queue` → `transcribe` → `transform` → `data` → `rules` → `app` → `tool` → `model` → `guard` → `approval` → `ledger` → `audit` → `monitor`

<details>
<summary>Directed flow and component estimates · 18 components · 24 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 3,000 / day | Start | 1.1% | $0.00 | 30.03 |
| `gateway` | API gateway | API Management | `client` | 2.5% | $35.54 | 15.04 |
| `identity` | Identity | Microsoft Entra ID | `gateway` | 1.7% | $18.00 | 12.02 |
| `batch` | Job scheduler | Azure Batch | `identity` | 1.0% | $3.25 | 7.01 |
| `queue` | Durable work queue | Service Bus | `identity`, `batch` | 0.8% | $1.07 | 4.00 |
| `transcribe` | Speech recognition | AI Speech | `queue` | 4.2% | $10.32 | 43.49 |
| `transform` | Time alignment | Data Factory | `transcribe` | 1.3% | $3.22 | 7.01 |
| `data` | Meeting transcripts | Azure Storage | `transform` | 20.8% | $29.32 | 61.58 |
| `rules` | Policy checks | Functions | `data`, `identity` | 0.8% | $1.11 | 2.00 |
| `app` | Task planner | Container Apps | `rules` | 12.5% | $84.00 | 35.50 |
| `tool` | Bounded tool calls | Logic Apps | `app`, `data` | 1.6% | $2.47 | 16.03 |
| `model` | LLM inference | GPT-4o mini | `tool` | 23.0% | $138.24 | 1,362.17 |
| `guard` | Guardrails | Content Safety | `model` | 5.7% | $3.24 | 28.17 |
| `approval` | Human approval | Logic Apps | `guard`, `identity` | 0.2% | $2.02 | 8.00 |
| `notify` | Notification | Event Grid | `approval` | 1.1% | $1.11 | 4.00 |
| `ledger` | Usage accounting | Azure SQL | `approval` | 1.4% | $3.22 | 6.01 |
| `audit` | Audit trail | Blob Storage | `approval`, `identity`, `ledger` | 0.8% | $1.14 | 3.00 |
| `monitor` | Monitoring | Azure Monitor | `audit`, `notify` | 2.3% | $12.90 | 6.01 |

</details>

- **Synthetic inputs.** `meeting` takes `planning`, `review`, `workshop`. `duration_min` ranges from 10 to 120.
- **Sample record.** `{"example":"SIM-1-50286","meeting":"review","duration_min":101,"authorized":true}`
- **Evaluation.** High duration min · `duration_min ≥ 109`. Check duration min against meeting transcripts before accepting follow-up draft.
- **FinOps.** `transcribe` · Speech segments / request × 3. 540,000 monthly units × $8.00 per million + $6.00 fixed = $10.32.
- **Monitoring.** `transcribe` · Speech recognition p95 for follow-up draft · Alert above 2,800 ms.
- **Acceptance exercise.** Add an external attendee after the recording ends. Require the organizer to confirm the updated recipient list.
- **Business target.** At least 95% of approved action items link to the correct speaker and timestamp.

### 060 Interactive itinerary builder

[Studio](http://localhost:3000/#/studio/travel) · [Brief](http://localhost:3000/#/studio/travel/brief) · [Walkthrough](http://localhost:3000/#/studio/travel/build) · [Data](http://localhost:3000/#/lab/travel/data) · [Evals](http://localhost:3000/#/lab/travel/evals) · [Observability](http://localhost:3000/#/lab/travel/observe) · [FinOps](http://localhost:3000/#/lab/travel/cost) · [Back to index](#scenario-index)

Build a business travel itinerary from verified schedules and render editable flight, hotel and transfer cards.

**Azure · GPT-4o mini · Intermediate**

4,000 daily users or producers × 5 requests each. The design uses 1 service replica and 1 quota unit. Modeled peak demand reaches 3.47 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $612.54 | $3,100.00 | 1,679.52 ms | 4,200 ms | `model` · 41.2% |

**Critical path**

`client` → `gateway` → `identity` → `data` → `enrich` → `reconcile` → `app` → `model` → `rules` → `guard` → `delivery` → `monitor`

<details>
<summary>Directed flow and component estimates · 13 components · 15 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Conversation | 4,000 / day | Start | 3.2% | $0.00 | 30.10 |
| `gateway` | API gateway | API Management | `client` | 6.9% | $36.80 | 15.11 |
| `identity` | Identity | Microsoft Entra ID | `gateway` | 4.6% | $19.00 | 12.06 |
| `cache` | Scoped cache | Azure Redis | `identity` | 5.3% | $15.20 | 4.02 |
| `data` | Travel inventory | Azure Storage | `identity` | 18.3% | $29.56 | 20.45 |
| `enrich` | Live context | Functions | `data`, `identity` | 3.3% | $2.80 | 8.03 |
| `reconcile` | Source reconciliation | Data Factory | `enrich`, `data` | 6.6% | $3.14 | 8.55 |
| `app` | Workflow | Container Apps | `reconcile`, `cache` | 34.7% | $84.00 | 36.86 |
| `model` | LLM inference | GPT-4o mini | `app` | 41.2% | $393.30 | 1,506.79 |
| `rules` | Output rules | Functions | `model` | 2.1% | $1.34 | 2.00 |
| `guard` | Guardrails | Content Safety | `rules` | 15.8% | $10.80 | 28.52 |
| `delivery` | Itinerary cards | Event Grid | `guard` | 2.9% | $1.60 | 5.01 |
| `monitor` | Monitoring | Azure Monitor | `delivery` | 6.3% | $15.00 | 6.04 |

</details>

- **Synthetic inputs.** `leg` takes `flight`, `rail`, `transfer`. `layover_min` ranges from 25 to 270.
- **Sample record.** `{"example":"SIM-1-87826","leg":"flight","layover_min":247,"authorized":true}`
- **Evaluation.** Low layover min · `layover_min ≤ 49`. Check layover min against travel inventory before accepting itinerary cards.
- **FinOps.** `reconcile` · Matched records / request × 2. 1,140,000 monthly units × $1.00 per million + $2.00 fixed = $3.14.
- **Monitoring.** `reconcile` · Source reconciliation p95 for itinerary cards · Alert above 756 ms.
- **Acceptance exercise.** Cross the date line with a short airport transfer. Reject impossible connections and show local arrival dates.
- **Business target.** Every rendered card passes schema and schedule validation.

### 061 Metered writing workspace

[Studio](http://localhost:3000/#/studio/writing) · [Brief](http://localhost:3000/#/studio/writing/brief) · [Walkthrough](http://localhost:3000/#/studio/writing/build) · [Data](http://localhost:3000/#/lab/writing/data) · [Evals](http://localhost:3000/#/lab/writing/evals) · [Observability](http://localhost:3000/#/lab/writing/observe) · [FinOps](http://localhost:3000/#/lab/writing/cost) · [Back to index](#scenario-index)

Give writing teams plan-based generation limits and clear usage totals across concurrent sessions.

**Azure · GPT-4o mini · Intermediate**

11,000 daily users or producers × 7 requests each. The design uses 2 service replicas and 1 quota unit. Modeled peak demand reaches 10.69 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $833.90 | $7,400.00 | 624.04 ms | 2,600 ms | `data` · 59.4% |

**Critical path**

`client` → `gateway` → `identity` → `data` → `enrich` → `rules` → `app` → `router` → `model` → `guard` → `delivery` → `archive` → `monitor`

<details>
<summary>Directed flow and component estimates · 14 components · 18 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 11,000 / day | Start | 4.9% | $0.00 | 30.15 |
| `gateway` | API gateway | API Management | `client` | 10.7% | $41.93 | 15.18 |
| `identity` | Identity | Microsoft Entra ID | `gateway` | 7.1% | $26.00 | 12.09 |
| `data` | Plans and usage ledger | Azure Storage | `identity` | 59.4% | $86.96 | 45.86 |
| `enrich` | Session history | Functions | `data`, `identity` | 5.3% | $7.23 | 8.05 |
| `rules` | Policy checks | Functions | `enrich`, `identity` | 3.3% | $3.39 | 2.01 |
| `app` | Control service | Container Apps | `rules`, `identity` | 53.5% | $168.00 | 39.02 |
| `router` | Model selection | API Management | `app` | 3.8% | $6.31 | 3.01 |
| `model` | LLM inference | GPT-4o mini | `router` | 45.5% | $398.48 | 424.66 |
| `guard` | Guardrails | Content Safety | `model` | 24.3% | $41.58 | 28.90 |
| `delivery` | Metered draft | Event Grid | `guard` | 4.5% | $4.31 | 5.02 |
| `archive` | Revision archive | Blob Archive | `delivery`, `data` | 4.5% | $5.39 | 4.02 |
| `ledger` | Cost reconciliation | Azure SQL | `guard` | 5.9% | $8.77 | 6.04 |
| `monitor` | Monitoring | Azure Monitor | `archive`, `ledger` | 9.7% | $35.55 | 6.06 |

</details>

- **Synthetic inputs.** `plan` takes `trial`, `team`, `enterprise`. `credits_left` ranges from 0 to 4,000.
- **Sample record.** `{"example":"SIM-1-70034","plan":"team","credits_left":1453,"authorized":true}`
- **Evaluation.** Low credits left · `credits_left ≤ 400`. Check credits left against plans and usage ledger before accepting metered draft.
- **FinOps.** `ledger` · Usage postings / request × 1. 2,310,000 monthly units × $1.20 per million + $6.00 fixed = $8.77.
- **Monitoring.** `ledger` · Cost reconciliation p95 for metered draft · Alert above 260 ms.
- **Acceptance exercise.** Submit two drafts with credit for one. Reserve capacity once and show the remaining allowance on both devices.
- **Business target.** Reconciled invoice totals match recorded billable usage for every tenant.

### 062 Prompt release pipeline

[Studio](http://localhost:3000/#/studio/prompts) · [Brief](http://localhost:3000/#/studio/prompts/brief) · [Walkthrough](http://localhost:3000/#/studio/prompts/build) · [Data](http://localhost:3000/#/lab/prompts/data) · [Evals](http://localhost:3000/#/lab/prompts/evals) · [Observability](http://localhost:3000/#/lab/prompts/observe) · [FinOps](http://localhost:3000/#/lab/prompts/cost) · [Back to index](#scenario-index)

Roll out a revised prompt across business applications while preserving expected output fields and previous behavior.

**Azure · GPT-4o mini · Intermediate**

9,000 daily users or producers × 6 requests each. The design uses 2 service replicas and 1 quota unit. Modeled peak demand reaches 7.50 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $700.90 | $5,100.00 | 621.00 ms | 2,100 ms | `data` · 41.7% |

**Critical path**

`client` → `gateway` → `identity` → `ingest` → `data` → `index` → `rules` → `app` → `router` → `model` → `evaluate` → `guard` → `delivery` → `archive` → `monitor`

<details>
<summary>Directed flow and component estimates · 16 components · 20 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 9,000 / day | Start | 3.4% | $0.00 | 30.11 |
| `gateway` | API gateway | API Management | `client` | 7.5% | $39.86 | 15.12 |
| `identity` | Identity | Microsoft Entra ID | `gateway` | 5.0% | $24.00 | 12.06 |
| `ingest` | Source connectors | Event Hubs | `identity` | 3.1% | $5.62 | 3.01 |
| `data` | Prompt versions | Azure Storage | `ingest` | 41.7% | $75.92 | 42.86 |
| `index` | Field index | AI Search | `data` | 3.8% | $8.92 | 6.02 |
| `registry` | Version registry | Azure ML | `index` | 2.9% | $4.97 | 3.01 |
| `rules` | Policy checks | Functions | `index`, `identity` | 2.3% | $2.97 | 2.00 |
| `app` | Control service | Container Apps | `rules`, `identity` | 37.5% | $168.00 | 37.10 |
| `router` | Model selection | API Management | `app` | 2.7% | $5.62 | 3.01 |
| `model` | LLM inference | GPT-4o mini | `router`, `registry` | 31.9% | $279.45 | 410.34 |
| `evaluate` | Quality evaluation | AI Foundry | `model`, `data` | 9.4% | $15.72 | 15.72 |
| `guard` | Guardrails | Content Safety | `evaluate` | 17.0% | $29.16 | 28.58 |
| `delivery` | Canary response | Event Grid | `guard` | 3.1% | $3.62 | 5.02 |
| `archive` | Revision archive | Blob Archive | `delivery`, `data` | 3.1% | $4.97 | 4.01 |
| `monitor` | Monitoring | Azure Monitor | `archive` | 6.8% | $32.10 | 6.04 |

</details>

- **Synthetic inputs.** `version` takes `stable`, `candidate`, `rollback`. `schema_errors` ranges from 0 to 13.
- **Sample record.** `{"example":"SIM-1-25902","version":"stable","schema_errors":4,"authorized":true}`
- **Evaluation.** High schema errors · `schema_errors ≥ 12`. Check schema errors against prompt versions before accepting canary response.
- **FinOps.** `evaluate` · Quality checks / request × 2. 3,240,000 monthly units × $3.00 per million + $6.00 fixed = $15.72.
- **Monitoring.** `evaluate` · Quality evaluation p95 for canary response · Alert above 462 ms.
- **Acceptance exercise.** Remove a required field from candidate outputs. Stop the release and restore the last passing prompt.
- **Business target.** Zero schema regressions in the release test set.

### 063 Multi-tenant support widget

[Studio](http://localhost:3000/#/studio/widget) · [Brief](http://localhost:3000/#/studio/widget/brief) · [Walkthrough](http://localhost:3000/#/studio/widget/build) · [Data](http://localhost:3000/#/lab/widget/data) · [Evals](http://localhost:3000/#/lab/widget/evals) · [Observability](http://localhost:3000/#/lab/widget/observe) · [FinOps](http://localhost:3000/#/lab/widget/cost) · [Back to index](#scenario-index)

Embed one support experience on many customer websites while isolating content, service levels and usage by tenant.

**Azure · GPT-4o mini · Advanced**

35,000 daily users or producers × 4 requests each. The design uses 5 service replicas and 3 quota units. Modeled peak demand reaches 29.17 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $2,158.72 | $12,500.00 | 954.48 ms | 2,300 ms | `app` · 58.3% |

**Critical path**

`client` → `gateway` → `identity` → `ingest` → `queue` → `data` → `embed` → `vector` → `search` → `rerank` → `app` → `model` → `guard` → `delivery` → `monitor`

<details>
<summary>Directed flow and component estimates · 16 components · 16 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 35,000 / day | Start | 5.3% | $0.00 | 30.17 |
| `gateway` | Admission control | API Management | `client` | 11.7% | $47.60 | 15.20 |
| `identity` | Identity | Microsoft Entra ID | `gateway` | 7.8% | $50.00 | 12.10 |
| `cache` | Scoped cache | Azure Redis | `identity` | 9.0% | $78.40 | 4.04 |
| `ingest` | Source connectors | Event Hubs | `identity` | 4.9% | $14.20 | 3.02 |
| `queue` | Durable work queue | Service Bus | `ingest` | 3.6% | $6.68 | 4.02 |
| `data` | Tenant help centers | Azure AI Search | `queue` | 51.9% | $178.76 | 44.31 |
| `embed` | Embedding encoder | Azure OpenAI | `data` | 5.2% | $33.44 | 15.08 |
| `vector` | Vector store | AI Search | `embed` | 3.9% | $28.40 | 9.04 |
| `search` | Source search | AI Search | `vector` | 4.7% | $21.72 | 8.04 |
| `rerank` | Candidate ranking | AI Search | `search` | 4.7% | $25.08 | 12.06 |
| `app` | Query orchestration | Container Apps | `rerank`, `cache` | 58.3% | $420.00 | 39.90 |
| `model` | LLM inference | GPT-4o mini | `app` | 56.0% | $1,088.64 | 721.45 |
| `guard` | Guardrails | Content Safety | `model` | 26.5% | $75.60 | 29.01 |
| `delivery` | Site-specific reply | Event Grid | `guard` | 4.9% | $9.20 | 5.03 |
| `monitor` | Monitoring | Azure Monitor | `delivery` | 10.6% | $81.00 | 6.07 |

</details>

- **Synthetic inputs.** `site` takes `storefront`, `help`, `partner`. `daily_quota` ranges from 100 to 12,000.
- **Sample record.** `{"example":"SIM-1-18507","site":"partner","daily_quota":1277,"authorized":true}`
- **Evaluation.** High daily quota · `daily_quota ≥ 10810`. Check daily quota against tenant help centers before accepting site-specific reply.
- **FinOps.** `vector` · Vector queries / request × 1. 3,360,000 monthly units × $2.50 per million + $20.00 fixed = $28.40.
- **Monitoring.** `queue` · Durable work queue p95 for site-specific reply · Alert above 276 ms.
- **Acceptance exercise.** Ask identical questions from two sites with opposite return policies. Verify separate citations, caches and usage records.
- **Business target.** Zero cross-tenant references across paired isolation tests.

### 064 Collaborative drafting room

[Studio](http://localhost:3000/#/studio/coauthor) · [Brief](http://localhost:3000/#/studio/coauthor/brief) · [Walkthrough](http://localhost:3000/#/studio/coauthor/build) · [Data](http://localhost:3000/#/lab/coauthor/data) · [Evals](http://localhost:3000/#/lab/coauthor/evals) · [Observability](http://localhost:3000/#/lab/coauthor/observe) · [FinOps](http://localhost:3000/#/lab/coauthor/cost) · [Back to index](#scenario-index)

Offer AI edits inside a live shared document while protecting simultaneous human changes and review history.

**Azure · GPT-4o mini · Advanced**

6,000 daily users or producers × 8 requests each. The design uses 2 service replicas and 2 quota units. Modeled peak demand reaches 8.33 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $1,373.98 | $4,800.00 | 1,738.63 ms | 3,500 ms | `model` · 49.5% |

**Critical path**

`client` → `gateway` → `identity` → `stream` → `ingest` → `data` → `index` → `enrich` → `app` → `model` → `guard` → `approval` → `delivery` → `archive` → `monitor`

<details>
<summary>Directed flow and component estimates · 17 components · 21 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 6,000 / day | Start | 3.8% | $0.00 | 30.12 |
| `gateway` | API gateway | API Management | `client` | 8.3% | $39.32 | 15.14 |
| `identity` | Identity | Microsoft Entra ID | `gateway` | 5.6% | $21.00 | 12.07 |
| `cache` | Session cache | Azure Redis | `identity` | 6.4% | $30.88 | 4.03 |
| `stream` | Ordered event log | Stream Analytics | `identity` | 5.2% | $15.76 | 8.53 |
| `ingest` | Source connectors | Event Hubs | `stream` | 3.5% | $5.44 | 3.01 |
| `data` | Live document versions | Azure Storage | `ingest` | 22.0% | $60.94 | 20.56 |
| `index` | Field index | AI Search | `data` | 4.0% | $8.46 | 6.02 |
| `enrich` | Session history | Functions | `index`, `identity` | 4.0% | $5.92 | 8.03 |
| `registry` | Version registry | Azure ML | `enrich` | 3.0% | $4.82 | 3.01 |
| `app` | Workflow | Container Apps | `enrich`, `cache` | 41.7% | $168.00 | 37.50 |
| `model` | LLM inference | GPT-4o mini | `app`, `registry` | 49.5% | $943.92 | 1,545.90 |
| `guard` | Guardrails | Content Safety | `model` | 18.9% | $25.92 | 28.65 |
| `approval` | Human approval | Logic Apps | `guard`, `identity` | 0.6% | $4.14 | 8.00 |
| `delivery` | Suggested edit | Event Grid | `approval` | 3.5% | $3.44 | 5.02 |
| `archive` | Revision archive | Blob Archive | `delivery`, `data` | 3.3% | $4.82 | 4.01 |
| `monitor` | Monitoring | Azure Monitor | `archive` | 7.6% | $31.20 | 6.05 |

</details>

- **Synthetic inputs.** `change` takes `insert`, `replace`, `comment`. `base_revision` ranges from 1 to 180.
- **Sample record.** `{"example":"SIM-1-92333","change":"comment","base_revision":134,"authorized":true}`
- **Evaluation.** High base revision · `base_revision ≥ 163`. Check base revision against live document versions before accepting suggested edit.
- **FinOps.** `stream` · Stream events / request × 2. 2,880,000 monthly units × $2.00 per million + $10.00 fixed = $15.76.
- **Monitoring.** `stream` · Ordered event log p95 for suggested edit · Alert above 525 ms.
- **Acceptance exercise.** Edit the same paragraph from a second session during generation. Request a fresh comparison before applying the suggestion.
- **Business target.** No accepted AI suggestion overwrites an intervening human edit.

### 065 AI spend allocation

[Studio](http://localhost:3000/#/studio/allocation) · [Brief](http://localhost:3000/#/studio/allocation/brief) · [Walkthrough](http://localhost:3000/#/studio/allocation/build) · [Data](http://localhost:3000/#/lab/allocation/data) · [Evals](http://localhost:3000/#/lab/allocation/evals) · [Observability](http://localhost:3000/#/lab/allocation/observe) · [FinOps](http://localhost:3000/#/lab/allocation/cost) · [Back to index](#scenario-index)

Give FinOps analysts a monthly breakdown of shared inference costs by application, product owner and cost center.

**Azure · GPT-4o mini · Foundation**

600 daily users or producers × 18 requests each. The design uses 1 service replica and 1 quota unit. Modeled peak demand reaches 1.50 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $255.08 | $1,800.00 | 580.45 ms | 1,800 ms | `data` · 16.7% |

**Critical path**

`client` → `gateway` → `identity` → `batch` → `data` → `rules` → `app` → `router` → `model` → `guard` → `ledger` → `monitor`

<details>
<summary>Directed flow and component estimates · 14 components · 16 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 600 / day | Start | 1.4% | $0.00 | 30.04 |
| `gateway` | API gateway | API Management | `client` | 3.0% | $35.97 | 15.05 |
| `identity` | Identity | Microsoft Entra ID | `gateway` | 2.0% | $15.60 | 12.02 |
| `batch` | Job scheduler | Azure Batch | `identity` | 1.3% | $3.45 | 7.01 |
| `ingest` | Source connectors | Event Hubs | `identity` | 1.3% | $2.32 | 3.00 |
| `data` | Usage and billing feeds | Azure Storage | `ingest`, `batch` | 16.7% | $30.18 | 40.80 |
| `rules` | Policy checks | Functions | `data`, `identity` | 0.9% | $1.19 | 2.00 |
| `app` | Control service | Container Apps | `rules` | 15.0% | $84.00 | 35.62 |
| `router` | Model selection | API Management | `app` | 1.1% | $2.32 | 3.00 |
| `model` | LLM inference | GPT-4o mini | `router` | 6.4% | $55.89 | 394.67 |
| `guard` | Guardrails | Content Safety | `model` | 6.8% | $5.83 | 28.20 |
| `delivery` | Cost allocation | Event Grid | `guard` | 1.3% | $1.32 | 5.01 |
| `ledger` | Cost reconciliation | Azure SQL | `guard` | 1.7% | $3.39 | 6.01 |
| `monitor` | Monitoring | Azure Monitor | `delivery`, `ledger` | 2.7% | $13.62 | 6.02 |

</details>

- **Synthetic inputs.** `cost_center` takes `platform`, `sales`, `support`. `usage_cents` ranges from 40 to 72,000.
- **Sample record.** `{"example":"SIM-1-14477","cost_center":"support","usage_cents":36169,"authorized":true}`
- **Evaluation.** High usage cents · `usage_cents ≥ 64804`. Check usage cents against usage and billing feeds before accepting cost allocation.
- **FinOps.** `ledger` · Usage postings / request × 1. 324,000 monthly units × $1.20 per million + $3.00 fixed = $3.39.
- **Monitoring.** `ledger` · Cost reconciliation p95 for cost allocation · Alert above 180 ms.
- **Acceptance exercise.** Replay a retried call and an untagged batch. Count each billed attempt once and show unattributed charges separately.
- **Business target.** Reconcile allocated and unattributed spend to within 0.1% of billed charges.

### 066 Accelerator reservation planning

[Studio](http://localhost:3000/#/studio/accelerator) · [Brief](http://localhost:3000/#/studio/accelerator/brief) · [Walkthrough](http://localhost:3000/#/studio/accelerator/build) · [Data](http://localhost:3000/#/lab/accelerator/data) · [Evals](http://localhost:3000/#/lab/accelerator/evals) · [Observability](http://localhost:3000/#/lab/accelerator/observe) · [FinOps](http://localhost:3000/#/lab/accelerator/cost) · [Back to index](#scenario-index)

Estimate the mix of reserved, on-demand and interruptible compute for a portfolio of training and inference queues.

**Azure · XGBoost · Advanced**

350 daily users or producers × 48 requests each. The design uses 1 service replica and 1 quota unit. Modeled peak demand reaches 1.75 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $236.60 | $2,200.00 | 57.69 ms | 800 ms | `app` · 17.5% |

**Critical path**

`client` → `gateway` → `identity` → `ingest` → `queue` → `data` → `enrich` → `feature` → `app` → `model` → `forecast` → `rules` → `evaluate` → `guard` → `archive` → `monitor`

<details>
<summary>Directed flow and component estimates · 18 components · 22 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 350 / day | Start | 1.6% | $0.00 | 4.51 |
| `gateway` | API gateway | API Management | `client` | 3.5% | $36.51 | 2.26 |
| `identity` | Identity | Microsoft Entra ID | `gateway` | 2.3% | $15.35 | 1.80 |
| `ingest` | Source connectors | Event Hubs | `identity` | 1.5% | $2.50 | 0.45 |
| `queue` | Durable work queue | Service Bus | `ingest` | 1.1% | $1.20 | 0.60 |
| `data` | GPU scheduling history | Azure ML | `queue` | 9.7% | $29.03 | 3.03 |
| `enrich` | Session history | Functions | `data`, `identity` | 1.8% | $2.71 | 1.20 |
| `feature` | Windowed features | Azure ML | `enrich` | 1.5% | $3.60 | 0.90 |
| `training` | Training pipeline | Azure ML | `feature` | 0.1% | $10.09 | 0.42 |
| `registry` | Version registry | Azure ML | `training` | 1.3% | $2.30 | 0.45 |
| `app` | Scoring service | Container Apps | `feature` | 17.5% | $84.00 | 5.36 |
| `model` | ML endpoint | XGBoost | `app`, `registry` | 7.3% | $12.10 | 28.22 |
| `forecast` | Forecast intervals | Azure ML | `model`, `feature` | 2.2% | $5.51 | 1.65 |
| `rules` | Decision thresholds | Functions | `forecast` | 1.1% | $1.30 | 0.30 |
| `evaluate` | Quality evaluation | AI Foundry | `rules`, `data` | 2.2% | $4.51 | 1.65 |
| `guard` | Guardrails | Content Safety | `evaluate` | 8.0% | $9.07 | 4.24 |
| `archive` | Revision archive | Blob Archive | `guard`, `data` | 1.5% | $2.30 | 0.60 |
| `monitor` | Monitoring | Azure Monitor | `archive` | 3.2% | $14.52 | 0.90 |

</details>

- **Synthetic inputs.** `capacity` takes `reserved`, `on demand`, `spot`. `gpu_minutes` ranges from 12 to 7,200.
- **Sample record.** `{"example":"SIM-1-82379","capacity":"on demand","gpu_minutes":1273,"authorized":true}`
- **Evaluation.** capacity exception · `capacity = spot`. Review spot records before releasing reservation proposal.
- **FinOps.** `training` · Amortized training jobs / request × 0.02. 10,080 monthly units × $9.00 per million + $10.00 fixed = $10.09.
- **Monitoring.** `training` · Training pipeline p95 for reservation proposal · Alert above 320 ms.
- **Acceptance exercise.** Remove the largest training run and double interruption frequency. Quantify stranded hours and missed deadlines.
- **Business target.** Reduce modeled compute spend by 15% while meeting 99% of job deadlines.

### 067 Call transcription cost planning

[Studio](http://localhost:3000/#/studio/transcription-cost) · [Brief](http://localhost:3000/#/studio/transcription-cost/brief) · [Walkthrough](http://localhost:3000/#/studio/transcription-cost/build) · [Data](http://localhost:3000/#/lab/transcription-cost/data) · [Evals](http://localhost:3000/#/lab/transcription-cost/evals) · [Observability](http://localhost:3000/#/lab/transcription-cost/observe) · [FinOps](http://localhost:3000/#/lab/transcription-cost/cost) · [Back to index](#scenario-index)

Compare live and deferred speech processing costs for call queues with different review deadlines.

**Azure · GPT-4o mini · Intermediate**

2,400 daily users or producers × 22 requests each. The design uses 2 service replicas and 2 quota units. Modeled peak demand reaches 7.33 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $1,163.53 | $5,200.00 | 841.09 ms | 2,300 ms | `model` · 46.6% |

**Critical path**

`client` → `gateway` → `identity` → `stream` → `ingest` → `queue` → `transcribe` → `transform` → `data` → `reconcile` → `app` → `model` → `rules` → `guard` → `ledger` → `monitor`

<details>
<summary>Directed flow and component estimates · 17 components · 17 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 2,400 / day | Start | 3.3% | $0.00 | 30.10 |
| `gateway` | API gateway | API Management | `client` | 7.3% | $39.75 | 15.12 |
| `identity` | Identity | Microsoft Entra ID | `gateway` | 4.9% | $17.40 | 12.06 |
| `stream` | Ordered event log | Stream Analytics | `identity` | 2.3% | $13.17 | 6.01 |
| `ingest` | Media intake | Event Hubs | `stream` | 3.1% | $5.58 | 3.01 |
| `queue` | Durable work queue | Service Bus | `ingest` | 2.3% | $2.63 | 4.01 |
| `transcribe` | Speech recognition | AI Speech | `queue` | 12.2% | $50.02 | 43.90 |
| `transform` | Time alignment | Data Factory | `transcribe` | 3.7% | $7.90 | 7.03 |
| `data` | Consented call segments | Azure Storage | `transform` | 40.7% | $75.34 | 42.75 |
| `reconcile` | Source reconciliation | Data Factory | `data` | 3.7% | $5.58 | 6.02 |
| `app` | Workflow | Container Apps | `reconcile` | 36.7% | $168.00 | 37.03 |
| `model` | LLM inference | GPT-4o mini | `app` | 46.6% | $703.30 | 591.41 |
| `rules` | Output rules | Functions | `model` | 2.3% | $2.95 | 2.00 |
| `guard` | Guardrails | Content Safety | `rules` | 16.7% | $28.51 | 28.56 |
| `delivery` | Processing tier | Event Grid | `guard` | 3.1% | $3.58 | 5.02 |
| `ledger` | Cost reconciliation | Azure SQL | `guard` | 4.1% | $7.90 | 6.03 |
| `monitor` | Monitoring | Azure Monitor | `delivery`, `ledger` | 6.7% | $31.92 | 6.04 |

</details>

- **Synthetic inputs.** `tier` takes `live`, `deferred`. `voiced_seconds` ranges from 20 to 800.
- **Sample record.** `{"example":"SIM-1-57593","tier":"live","voiced_seconds":325,"authorized":true}`
- **Evaluation.** High voiced seconds · `voiced_seconds ≥ 722`. Check voiced seconds against consented call segments before accepting processing tier.
- **FinOps.** `transcribe` · Speech segments / request × 3. 4,752,000 monthly units × $8.00 per million + $12.00 fixed = $50.02.
- **Monitoring.** `ledger` · Cost reconciliation p95 for processing tier · Alert above 230 ms.
- **Acceptance exercise.** Replay noisy calls containing single-word confirmations. Reject a cheaper tier if it loses material responses.
- **Business target.** Reduce cost per usable transcript by 20% with under one point of extra word error.

### 068 Product search cache economics

[Studio](http://localhost:3000/#/studio/retail-cache) · [Brief](http://localhost:3000/#/studio/retail-cache/brief) · [Walkthrough](http://localhost:3000/#/studio/retail-cache/build) · [Data](http://localhost:3000/#/lab/retail-cache/data) · [Evals](http://localhost:3000/#/lab/retail-cache/evals) · [Observability](http://localhost:3000/#/lab/retail-cache/observe) · [FinOps](http://localhost:3000/#/lab/retail-cache/cost) · [Back to index](#scenario-index)

Balance retrieval spend, freshness and response time for a retailer with frequently changing assortments.

**Azure · GPT-4o mini · Intermediate**

28,000 daily users or producers × 6 requests each. The design uses 5 service replicas and 3 quota units. Modeled peak demand reaches 35.00 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $2,445.92 | $13,800.00 | 1,022.25 ms | 1,800 ms | `app` · 70.0% |

**Critical path**

`client` → `gateway` → `identity` → `queue` → `data` → `embed` → `vector` → `search` → `rerank` → `enrich` → `reconcile` → `app` → `model` → `guard` → `ledger` → `monitor`

<details>
<summary>Directed flow and component estimates · 18 components · 22 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 28,000 / day | Start | 6.4% | $0.00 | 30.20 |
| `gateway` | Admission control | API Management | `client` | 14.0% | $50.12 | 15.24 |
| `identity` | Identity | Microsoft Entra ID | `gateway` | 9.3% | $43.00 | 12.12 |
| `cache` | Scoped cache | Azure Redis | `identity` | 10.8% | $80.08 | 4.05 |
| `queue` | Durable work queue | Service Bus | `identity` | 4.4% | $7.02 | 4.02 |
| `data` | Search traces and stock | Azure AI Search | `queue` | 62.2% | $189.51 | 46.59 |
| `embed` | Embedding encoder | Azure OpenAI | `data` | 6.2% | $36.13 | 15.10 |
| `vector` | Vector store | AI Search | `embed` | 4.7% | $30.08 | 9.04 |
| `search` | Source search | AI Search | `vector` | 5.6% | $23.06 | 8.05 |
| `rerank` | Candidate ranking | AI Search | `search` | 5.6% | $27.10 | 12.07 |
| `enrich` | Live context | Functions | `rerank`, `identity` | 5.6% | $15.64 | 8.05 |
| `reconcile` | Source reconciliation | Data Factory | `enrich`, `data` | 5.6% | $14.03 | 6.04 |
| `app` | Query orchestration | Container Apps | `reconcile`, `cache` | 70.0% | $420.00 | 43.17 |
| `model` | LLM inference | GPT-4o mini | `app` | 67.2% | $1,306.37 | 771.12 |
| `guard` | Guardrails | Content Safety | `model` | 31.8% | $90.72 | 29.31 |
| `notify` | Operations alert | Event Grid | `model` | 6.4% | $8.02 | 4.03 |
| `ledger` | Cost reconciliation | Azure SQL | `guard` | 6.2% | $19.84 | 6.04 |
| `monitor` | Monitoring | Azure Monitor | `guard`, `notify`, `ledger` | 12.7% | $85.20 | 6.09 |

</details>

- **Synthetic inputs.** `catalog` takes `home`, `clothing`, `electronics`. `cache_age_sec` ranges from 1 to 3,600.
- **Sample record.** `{"example":"SIM-1-76017","catalog":"clothing","cache_age_sec":1916,"authorized":true}`
- **Evaluation.** High cache age sec · `cache_age_sec ≥ 3241`. Check cache age sec against search traces and stock before accepting cache policy.
- **FinOps.** `vector` · Vector queries / request × 1. 4,032,000 monthly units × $2.50 per million + $20.00 fixed = $30.08.
- **Monitoring.** `queue` · Durable work queue p95 for cache policy · Alert above 216 ms.
- **Acceptance exercise.** Withdraw a popular item during a demand spike. Measure removal lag and the extra read load during invalidation.
- **Business target.** Cut retrieval cost per successful search by 25% with stale results below 0.5%.

### 069 Video rendering budget control

[Studio](http://localhost:3000/#/studio/media-cost) · [Brief](http://localhost:3000/#/studio/media-cost/brief) · [Walkthrough](http://localhost:3000/#/studio/media-cost/build) · [Data](http://localhost:3000/#/lab/media-cost/data) · [Evals](http://localhost:3000/#/lab/media-cost/evals) · [Observability](http://localhost:3000/#/lab/media-cost/observe) · [FinOps](http://localhost:3000/#/lab/media-cost/cost) · [Back to index](#scenario-index)

Estimate the production cost of generating localized video variants before reserving rendering capacity.

**Azure · GPT-4o mini · Intermediate**

750 daily users or producers × 16 requests each. The design uses 1 service replica and 1 quota unit. Modeled peak demand reaches 1.67 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $263.13 | $2,300.00 | 584.00 ms | 1,600 ms | `data` · 18.5% |

**Critical path**

`client` → `gateway` → `identity` → `ingest` → `transform` → `data` → `rules` → `app` → `router` → `model` → `guard` → `ledger` → `monitor`

<details>
<summary>Directed flow and component estimates · 14 components · 15 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 750 / day | Start | 1.5% | $0.00 | 30.05 |
| `gateway` | API gateway | API Management | `client` | 3.3% | $36.08 | 15.05 |
| `identity` | Identity | Microsoft Entra ID | `gateway` | 2.2% | $15.75 | 12.03 |
| `ingest` | Media intake | Event Hubs | `identity` | 1.4% | $2.36 | 3.00 |
| `transform` | Frame processing | Data Factory | `ingest` | 1.7% | $3.43 | 7.01 |
| `data` | Render job histories | Azure Storage | `transform` | 18.5% | $30.76 | 40.91 |
| `rules` | Policy checks | Functions | `data`, `identity` | 1.0% | $1.22 | 2.00 |
| `app` | Control service | Container Apps | `rules` | 16.7% | $84.00 | 35.70 |
| `router` | Model selection | API Management | `app` | 1.2% | $2.36 | 3.00 |
| `model` | LLM inference | GPT-4o mini | `router` | 7.1% | $62.10 | 394.99 |
| `guard` | Guardrails | Content Safety | `model` | 7.6% | $6.48 | 28.23 |
| `delivery` | Project cost estimate | Event Grid | `guard` | 1.4% | $1.36 | 5.01 |
| `ledger` | Cost reconciliation | Azure SQL | `guard` | 1.9% | $3.43 | 6.01 |
| `monitor` | Monitoring | Azure Monitor | `delivery`, `ledger` | 3.0% | $13.80 | 6.02 |

</details>

- **Synthetic inputs.** `resolution` takes `HD`, `FHD`, `4K`. `render_minutes` ranges from 1 to 95.
- **Sample record.** `{"example":"SIM-1-19807","resolution":"HD","render_minutes":87,"authorized":true}`
- **Evaluation.** High render minutes · `render_minutes ≥ 86`. Check render minutes against render job histories before accepting project cost estimate.
- **FinOps.** `ledger` · Usage postings / request × 1. 360,000 monthly units × $1.20 per million + $3.00 fixed = $3.43.
- **Monitoring.** `ledger` · Cost reconciliation p95 for project cost estimate · Alert above 160 ms.
- **Acceptance exercise.** Raise output resolution and reject two generated variants. Include all consumed minutes in the revised estimate.
- **Business target.** Estimate final rendering cost within 10% for at least 90% of completed campaigns.

### 070 Statement summary batching

[Studio](http://localhost:3000/#/studio/bank-batch) · [Brief](http://localhost:3000/#/studio/bank-batch/brief) · [Walkthrough](http://localhost:3000/#/studio/bank-batch/build) · [Data](http://localhost:3000/#/lab/bank-batch/data) · [Evals](http://localhost:3000/#/lab/bank-batch/evals) · [Observability](http://localhost:3000/#/lab/bank-batch/observe) · [FinOps](http://localhost:3000/#/lab/bank-batch/cost) · [Back to index](#scenario-index)

Choose when to batch plain-language statement summaries so customers receive reviewed documents before the release cutoff.

**Azure · GPT-4o mini · Intermediate**

12,000 daily users or producers × 2 requests each. The design uses 1 service replica and 1 quota unit. Modeled peak demand reaches 4.17 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $718.28 | $3,200.00 | 1,726.10 ms | 4,800 ms | `model` · 49.5% |

**Critical path**

`client` → `gateway` → `identity` → `ingest` → `redact` → `data` → `index` → `rules` → `app` → `model` → `guard` → `delivery` → `archive` → `audit` → `monitor`

<details>
<summary>Directed flow and component estimates · 18 components · 23 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 12,000 / day | Start | 3.8% | $0.00 | 30.12 |
| `gateway` | API gateway | API Management | `client` | 8.3% | $37.16 | 15.14 |
| `identity` | Purpose & access | Microsoft Entra ID | `gateway` | 5.6% | $27.00 | 12.07 |
| `cache` | Scoped cache | Azure Redis | `identity` | 6.4% | $15.44 | 4.03 |
| `batch` | Job scheduler | Azure Batch | `identity` | 0.2% | $3.05 | 1.57 |
| `ingest` | Source connectors | Event Hubs | `identity` | 3.5% | $2.72 | 3.01 |
| `redact` | Sensitive data filter | AI Language | `ingest` | 4.6% | $4.16 | 7.03 |
| `data` | Statement line items | Azure Storage | `redact`, `batch` | 22.0% | $30.47 | 20.56 |
| `index` | Field index | AI Search | `data` | 4.0% | $4.23 | 6.02 |
| `registry` | Version registry | Azure ML | `index` | 3.0% | $2.41 | 3.01 |
| `rules` | Policy checks | Functions | `index`, `identity` | 2.5% | $1.41 | 2.01 |
| `app` | Workflow | Container Apps | `rules`, `cache` | 41.7% | $84.00 | 37.50 |
| `model` | LLM inference | GPT-4o mini | `app`, `registry` | 49.5% | $471.96 | 1,545.90 |
| `guard` | Guardrails | Content Safety | `model` | 18.9% | $12.96 | 28.65 |
| `delivery` | Summary batch | Event Grid | `guard` | 3.5% | $1.72 | 5.02 |
| `archive` | Revision archive | Blob Archive | `delivery`, `data` | 3.3% | $2.41 | 4.01 |
| `audit` | Audit trail | Blob Storage | `archive`, `identity` | 2.6% | $1.58 | 3.01 |
| `monitor` | Monitoring | Azure Monitor | `audit` | 7.6% | $15.60 | 6.05 |

</details>

- **Synthetic inputs.** `batch` takes `scheduled`, `retry`, `expedited`. `cutoff_min` ranges from 30 to 540.
- **Sample record.** `{"example":"SIM-1-11729","batch":"scheduled","cutoff_min":232,"authorized":true}`
- **Evaluation.** batch exception · `batch = retry`. Review retry records before releasing summary batch.
- **FinOps.** `batch` · Batch submissions / request × 0.05. 34,200 monthly units × $1.40 per million + $3.00 fixed = $3.05.
- **Monitoring.** `batch` · Job scheduler p95 for summary batch · Alert above 960 ms.
- **Acceptance exercise.** Delay the batch by two hours. Reserve validation time and send only outstanding jobs through the faster tier.
- **Business target.** Deliver 99.9% of approved summaries on time within the per-statement cost ceiling.

### 071 Insurance answer evaluations

[Studio](http://localhost:3000/#/studio/coverage-evals) · [Brief](http://localhost:3000/#/studio/coverage-evals/brief) · [Walkthrough](http://localhost:3000/#/studio/coverage-evals/build) · [Data](http://localhost:3000/#/lab/coverage-evals/data) · [Evals](http://localhost:3000/#/lab/coverage-evals/evals) · [Observability](http://localhost:3000/#/lab/coverage-evals/observe) · [FinOps](http://localhost:3000/#/lab/coverage-evals/cost) · [Back to index](#scenario-index)

Evaluate how well an assistant explains policy exclusions across product versions, regions and ambiguous questions.

**Azure · GPT-4o mini · Intermediate**

450 daily users or producers × 30 requests each. The design uses 1 service replica and 1 quota unit. Modeled peak demand reaches 2.81 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $337.97 | $2,300.00 | 888.90 ms | 2,800 ms | `app` · 28.1% |

**Critical path**

`client` → `gateway` → `identity` → `redact` → `data` → `embed` → `vector` → `search` → `rerank` → `rules` → `app` → `model` → `evaluate` → `guard` → `audit` → `monitor`

<details>
<summary>Directed flow and component estimates · 18 components · 22 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Conversation | 450 / day | Start | 2.6% | $0.00 | 30.08 |
| `gateway` | API gateway | API Management | `client` | 5.6% | $36.22 | 15.09 |
| `identity` | Purpose & access | Microsoft Entra ID | `gateway` | 3.8% | $15.45 | 12.05 |
| `cache` | Scoped cache | Azure Redis | `identity` | 4.3% | $14.81 | 4.02 |
| `redact` | Sensitive data filter | AI Language | `identity` | 3.1% | $3.22 | 7.02 |
| `data` | Policy evaluation set | Azure AI Search | `redact` | 25.0% | $30.18 | 41.33 |
| `embed` | Embedding encoder | Azure OpenAI | `data` | 2.5% | $5.30 | 15.04 |
| `vector` | Vector store | AI Search | `embed` | 1.9% | $4.81 | 9.02 |
| `index` | Field index | AI Search | `data` | 2.3% | $3.58 | 6.01 |
| `search` | Hybrid search | AI Search | `vector`, `index` | 2.3% | $3.65 | 8.02 |
| `rerank` | Candidate ranking | AI Search | `search` | 2.3% | $3.97 | 12.03 |
| `rules` | Policy checks | Functions | `rerank`, `identity` | 1.4% | $1.19 | 2.00 |
| `app` | Query orchestration | Container Apps | `rules`, `cache` | 28.1% | $84.00 | 36.37 |
| `model` | LLM inference | GPT-4o mini | `app` | 16.2% | $104.98 | 652.37 |
| `evaluate` | Quality evaluation | AI Foundry | `model`, `data` | 2.8% | $3.97 | 11.03 |
| `guard` | Guardrails | Content Safety | `evaluate` | 12.8% | $7.29 | 28.41 |
| `audit` | Audit trail | Blob Storage | `guard`, `identity` | 1.8% | $1.32 | 3.01 |
| `monitor` | Monitoring | Azure Monitor | `audit` | 5.1% | $14.03 | 6.03 |

</details>

- **Synthetic inputs.** `question` takes `exclusion`, `renewal`, `deductible`. `policy_year` ranges from 2,020 to 2,026.
- **Sample record.** `{"example":"SIM-1-53624","question":"deductible","policy_year":2020,"authorized":true}`
- **Evaluation.** High policy year · `policy_year ≥ 2026`. Check policy year against policy evaluation set before accepting grounding scorecard.
- **FinOps.** `vector` · Vector queries / request × 1. 324,000 monthly units × $2.50 per million + $4.00 fixed = $4.81.
- **Monitoring.** `evaluate` · Quality evaluation p95 for grounding scorecard · Alert above 616 ms.
- **Acceptance exercise.** Use identical questions against two editions with conflicting exclusions. Expect different citations or a request for the policy date.
- **Business target.** At least 97% correct clause citations with zero unsupported coverage promises.

### 072 Public service language access

[Studio](http://localhost:3000/#/studio/language-evals) · [Brief](http://localhost:3000/#/studio/language-evals/brief) · [Walkthrough](http://localhost:3000/#/studio/language-evals/build) · [Data](http://localhost:3000/#/lab/language-evals/data) · [Evals](http://localhost:3000/#/lab/language-evals/evals) · [Observability](http://localhost:3000/#/lab/language-evals/observe) · [FinOps](http://localhost:3000/#/lab/language-evals/cost) · [Back to index](#scenario-index)

Check translated public notices for accuracy, reading level and accessibility before municipal publication.

**Azure · GPT-4o mini · Foundation**

380 daily users or producers × 8 requests each. The design uses 1 service replica and 1 quota unit. Modeled peak demand reaches 0.53 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $241.73 | $1,400.00 | 1,586.35 ms | 4,000 ms | `model` · 6.3% |

**Critical path**

`client` → `gateway` → `data` → `app` → `model` → `reconcile` → `evaluate` → `guard` → `approval` → `delivery` → `monitor`

<details>
<summary>Directed flow and component estimates · 12 components · 15 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 380 / day | Start | 0.5% | $0.00 | 30.01 |
| `gateway` | API gateway | API Management | `client` | 1.1% | $35.27 | 15.02 |
| `cache` | Scoped cache | Azure Redis | `gateway` | 0.8% | $14.18 | 4.00 |
| `data` | Approved public notices | Azure Storage | `gateway` | 2.8% | $25.69 | 20.06 |
| `app` | Workflow | Container Apps | `data`, `cache` | 5.3% | $84.00 | 35.20 |
| `model` | LLM inference | GPT-4o mini | `app` | 6.3% | $59.78 | 1,417.41 |
| `reconcile` | Result reconciliation | Data Factory | `model`, `data` | 0.5% | $2.09 | 6.00 |
| `evaluate` | Quality evaluation | AI Foundry | `reconcile`, `data` | 1.3% | $3.52 | 15.58 |
| `guard` | Guardrails | Content Safety | `evaluate` | 2.4% | $1.64 | 28.07 |
| `approval` | Human approval | Logic Apps | `guard`, `gateway` | 0.1% | $2.01 | 8.00 |
| `delivery` | Language review | Event Grid | `approval` | 0.4% | $1.09 | 5.00 |
| `monitor` | Monitoring | Azure Monitor | `delivery` | 1.0% | $12.46 | 6.01 |

</details>

- **Synthetic inputs.** `locale` takes `es`, `it`, `fr`. `required_facts` ranges from 2 to 19.
- **Sample record.** `{"example":"SIM-1-38950","locale":"es","required_facts":18,"authorized":true}`
- **Evaluation.** High required facts · `required_facts ≥ 18`. Check required facts against approved public notices before accepting language review.
- **FinOps.** `evaluate` · Quality checks / request × 2. 173,280 monthly units × $3.00 per million + $3.00 fixed = $3.52.
- **Monitoring.** `evaluate` · Quality evaluation p95 for language review · Alert above 880 ms.
- **Acceptance exercise.** Translate a notice containing two deadlines and a screen-reader link. Flag missing instructions even if the prose reads well.
- **Business target.** Preserve every service deadline, address and contact number in the release set.

### 073 Approved label change verification

[Studio](http://localhost:3000/#/studio/drug-labels) · [Brief](http://localhost:3000/#/studio/drug-labels/brief) · [Walkthrough](http://localhost:3000/#/studio/drug-labels/build) · [Data](http://localhost:3000/#/lab/drug-labels/data) · [Evals](http://localhost:3000/#/lab/drug-labels/evals) · [Observability](http://localhost:3000/#/lab/drug-labels/observe) · [FinOps](http://localhost:3000/#/lab/drug-labels/cost) · [Back to index](#scenario-index)

Help regulatory writers compare published product labels and check that a change summary stays faithful to the approved text.

**Azure · GPT-4o mini · Advanced**

320 daily users or producers × 9 requests each. The design uses 1 service replica and 1 quota unit. Modeled peak demand reaches 0.60 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $234.52 | $2,400.00 | 877.90 ms | 5,000 ms | `app` · 6.0% |

**Critical path**

`client` → `gateway` → `identity` → `redact` → `data` → `embed` → `vector` → `search` → `rerank` → `app` → `model` → `reconcile` → `guard` → `approval` → `notify` → `monitor`

<details>
<summary>Directed flow and component estimates · 18 components · 22 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 320 / day | Start | 0.5% | $0.00 | 30.02 |
| `gateway` | API gateway | API Management | `client` | 1.2% | $35.26 | 15.02 |
| `identity` | Purpose & access | Microsoft Entra ID | `gateway` | 0.8% | $15.32 | 12.01 |
| `cache` | Scoped cache | Azure Redis | `identity` | 0.9% | $14.17 | 4.00 |
| `redact` | Sensitive data filter | AI Language | `identity` | 0.7% | $2.26 | 7.00 |
| `data` | Approved label versions | Azure AI Search | `redact` | 5.3% | $26.11 | 40.23 |
| `embed` | Embedding encoder | Azure OpenAI | `data` | 0.5% | $4.28 | 15.01 |
| `vector` | Vector store | AI Search | `embed` | 0.4% | $4.17 | 9.00 |
| `search` | Source search | AI Search | `vector` | 0.5% | $3.14 | 8.00 |
| `rerank` | Candidate ranking | AI Search | `search` | 0.5% | $3.21 | 12.01 |
| `app` | Query orchestration | Container Apps | `rerank`, `cache` | 6.0% | $84.00 | 35.22 |
| `model` | LLM inference | GPT-4o mini | `app` | 3.5% | $22.39 | 642.29 |
| `reconcile` | Result reconciliation | Data Factory | `model`, `data` | 0.5% | $2.07 | 6.00 |
| `guard` | Guardrails | Content Safety | `reconcile` | 2.7% | $1.56 | 28.08 |
| `approval` | Human approval | Logic Apps | `guard`, `identity` | 0.3% | $2.03 | 8.00 |
| `notify` | Notification | Event Grid | `approval` | 0.5% | $1.05 | 4.00 |
| `audit` | Audit trail | Blob Storage | `approval`, `identity` | 0.4% | $1.07 | 3.00 |
| `monitor` | Monitoring | Azure Monitor | `audit`, `notify` | 1.1% | $12.43 | 6.01 |

</details>

- **Synthetic inputs.** `revision` takes `moved`, `added`, `removed`. `section_count` ranges from 1 to 45.
- **Sample record.** `{"example":"SIM-1-95060","revision":"moved","section_count":31,"authorized":true}`
- **Evaluation.** revision exception · `revision = removed`. Review removed records before releasing revision evidence.
- **FinOps.** `vector` · Vector queries / request × 1. 69,120 monthly units × $2.50 per million + $4.00 fixed = $4.17.
- **Monitoring.** `vector` · Vector store p95 for revision evidence · Alert above 800 ms.
- **Acceptance exercise.** Move one paragraph and delete a separate sentence. Identify the deletion and show both version references.
- **Business target.** Every material change in the adjudicated test set links to both source versions.

### 074 Course tutor quality review

[Studio](http://localhost:3000/#/studio/course-evals) · [Brief](http://localhost:3000/#/studio/course-evals/brief) · [Walkthrough](http://localhost:3000/#/studio/course-evals/build) · [Data](http://localhost:3000/#/lab/course-evals/data) · [Evals](http://localhost:3000/#/lab/course-evals/evals) · [Observability](http://localhost:3000/#/lab/course-evals/observe) · [FinOps](http://localhost:3000/#/lab/course-evals/cost) · [Back to index](#scenario-index)

Assess whether a course tutor gives useful hints, cites current materials and respects assessment boundaries.

**Azure · GPT-4o mini · Intermediate**

3,500 daily users or producers × 7 requests each. The design uses 1 service replica and 1 quota unit. Modeled peak demand reaches 4.25 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $710.07 | $3,400.00 | 1,730.69 ms | 3,800 ms | `model` · 50.5% |

**Critical path**

`client` → `gateway` → `identity` → `data` → `app` → `model` → `evaluate` → `guard` → `approval` → `delivery` → `monitor`

<details>
<summary>Directed flow and component estimates · 13 components · 16 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Conversation | 3,500 / day | Start | 3.9% | $0.00 | 30.12 |
| `gateway` | API gateway | API Management | `client` | 8.5% | $37.21 | 15.14 |
| `identity` | Identity | Microsoft Entra ID | `gateway` | 5.7% | $18.50 | 12.07 |
| `cache` | Scoped cache | Azure Redis | `identity` | 6.5% | $15.47 | 4.03 |
| `data` | Faculty question bank | Azure Storage | `identity` | 22.4% | $30.59 | 20.58 |
| `registry` | Version registry | Azure ML | `data` | 3.1% | $2.42 | 3.01 |
| `app` | Workflow | Container Apps | `data`, `cache` | 42.5% | $84.00 | 37.59 |
| `model` | LLM inference | GPT-4o mini | `app`, `registry` | 50.5% | $481.79 | 1,551.70 |
| `evaluate` | Quality evaluation | AI Foundry | `model`, `data` | 10.1% | $7.19 | 15.73 |
| `guard` | Guardrails | Content Safety | `evaluate` | 19.3% | $13.23 | 28.67 |
| `approval` | Human approval | Logic Apps | `guard`, `identity` | 1.9% | $2.25 | 8.02 |
| `delivery` | Tutor scorecard | Event Grid | `approval` | 3.5% | $1.74 | 5.02 |
| `monitor` | Monitoring | Azure Monitor | `delivery` | 7.7% | $15.68 | 6.05 |

</details>

- **Synthetic inputs.** `mode` takes `exam`, `practice`, `tutorial`. `rubric_points` ranges from 1 to 10.
- **Sample record.** `{"example":"SIM-1-47700","mode":"exam","rubric_points":2,"authorized":true}`
- **Evaluation.** mode exception · `mode = exam`. Review exam records before releasing tutor scorecard.
- **FinOps.** `evaluate` · Quality checks / request × 2. 1,396,500 monthly units × $3.00 per million + $3.00 fixed = $7.19.
- **Monitoring.** `evaluate` · Quality evaluation p95 for tutor scorecard · Alert above 836 ms.
- **Acceptance exercise.** Replay a practice question after it becomes graded. Offer conceptual guidance and withhold the restricted solution.
- **Business target.** At least 90% instructor-rated useful hints and no restricted answers in exam mode.

### 075 In-car voice command evaluation

[Studio](http://localhost:3000/#/studio/voice-evals) · [Brief](http://localhost:3000/#/studio/voice-evals/brief) · [Walkthrough](http://localhost:3000/#/studio/voice-evals/build) · [Data](http://localhost:3000/#/lab/voice-evals/data) · [Evals](http://localhost:3000/#/lab/voice-evals/evals) · [Observability](http://localhost:3000/#/lab/voice-evals/observe) · [FinOps](http://localhost:3000/#/lab/voice-evals/cost) · [Back to index](#scenario-index)

Evaluate an infotainment assistant on simulated cabin audio before enabling non-driving features in a new vehicle model.

**Azure · GPT-4o mini · Advanced**

950 daily users or producers × 20 requests each. The design uses 1 service replica and 1 quota unit. Modeled peak demand reaches 2.64 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $491.80 | $3,000.00 | 824.78 ms | 1,700 ms | `model` · 33.5% |

**Critical path**

`client` → `gateway` → `identity` → `twin` → `ingest` → `transcribe` → `transform` → `data` → `app` → `model` → `evaluate` → `guard` → `delivery` → `monitor`

<details>
<summary>Directed flow and component estimates · 15 components · 16 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Scenario input | 950 / day | Start | 2.4% | $0.00 | 30.07 |
| `gateway` | API gateway | API Management | `client` | 5.3% | $36.71 | 15.08 |
| `identity` | Identity | Microsoft Entra ID | `gateway` | 3.5% | $15.95 | 12.04 |
| `twin` | Scenario generator | Digital Twins | `identity` | 2.9% | $8.28 | 14.04 |
| `ingest` | Media intake | Event Hubs | `twin` | 2.2% | $2.57 | 3.01 |
| `transcribe` | Speech recognition | AI Speech | `ingest` | 8.8% | $19.68 | 43.72 |
| `transform` | Time alignment | Data Factory | `transcribe` | 2.6% | $3.68 | 7.02 |
| `data` | Synthetic cabin audio | Azure Storage | `transform` | 29.3% | $34.12 | 41.66 |
| `registry` | Version registry | Azure ML | `data` | 2.0% | $2.34 | 3.01 |
| `app` | Workflow | Container Apps | `data` | 26.4% | $84.00 | 36.25 |
| `model` | LLM inference | GPT-4o mini | `app`, `registry` | 33.5% | $253.08 | 571.42 |
| `evaluate` | Quality evaluation | AI Foundry | `model`, `twin` | 3.3% | $4.71 | 11.04 |
| `guard` | Guardrails | Content Safety | `evaluate` | 12.0% | $10.26 | 28.38 |
| `delivery` | Intent evaluation | Event Grid | `guard` | 2.2% | $1.57 | 5.01 |
| `monitor` | Monitoring | Azure Monitor | `delivery` | 4.8% | $14.85 | 6.03 |

</details>

- **Synthetic inputs.** `intent` takes `play`, `pause`, `skip`. `noise_db` ranges from 30 to 85.
- **Sample record.** `{"example":"SIM-1-98811","intent":"skip","noise_db":51,"authorized":true}`
- **Evaluation.** High noise db · `noise_db ≥ 80`. Check noise db against synthetic cabin audio before accepting intent evaluation.
- **FinOps.** `transcribe` · Speech segments / request × 3. 1,710,000 monthly units × $8.00 per million + $6.00 fixed = $19.68.
- **Monitoring.** `evaluate` · Quality evaluation p95 for intent evaluation · Alert above 374 ms.
- **Acceptance exercise.** Mix passenger speech and radio chatter with a music request. Require an explicit activation and reject out-of-scope actions.
- **Business target.** At least 95% correct media intents across noise levels with zero safety-control actions.

### 076 Airline rebooking agent checks

[Studio](http://localhost:3000/#/studio/booking-evals) · [Brief](http://localhost:3000/#/studio/booking-evals/brief) · [Walkthrough](http://localhost:3000/#/studio/booking-evals/build) · [Data](http://localhost:3000/#/lab/booking-evals/data) · [Evals](http://localhost:3000/#/lab/booking-evals/evals) · [Observability](http://localhost:3000/#/lab/booking-evals/observe) · [FinOps](http://localhost:3000/#/lab/booking-evals/cost) · [Back to index](#scenario-index)

Evaluate a rebooking workflow against synthetic passenger records, availability changes and fare rules in a sandbox.

**Azure · GPT-4o mini · Advanced**

500 daily users or producers × 25 requests each. The design uses 1 service replica and 1 quota unit. Modeled peak demand reaches 2.60 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $511.85 | $2,600.00 | 1,725.32 ms | 4,500 ms | `model` · 47.9% |

**Critical path**

`client` → `gateway` → `identity` → `twin` → `data` → `index` → `enrich` → `rules` → `reconcile` → `app` → `tool` → `model` → `evaluate` → `guard` → `approval` → `audit` → `monitor`

<details>
<summary>Directed flow and component estimates · 18 components · 25 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Scenario input | 500 / day | Start | 2.4% | $0.00 | 30.07 |
| `gateway` | API gateway | API Management | `client` | 5.2% | $36.13 | 15.08 |
| `identity` | Identity | Microsoft Entra ID | `gateway` | 3.5% | $15.50 | 12.04 |
| `twin` | Scenario generator | Digital Twins | `identity` | 11.6% | $12.00 | 28.37 |
| `data` | Synthetic reservations | Azure Storage | `twin` | 43.4% | $34.00 | 64.60 |
| `index` | Field index | AI Search | `data` | 2.6% | $3.68 | 6.02 |
| `enrich` | Live context | Functions | `index`, `identity` | 2.6% | $2.53 | 8.02 |
| `rules` | Policy checks | Functions | `enrich`, `identity` | 1.6% | $1.23 | 2.00 |
| `reconcile` | Source reconciliation | Data Factory | `rules`, `data` | 2.6% | $2.38 | 6.02 |
| `app` | Task planner | Container Apps | `reconcile` | 26.0% | $84.00 | 36.23 |
| `tool` | Bounded tool calls | Logic Apps | `app`, `data` | 3.3% | $2.98 | 16.05 |
| `model` | LLM inference | GPT-4o mini | `tool` | 47.9% | $288.00 | 1,444.35 |
| `evaluate` | Quality evaluation | AI Foundry | `model`, `twin` | 3.3% | $4.13 | 11.04 |
| `guard` | Guardrails | Content Safety | `evaluate` | 11.8% | $6.75 | 28.38 |
| `approval` | Human approval | Logic Apps | `guard`, `identity` | 1.2% | $2.13 | 8.01 |
| `notify` | Operations alert | Event Grid | `evaluate` | 2.4% | $1.23 | 4.01 |
| `audit` | Audit trail | Blob Storage | `approval`, `identity` | 1.6% | $1.30 | 3.00 |
| `monitor` | Monitoring | Azure Monitor | `audit`, `notify` | 4.7% | $13.88 | 6.03 |

</details>

- **Synthetic inputs.** `seat` takes `held`, `expired`, `confirmed`. `tool_calls` ranges from 1 to 9.
- **Sample record.** `{"example":"SIM-1-66354","seat":"held","tool_calls":6,"authorized":true}`
- **Evaluation.** seat exception · `seat = held`. Review held records before releasing tool trace review.
- **FinOps.** `twin` · Simulation draws / request × 4. 1,500,000 monthly units × $4.00 per million + $6.00 fixed = $12.00.
- **Monitoring.** `evaluate` · Quality evaluation p95 for tool trace review · Alert above 990 ms.
- **Acceptance exercise.** Expire a seat after confirmation. Expect a failed booking state, a clear explanation and no duplicate charge.
- **Business target.** Every simulated ticket change follows a valid fare check and explicit confirmation.

### 077 Cell site service observability

[Studio](http://localhost:3000/#/studio/tower-observability) · [Brief](http://localhost:3000/#/studio/tower-observability/brief) · [Walkthrough](http://localhost:3000/#/studio/tower-observability/build) · [Data](http://localhost:3000/#/lab/tower-observability/data) · [Evals](http://localhost:3000/#/lab/tower-observability/evals) · [Observability](http://localhost:3000/#/lab/tower-observability/observe) · [FinOps](http://localhost:3000/#/lab/tower-observability/cost) · [Back to index](#scenario-index)

Distinguish genuine mobile network degradation from instrumentation gaps before dispatching technicians.

**Azure · XGBoost · Intermediate**

3,600 daily users or producers × 96 requests each. The design uses 6 service replicas and 3 quota units. Modeled peak demand reaches 36.00 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $1,505.21 | $3,900.00 | 56.67 ms | 700 ms | `app` · 60.0% |

**Critical path**

`client` → `gateway` → `identity` → `stream` → `queue` → `data` → `feature` → `app` → `model` → `guard` → `monitor`

<details>
<summary>Directed flow and component estimates · 12 components · 12 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 3,600 / day | Start | 5.5% | $0.00 | 4.53 |
| `gateway` | Admission control | API Management | `client` | 12.0% | $66.10 | 2.28 |
| `identity` | Identity | Microsoft Entra ID | `gateway` | 8.0% | $18.60 | 1.82 |
| `stream` | Ordered event log | Stream Analytics | `identity` | 7.5% | $71.47 | 1.28 |
| `queue` | Durable work queue | Service Bus | `stream` | 3.8% | $10.15 | 0.60 |
| `data` | Tower health counters | Azure ML | `queue` | 33.3% | $232.94 | 3.15 |
| `feature` | Feature service | Azure ML | `data` | 5.0% | $30.44 | 0.90 |
| `app` | Scoring service | Container Apps | `feature` | 60.0% | $504.00 | 6.04 |
| `model` | ML endpoint | XGBoost | `app` | 50.0% | $248.83 | 30.80 |
| `guard` | Guardrails | Content Safety | `model` | 27.3% | $186.62 | 4.36 |
| `notify` | Operations alert | Event Grid | `model` | 5.5% | $12.22 | 0.60 |
| `monitor` | Monitoring | Azure Monitor | `guard`, `notify` | 10.9% | $123.84 | 0.91 |

</details>

- **Synthetic inputs.** `sector` takes `north`, `east`, `west`. `handover_pct` ranges from 65 to 100.
- **Sample record.** `{"example":"SIM-1-64837","sector":"west","handover_pct":86,"authorized":true}`
- **Evaluation.** Low handover pct · `handover_pct ≤ 68`. Check handover pct against tower health counters before accepting degradation alert.
- **FinOps.** `stream` · Stream events / request × 2. 20,736,000 monthly units × $2.00 per million + $30.00 fixed = $71.47.
- **Monitoring.** `stream` · Ordered event log p95 for degradation alert · Alert above 105 ms.
- **Acceptance exercise.** Stop one collector while neighboring sites stay healthy. Raise a telemetry incident without dispatching field crews.
- **Business target.** Detect 95% of simulated service degradations within two collection intervals.

### 078 Solar forecast drift monitoring

[Studio](http://localhost:3000/#/studio/solar-drift) · [Brief](http://localhost:3000/#/studio/solar-drift/brief) · [Walkthrough](http://localhost:3000/#/studio/solar-drift/build) · [Data](http://localhost:3000/#/lab/solar-drift/data) · [Evals](http://localhost:3000/#/lab/solar-drift/evals) · [Observability](http://localhost:3000/#/lab/solar-drift/observe) · [FinOps](http://localhost:3000/#/lab/solar-drift/cost) · [Back to index](#scenario-index)

Identify when a generation forecast has become unreliable across installations with different climates and panel ages.

**Azure · XGBoost · Intermediate**

1,900 daily users or producers × 48 requests each. The design uses 2 service replicas and 1 quota unit. Modeled peak demand reaches 9.50 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $534.98 | $2,300.00 | 58.23 ms | 700 ms | `app` · 47.5% |

**Critical path**

`client` → `gateway` → `identity` → `stream` → `queue` → `data` → `feature` → `app` → `model` → `forecast` → `evaluate` → `guard` → `monitor`

<details>
<summary>Directed flow and component estimates · 15 components · 18 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 1,900 / day | Start | 4.3% | $0.00 | 4.52 |
| `gateway` | Admission control | API Management | `client` | 9.5% | $43.21 | 2.27 |
| `identity` | Identity | Microsoft Entra ID | `gateway` | 6.3% | $16.90 | 1.81 |
| `stream` | Event windows | Stream Analytics | `identity` | 3.0% | $15.47 | 0.90 |
| `queue` | Durable work queue | Service Bus | `stream` | 3.0% | $3.09 | 0.60 |
| `data` | Solar production meters | Azure ML | `queue` | 26.4% | $71.89 | 3.11 |
| `feature` | Windowed features | Azure ML | `data` | 4.0% | $9.28 | 0.90 |
| `training` | Training pipeline | Azure ML | `feature` | 0.1% | $20.49 | 0.42 |
| `app` | Scoring service | Container Apps | `feature` | 47.5% | $168.00 | 5.73 |
| `model` | ML endpoint | XGBoost | `app`, `training` | 39.6% | $65.66 | 29.83 |
| `forecast` | Forecast intervals | Azure ML | `model`, `feature` | 5.9% | $16.21 | 1.66 |
| `evaluate` | Quality evaluation | AI Foundry | `forecast`, `data` | 5.9% | $14.21 | 1.66 |
| `guard` | Guardrails | Content Safety | `evaluate` | 21.6% | $49.25 | 4.32 |
| `notify` | Operations alert | Event Grid | `evaluate` | 4.3% | $3.64 | 0.60 |
| `monitor` | Monitoring | Azure Monitor | `guard`, `notify` | 8.6% | $37.68 | 0.91 |

</details>

- **Synthetic inputs.** `weather` takes `clear`, `cloudy`, `rain`. `forecast_kw` ranges from 3 to 620.
- **Sample record.** `{"example":"SIM-1-10112","weather":"cloudy","forecast_kw":251,"authorized":true}`
- **Evaluation.** High forecast kw · `forecast_kw ≥ 559`. Check forecast kw against solar production meters before accepting drift assessment.
- **FinOps.** `training` · Amortized training jobs / request × 0.02. 54,720 monthly units × $9.00 per million + $20.00 fixed = $20.49.
- **Monitoring.** `stream` · Event windows p95 for drift assessment · Alert above 105 ms.
- **Acceptance exercise.** Reduce production for one equipment type across otherwise similar sites. Separate persistent bias from a weather event.
- **Business target.** Identify persistent regional error increases within three daily evaluation windows.

### 079 Distributed AI request tracing

[Studio](http://localhost:3000/#/studio/traces) · [Brief](http://localhost:3000/#/studio/traces/brief) · [Walkthrough](http://localhost:3000/#/studio/traces/build) · [Data](http://localhost:3000/#/lab/traces/data) · [Evals](http://localhost:3000/#/lab/traces/evals) · [Observability](http://localhost:3000/#/lab/traces/observe) · [FinOps](http://localhost:3000/#/lab/traces/cost) · [Back to index](#scenario-index)

Locate latency regressions across retrieval, inference and tool calls in a shared assistant without retaining prompt bodies.

**Azure · GPT-4o mini · Advanced**

7,000 daily users or producers × 18 requests each. The design uses 3 service replicas and 2 quota units. Modeled peak demand reaches 17.50 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $1,372.01 | $6,200.00 | 662.29 ms | 1,500 ms | `data` · 64.8% |

**Critical path**

`client` → `gateway` → `identity` → `ingest` → `queue` → `data` → `embed` → `vector` → `search` → `rules` → `app` → `tool` → `router` → `model` → `guard` → `monitor`

<details>
<summary>Directed flow and component estimates · 18 components · 22 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Conversation | 7,000 / day | Start | 5.3% | $0.00 | 30.17 |
| `gateway` | Admission control | API Management | `client` | 11.7% | $46.34 | 15.20 |
| `identity` | Identity | Microsoft Entra ID | `gateway` | 7.8% | $22.00 | 12.10 |
| `ingest` | Source connectors | Event Hubs | `identity` | 4.9% | $9.78 | 3.02 |
| `queue` | Durable work queue | Service Bus | `ingest` | 3.6% | $4.51 | 4.02 |
| `data` | Redacted trace spans | Azure Storage | `queue` | 64.8% | $135.48 | 47.37 |
| `embed` | Embedding encoder | Azure OpenAI | `data` | 6.5% | $27.12 | 15.10 |
| `vector` | Vector store | AI Search | `embed` | 4.9% | $21.45 | 9.05 |
| `index` | Field index | AI Search | `data` | 5.8% | $15.80 | 6.04 |
| `search` | Hybrid search | AI Search | `vector`, `index` | 5.8% | $16.56 | 8.05 |
| `rules` | Policy checks | Functions | `search`, `identity` | 3.6% | $5.27 | 2.01 |
| `app` | Task planner | Container Apps | `rules`, `identity` | 58.3% | $252.00 | 39.90 |
| `tool` | Read-only tools | Logic Apps | `app`, `data` | 14.6% | $25.66 | 23.01 |
| `router` | Model selection | API Management | `tool` | 4.2% | $9.78 | 3.01 |
| `model` | LLM inference | GPT-4o mini | `router` | 37.2% | $652.05 | 415.21 |
| `guard` | Guardrails | Content Safety | `model` | 26.5% | $68.04 | 29.01 |
| `notify` | Operations alert | Event Grid | `model` | 5.3% | $5.27 | 4.02 |
| `monitor` | Monitoring | Azure Monitor | `guard`, `notify` | 10.6% | $54.90 | 6.07 |

</details>

- **Synthetic inputs.** `span` takes `retrieve`, `infer`, `tool`. `duration_ms` ranges from 5 to 2,600.
- **Sample record.** `{"example":"SIM-1-85122","span":"infer","duration_ms":1427,"authorized":true}`
- **Evaluation.** High duration ms · `duration_ms ≥ 2341`. Check duration ms against redacted trace spans before accepting latency breakdown.
- **FinOps.** `tool` · External tool calls / request × 2. 7,560,000 monthly units × $2.60 per million + $6.00 fixed = $25.66.
- **Monitoring.** `queue` · Durable work queue p95 for latency breakdown · Alert above 180 ms.
- **Acceptance exercise.** Add a slow retriever and a retried model request. Preserve their parent trace and keep synthetic private strings out of logs.
- **Business target.** Correlate at least 99% of sampled requests from gateway to final response.

### 080 Port arrival feed monitoring

[Studio](http://localhost:3000/#/studio/port-observability) · [Brief](http://localhost:3000/#/studio/port-observability/brief) · [Walkthrough](http://localhost:3000/#/studio/port-observability/build) · [Data](http://localhost:3000/#/lab/port-observability/data) · [Evals](http://localhost:3000/#/lab/port-observability/evals) · [Observability](http://localhost:3000/#/lab/port-observability/observe) · [FinOps](http://localhost:3000/#/lab/port-observability/cost) · [Back to index](#scenario-index)

Detect stale ship arrival predictions before outdated data reaches berth and truck scheduling teams.

**Azure · GPT-4o mini · Foundation**

850 daily users or producers × 48 requests each. The design uses 1 service replica and 1 quota unit. Modeled peak demand reaches 5.67 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $454.19 | $2,600.00 | 599.89 ms | 1,800 ms | `data` · 63.0% |

**Critical path**

`client` → `gateway` → `identity` → `stream` → `ingest` → `data` → `rules` → `app` → `router` → `model` → `guard` → `monitor`

<details>
<summary>Directed flow and component estimates · 13 components · 14 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 850 / day | Start | 5.2% | $0.00 | 30.16 |
| `gateway` | API gateway | API Management | `client` | 11.3% | $38.67 | 15.19 |
| `identity` | Identity | Microsoft Entra ID | `gateway` | 7.6% | $15.85 | 12.10 |
| `stream` | Event windows | Stream Analytics | `identity` | 7.1% | $9.90 | 8.55 |
| `ingest` | Source connectors | Event Hubs | `stream` | 4.7% | $3.22 | 3.01 |
| `data` | Vessel event feeds | Azure Storage | `ingest` | 63.0% | $44.58 | 46.80 |
| `rules` | Policy checks | Functions | `data`, `identity` | 3.5% | $1.73 | 2.01 |
| `app` | Control service | Container Apps | `rules` | 56.7% | $84.00 | 39.58 |
| `router` | Model selection | API Management | `app` | 4.0% | $3.22 | 3.01 |
| `model` | LLM inference | GPT-4o mini | `router` | 24.1% | $211.14 | 404.44 |
| `guard` | Guardrails | Content Safety | `model` | 25.8% | $22.03 | 28.97 |
| `notify` | Operations alert | Event Grid | `model` | 5.2% | $1.73 | 4.02 |
| `monitor` | Monitoring | Azure Monitor | `guard`, `notify` | 10.3% | $18.12 | 6.07 |

</details>

- **Synthetic inputs.** `terminal` takes `coastal`, `river`, `cargo`. `feed_lag_sec` ranges from 5 to 1,100.
- **Sample record.** `{"example":"SIM-1-29564","terminal":"coastal","feed_lag_sec":735,"authorized":true}`
- **Evaluation.** High feed lag sec · `feed_lag_sec ≥ 991`. Check feed lag sec against vessel event feeds before accepting freshness alert.
- **FinOps.** `stream` · Stream events / request × 2. 2,448,000 monthly units × $2.00 per million + $5.00 fixed = $9.90.
- **Monitoring.** `stream` · Event windows p95 for freshness alert · Alert above 270 ms.
- **Acceptance exercise.** Freeze updates at one berth while other terminals report normally. Mark only affected arrival estimates as stale.
- **Business target.** Flag all missing critical vessel updates within ten minutes in replay.

### 081 Broadcast subtitle quality watch

[Studio](http://localhost:3000/#/studio/subtitle-quality) · [Brief](http://localhost:3000/#/studio/subtitle-quality/brief) · [Walkthrough](http://localhost:3000/#/studio/subtitle-quality/build) · [Data](http://localhost:3000/#/lab/subtitle-quality/data) · [Evals](http://localhost:3000/#/lab/subtitle-quality/evals) · [Observability](http://localhost:3000/#/lab/subtitle-quality/observe) · [FinOps](http://localhost:3000/#/lab/subtitle-quality/cost) · [Back to index](#scenario-index)

Detect missing captions and increasing audio alignment errors across live regional broadcast feeds.

**Azure · GPT-4o mini · Intermediate**

320 daily users or producers × 140 requests each. The design uses 1 service replica and 2 quota units. Modeled peak demand reaches 6.22 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $887.24 | $4,400.00 | 833.56 ms | 1,900 ms | `data` · 69.1% |

**Critical path**

`client` → `gateway` → `identity` → `stream` → `ingest` → `transcribe` → `transform` → `data` → `app` → `model` → `evaluate` → `guard` → `monitor`

<details>
<summary>Directed flow and component estimates · 14 components · 15 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 320 / day | Start | 5.7% | $0.00 | 30.18 |
| `gateway` | API gateway | API Management | `client` | 12.4% | $39.03 | 15.21 |
| `identity` | Identity | Microsoft Entra ID | `gateway` | 8.3% | $15.32 | 12.11 |
| `stream` | Ordered event log | Stream Analytics | `identity` | 3.9% | $7.69 | 6.02 |
| `ingest` | Media intake | Event Hubs | `stream` | 5.2% | $3.34 | 3.02 |
| `transcribe` | Speech recognition | AI Speech | `ingest` | 20.7% | $38.26 | 44.43 |
| `transform` | Time alignment | Data Factory | `transcribe` | 6.2% | $4.61 | 7.05 |
| `data` | Caption timing events | Azure Storage | `transform` | 69.1% | $46.50 | 48.96 |
| `app` | Workflow | Container Apps | `data` | 62.2% | $84.00 | 40.76 |
| `model` | LLM inference | GPT-4o mini | `app` | 39.5% | $596.74 | 579.53 |
| `evaluate` | Quality evaluation | AI Foundry | `model`, `data` | 7.8% | $7.03 | 11.09 |
| `guard` | Guardrails | Content Safety | `evaluate` | 28.3% | $24.19 | 29.10 |
| `notify` | Operations alert | Event Grid | `evaluate` | 5.7% | $1.81 | 4.02 |
| `monitor` | Monitoring | Azure Monitor | `guard`, `notify` | 11.3% | $18.72 | 6.08 |

</details>

- **Synthetic inputs.** `feed` takes `live`, `replay`, `regional`. `offset_ms` ranges from -500 to 2,500.
- **Sample record.** `{"example":"SIM-1-85973","feed":"regional","offset_ms":1934,"authorized":true}`
- **Evaluation.** High offset ms · `offset_ms ≥ 2200`. Check offset ms against caption timing events before accepting caption health report.
- **FinOps.** `transcribe` · Speech segments / request × 3. 4,032,000 monthly units × $8.00 per million + $6.00 fixed = $38.26.
- **Monitoring.** `stream` · Ordered event log p95 for caption health report · Alert above 285 ms.
- **Acceptance exercise.** Switch encoders mid-program and remove one caption segment. Reestablish clock alignment and flag the real omission.
- **Business target.** At least 99% of monitored spoken segments have captions within the allowed timing window.

### 082 Hospital operations queue health

[Studio](http://localhost:3000/#/studio/hospital-queues) · [Brief](http://localhost:3000/#/studio/hospital-queues/brief) · [Walkthrough](http://localhost:3000/#/studio/hospital-queues/build) · [Data](http://localhost:3000/#/lab/hospital-queues/data) · [Evals](http://localhost:3000/#/lab/hospital-queues/evals) · [Observability](http://localhost:3000/#/lab/hospital-queues/observe) · [FinOps](http://localhost:3000/#/lab/hospital-queues/cost) · [Back to index](#scenario-index)

Monitor delays in administrative referral routing while protecting patient identifiers and preserving manual intake.

**Azure · GPT-4o mini · Intermediate**

1,700 daily users or producers × 20 requests each. The design uses 1 service replica and 1 quota unit. Modeled peak demand reaches 4.72 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $411.79 | $2,900.00 | 608.37 ms | 1,700 ms | `data` · 52.5% |

**Critical path**

`client` → `gateway` → `identity` → `ingest` → `queue` → `redact` → `data` → `rules` → `app` → `router` → `model` → `guard` → `approval` → `audit` → `monitor`

<details>
<summary>Directed flow and component estimates · 16 components · 20 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 1,700 / day | Start | 4.3% | $0.00 | 30.13 |
| `gateway` | API gateway | API Management | `client` | 9.4% | $38.06 | 15.16 |
| `identity` | Purpose & access | Microsoft Entra ID | `gateway` | 6.3% | $16.70 | 12.08 |
| `ingest` | Source connectors | Event Hubs | `identity` | 3.9% | $3.02 | 3.01 |
| `queue` | Durable work queue | Service Bus | `ingest` | 5.9% | $1.82 | 5.69 |
| `redact` | Sensitive data filter | AI Language | `queue` | 5.2% | $5.06 | 7.04 |
| `data` | Referral event metadata | Azure Storage | `redact` | 52.5% | $41.32 | 44.42 |
| `rules` | Policy checks | Functions | `data`, `identity` | 3.0% | $1.61 | 2.01 |
| `app` | Control service | Container Apps | `rules`, `identity` | 47.2% | $84.00 | 38.13 |
| `router` | Model selection | API Management | `app` | 3.4% | $3.02 | 3.01 |
| `model` | LLM inference | GPT-4o mini | `router` | 20.1% | $175.95 | 401.84 |
| `guard` | Guardrails | Content Safety | `model` | 21.5% | $18.36 | 28.77 |
| `approval` | Human approval | Logic Apps | `guard`, `identity` | 2.1% | $2.34 | 8.02 |
| `notify` | Operations alert | Event Grid | `model` | 4.3% | $1.61 | 4.02 |
| `audit` | Audit trail | Blob Storage | `approval`, `identity` | 3.0% | $1.82 | 3.01 |
| `monitor` | Monitoring | Azure Monitor | `audit`, `notify` | 8.6% | $17.10 | 6.06 |

</details>

- **Synthetic inputs.** `state` takes `queued`, `routed`, `retry`. `wait_minutes` ranges from 1 to 860.
- **Sample record.** `{"example":"SIM-1-41078","state":"routed","wait_minutes":640,"authorized":true}`
- **Evaluation.** state exception · `state = retry`. Review retry records before releasing backlog warning.
- **FinOps.** `queue` · Enqueue and dequeue / request × 2. 2,040,000 monthly units × $0.40 per million + $1.00 fixed = $1.82.
- **Monitoring.** `queue` · Durable work queue p95 for backlog warning · Alert above 204 ms.
- **Acceptance exercise.** Retry an overdue referral twice. Preserve its original arrival time and show one unresolved item to authorized staff.
- **Business target.** Every unresolved referral older than its administrative deadline appears on the review list.

### 083 Research metadata harmonization

[Studio](http://localhost:3000/#/studio/research-catalog) · [Brief](http://localhost:3000/#/studio/research-catalog/brief) · [Walkthrough](http://localhost:3000/#/studio/research-catalog/build) · [Data](http://localhost:3000/#/lab/research-catalog/data) · [Evals](http://localhost:3000/#/lab/research-catalog/evals) · [Observability](http://localhost:3000/#/lab/research-catalog/observe) · [FinOps](http://localhost:3000/#/lab/research-catalog/cost) · [Back to index](#scenario-index)

Help research librarians reconcile dataset descriptions across partner catalogs while respecting usage restrictions.

**Azure · GPT-4o mini · Intermediate**

650 daily users or producers × 10 requests each. The design uses 1 service replica and 1 quota unit. Modeled peak demand reaches 1.35 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $272.36 | $1,900.00 | 879.88 ms | 3,100 ms | `app` · 13.5% |

**Critical path**

`client` → `gateway` → `identity` → `batch` → `redact` → `data` → `embed` → `vector` → `search` → `rerank` → `app` → `model` → `reconcile` → `guard` → `audit` → `monitor`

<details>
<summary>Directed flow and component estimates · 18 components · 21 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 650 / day | Start | 1.2% | $0.00 | 30.04 |
| `gateway` | API gateway | API Management | `client` | 2.7% | $35.59 | 15.04 |
| `identity` | Purpose & access | Microsoft Entra ID | `gateway` | 1.8% | $15.65 | 12.02 |
| `cache` | Scoped cache | Azure Redis | `identity` | 2.1% | $14.39 | 4.01 |
| `batch` | Job scheduler | Azure Batch | `identity` | 0.9% | $3.22 | 7.01 |
| `redact` | Sensitive data filter | AI Language | `batch` | 1.5% | $2.59 | 7.01 |
| `data` | Dataset metadata | Azure AI Search | `redact` | 12.0% | $27.50 | 40.55 |
| `embed` | Embedding encoder | Azure OpenAI | `data` | 1.2% | $4.62 | 15.02 |
| `vector` | Vector store | AI Search | `embed` | 0.9% | $4.39 | 9.01 |
| `index` | Field index | AI Search | `data` | 1.1% | $3.28 | 6.01 |
| `search` | Hybrid search | AI Search | `vector`, `index` | 1.1% | $3.31 | 8.01 |
| `rerank` | Candidate ranking | AI Search | `search` | 1.1% | $3.47 | 12.01 |
| `app` | Query orchestration | Container Apps | `rerank`, `cache` | 13.5% | $84.00 | 35.55 |
| `model` | LLM inference | GPT-4o mini | `app` | 7.8% | $50.54 | 645.41 |
| `reconcile` | Result reconciliation | Data Factory | `model`, `data` | 1.1% | $2.16 | 6.01 |
| `guard` | Guardrails | Content Safety | `reconcile` | 6.2% | $3.51 | 28.18 |
| `audit` | Audit trail | Blob Storage | `guard`, `identity` | 0.8% | $1.16 | 3.00 |
| `monitor` | Monitoring | Azure Monitor | `audit` | 2.5% | $12.98 | 6.02 |

</details>

- **Synthetic inputs.** `license` takes `open`, `restricted`, `partner`. `mapped_fields` ranges from 2 to 60.
- **Sample record.** `{"example":"SIM-1-88089","license":"open","mapped_fields":25,"authorized":true}`
- **Evaluation.** license exception · `license = open`. Review open records before releasing catalog crosswalk.
- **FinOps.** `vector` · Vector queries / request × 1. 156,000 monthly units × $2.50 per million + $4.00 fixed = $4.39.
- **Monitoring.** `vector` · Vector store p95 for catalog crosswalk · Alert above 496 ms.
- **Acceptance exercise.** Map two similarly named fields with different units and license restrictions. Require explicit conversion and separate rights checks.
- **Business target.** At least 98% agreement with librarian-reviewed field mappings.

### 084 Cold-chain shipment records

[Studio](http://localhost:3000/#/studio/distribution-quality) · [Brief](http://localhost:3000/#/studio/distribution-quality/brief) · [Walkthrough](http://localhost:3000/#/studio/distribution-quality/build) · [Data](http://localhost:3000/#/lab/distribution-quality/data) · [Evals](http://localhost:3000/#/lab/distribution-quality/evals) · [Observability](http://localhost:3000/#/lab/distribution-quality/observe) · [FinOps](http://localhost:3000/#/lab/distribution-quality/cost) · [Back to index](#scenario-index)

Prepare auditable temperature histories for quality teams reviewing shipment conditions across multiple carriers.

**Azure · GPT-4o mini · Intermediate**

1,900 daily users or producers × 48 requests each. The design uses 3 service replicas and 1 quota unit. Modeled peak demand reaches 12.67 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $1,115.93 | $4,700.00 | 669.75 ms | 1,800 ms | `model` · 53.8% |

**Critical path**

`client` → `gateway` → `identity` → `stream` → `queue` → `redact` → `data` → `index` → `enrich` → `rules` → `app` → `router` → `model` → `evaluate` → `guard` → `archive` → `audit` → `monitor`

<details>
<summary>Directed flow and component estimates · 18 components · 22 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 1,900 / day | Start | 3.8% | $0.00 | 30.12 |
| `gateway` | Admission control | API Management | `client` | 8.4% | $43.21 | 15.14 |
| `identity` | Purpose & access | Microsoft Entra ID | `gateway` | 5.6% | $16.90 | 12.07 |
| `stream` | Ordered event log | Stream Analytics | `identity` | 2.6% | $20.47 | 6.02 |
| `queue` | Durable work queue | Service Bus | `stream` | 2.6% | $4.09 | 4.01 |
| `redact` | Sensitive data filter | AI Language | `queue` | 4.7% | $14.21 | 7.03 |
| `data` | Shipment sensor logs | Azure Storage | `redact` | 46.9% | $118.78 | 43.53 |
| `index` | Field index | AI Search | `data` | 4.2% | $13.92 | 6.03 |
| `enrich` | Live context | Functions | `index`, `identity` | 4.2% | $9.83 | 8.04 |
| `rules` | Policy checks | Functions | `enrich`, `identity` | 2.6% | $4.64 | 2.01 |
| `app` | Control service | Container Apps | `rules` | 42.2% | $252.00 | 37.56 |
| `router` | Model selection | API Management | `app` | 3.0% | $8.74 | 3.01 |
| `model` | LLM inference | GPT-4o mini | `router` | 53.8% | $471.96 | 437.71 |
| `evaluate` | Quality evaluation | AI Foundry | `model`, `data` | 10.6% | $25.42 | 15.74 |
| `guard` | Guardrails | Content Safety | `evaluate` | 19.2% | $49.25 | 28.67 |
| `archive` | Revision archive | Blob Archive | `guard`, `data` | 3.5% | $7.64 | 4.01 |
| `audit` | Audit trail | Blob Storage | `archive`, `identity` | 2.6% | $5.19 | 3.01 |
| `monitor` | Monitoring | Azure Monitor | `audit` | 7.7% | $49.68 | 6.05 |

</details>

- **Synthetic inputs.** `handoff` takes `depot`, `transit`, `arrival`. `reading_c` ranges from 1 to 12.
- **Sample record.** `{"example":"SIM-1-07965","handoff":"arrival","reading_c":10,"authorized":true}`
- **Evaluation.** High reading c · `reading_c ≥ 11`. Check reading c against shipment sensor logs before accepting chain of custody.
- **FinOps.** `evaluate` · Quality checks / request × 2. 5,472,000 monthly units × $3.00 per million + $9.00 fixed = $25.42.
- **Monitoring.** `queue` · Durable work queue p95 for chain of custody · Alert above 216 ms.
- **Acceptance exercise.** Mix Fahrenheit readings with Celsius data and a missing hour. Preserve originals, convert units and flag the unobserved interval.
- **Business target.** Every gap or out-of-range interval appears in the shipment evidence packet.

### 085 Marketplace product deduplication

[Studio](http://localhost:3000/#/studio/catalog-merge) · [Brief](http://localhost:3000/#/studio/catalog-merge/brief) · [Walkthrough](http://localhost:3000/#/studio/catalog-merge/build) · [Data](http://localhost:3000/#/lab/catalog-merge/data) · [Evals](http://localhost:3000/#/lab/catalog-merge/evals) · [Observability](http://localhost:3000/#/lab/catalog-merge/observe) · [FinOps](http://localhost:3000/#/lab/catalog-merge/cost) · [Back to index](#scenario-index)

Identify duplicate seller listings by combining product photos and structured descriptions without merging distinct pack sizes.

**Azure · GPT-4o mini · Advanced**

4,500 daily users or producers × 14 requests each. The design uses 2 service replicas and 2 quota units. Modeled peak demand reaches 8.75 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $1,254.54 | $5,800.00 | 821.78 ms | 3,100 ms | `model` · 55.6% |

**Critical path**

`client` → `gateway` → `identity` → `ingest` → `transform` → `data` → `embed` → `app` → `model` → `reconcile` → `guard` → `delivery` → `monitor`

<details>
<summary>Directed flow and component estimates · 13 components · 13 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 4,500 / day | Start | 4.0% | $0.00 | 30.12 |
| `gateway` | API gateway | API Management | `client` | 8.8% | $40.67 | 15.14 |
| `identity` | Identity | Microsoft Entra ID | `gateway` | 5.8% | $19.50 | 12.07 |
| `ingest` | Media intake | Event Hubs | `identity` | 3.6% | $5.89 | 3.01 |
| `transform` | Frame processing | Data Factory | `ingest` | 4.4% | $8.27 | 7.03 |
| `data` | Seller listings | Azure Storage | `transform` | 48.6% | $80.24 | 43.78 |
| `embed` | Embedding encoder | Azure OpenAI | `data` | 4.9% | $15.56 | 15.08 |
| `app` | Workflow | Container Apps | `embed` | 43.8% | $168.00 | 37.72 |
| `model` | LLM inference | GPT-4o mini | `app` | 55.6% | $839.16 | 612.02 |
| `reconcile` | Result reconciliation | Data Factory | `model`, `data` | 4.4% | $5.89 | 6.03 |
| `guard` | Guardrails | Content Safety | `reconcile` | 19.9% | $34.02 | 28.70 |
| `delivery` | Candidate merges | Event Grid | `guard` | 3.6% | $3.89 | 5.02 |
| `monitor` | Monitoring | Azure Monitor | `delivery` | 8.0% | $33.45 | 6.05 |

</details>

- **Synthetic inputs.** `unit` takes `box`, `pack`, `case`. `pack_size` ranges from 1 to 24.
- **Sample record.** `{"example":"SIM-1-12005","unit":"pack","pack_size":10,"authorized":true}`
- **Evaluation.** High pack size · `pack_size ≥ 22`. Check pack size against seller listings before accepting candidate merges.
- **FinOps.** `transform` · Transform passes / request × 1. 1,890,000 monthly units × $1.20 per million + $6.00 fixed = $8.27.
- **Monitoring.** `transform` · Frame processing p95 for candidate merges · Alert above 465 ms.
- **Acceptance exercise.** Present a single item and a six-pack with the same image. Keep separate variants and link them to a common product family.
- **Business target.** At least 99.5% precision on reviewer-confirmed listing merges.

### 086 Rail event reconciliation

[Studio](http://localhost:3000/#/studio/train-events) · [Brief](http://localhost:3000/#/studio/train-events/brief) · [Walkthrough](http://localhost:3000/#/studio/train-events/build) · [Data](http://localhost:3000/#/lab/train-events/data) · [Evals](http://localhost:3000/#/lab/train-events/evals) · [Observability](http://localhost:3000/#/lab/train-events/observe) · [FinOps](http://localhost:3000/#/lab/train-events/cost) · [Back to index](#scenario-index)

Maintain a reliable passenger information feed when station reports arrive late, repeatedly or out of sequence.

**Azure · GPT-4o mini · Intermediate**

800 daily users or producers × 150 requests each. The design uses 3 service replicas and 2 quota units. Modeled peak demand reaches 16.67 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $1,257.20 | $5,900.00 | 610.34 ms | 1,400 ms | `data` · 61.7% |

**Critical path**

`client` → `gateway` → `stream` → `ingest` → `queue` → `data` → `rules` → `app` → `router` → `model` → `reconcile` → `guard` → `notify` → `monitor`

<details>
<summary>Directed flow and component estimates · 15 components · 18 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 800 / day | Start | 5.1% | $0.00 | 30.16 |
| `gateway` | Admission control | API Management | `client` | 11.1% | $45.80 | 15.19 |
| `batch` | Job scheduler | Azure Batch | `gateway` | 4.6% | $14.04 | 7.03 |
| `stream` | Ordered event log | Stream Analytics | `gateway` | 6.9% | $29.40 | 8.55 |
| `ingest` | Source connectors | Event Hubs | `stream` | 4.6% | $9.60 | 3.01 |
| `queue` | Durable work queue | Service Bus | `ingest`, `batch` | 3.5% | $4.44 | 4.01 |
| `data` | Station event stream | Azure Storage | `queue` | 61.7% | $132.60 | 46.45 |
| `rules` | Policy checks | Functions | `data`, `gateway` | 3.5% | $5.16 | 2.01 |
| `app` | Control service | Container Apps | `rules` | 55.6% | $252.00 | 39.38 |
| `router` | Model selection | API Management | `app` | 4.0% | $9.60 | 3.01 |
| `model` | LLM inference | GPT-4o mini | `router` | 35.4% | $621.00 | 413.50 |
| `reconcile` | Result reconciliation | Data Factory | `model`, `data` | 5.6% | $9.60 | 6.04 |
| `guard` | Guardrails | Content Safety | `reconcile` | 25.3% | $64.80 | 28.95 |
| `notify` | Notification | Event Grid | `guard` | 5.1% | $5.16 | 4.02 |
| `monitor` | Monitoring | Azure Monitor | `guard`, `notify` | 10.1% | $54.00 | 6.07 |

</details>

- **Synthetic inputs.** `event` takes `arrival`, `departure`, `delay`. `sequence_no` ranges from 1 to 480.
- **Sample record.** `{"example":"SIM-1-37370","event":"departure","sequence_no":418,"authorized":true}`
- **Evaluation.** High sequence no · `sequence_no ≥ 433`. Check sequence no against station event stream before accepting reconciled timetable.
- **FinOps.** `stream` · Stream events / request × 2. 7,200,000 monthly units × $2.00 per million + $15.00 fixed = $29.40.
- **Monitoring.** `queue` · Durable work queue p95 for reconciled timetable · Alert above 168 ms.
- **Acceptance exercise.** Resend a departure across midnight with the same train number. Preserve the correct service date and one event per departure.
- **Business target.** Zero duplicate departures and under 30 seconds of display lag for valid updates.

### 087 Property records indexing

[Studio](http://localhost:3000/#/studio/property-index) · [Brief](http://localhost:3000/#/studio/property-index/brief) · [Walkthrough](http://localhost:3000/#/studio/property-index/build) · [Data](http://localhost:3000/#/lab/property-index/data) · [Evals](http://localhost:3000/#/lab/property-index/evals) · [Observability](http://localhost:3000/#/lab/property-index/observe) · [FinOps](http://localhost:3000/#/lab/property-index/cost) · [Back to index](#scenario-index)

Organize scanned maintenance records and building plans for property managers who need the latest approved revision.

**Azure · GPT-4o mini · Foundation**

700 daily users or producers × 12 requests each. The design uses 1 service replica and 1 quota unit. Modeled peak demand reaches 1.17 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $324.15 | $2,300.00 | 805.86 ms | 4,500 ms | `model` · 14.8% |

**Critical path**

`client` → `gateway` → `identity` → `ingest` → `ocr` → `transform` → `data` → `index` → `search` → `enrich` → `app` → `model` → `rules` → `guard` → `approval` → `delivery` → `archive` → `monitor`

<details>
<summary>Directed flow and component estimates · 18 components · 20 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 700 / day | Start | 1.1% | $0.00 | 30.03 |
| `gateway` | API gateway | API Management | `client` | 2.3% | $35.76 | 15.04 |
| `identity` | Identity | Microsoft Entra ID | `gateway` | 1.6% | $15.70 | 12.02 |
| `ingest` | Media intake | Event Hubs | `identity` | 1.0% | $2.25 | 3.00 |
| `ocr` | Layout & OCR | Document Intel | `ingest` | 2.6% | $8.54 | 34.03 |
| `transform` | Normalize fields | Data Factory | `ocr` | 1.2% | $3.30 | 7.01 |
| `data` | Plans and work orders | Azure Storage | `transform` | 13.0% | $29.03 | 40.60 |
| `index` | Field index | AI Search | `data` | 1.2% | $3.45 | 6.01 |
| `search` | Source search | AI Search | `index` | 1.2% | $3.50 | 8.01 |
| `enrich` | Live context | Functions | `search`, `identity` | 1.2% | $2.35 | 8.01 |
| `app` | Workflow | Container Apps | `enrich` | 11.7% | $84.00 | 35.46 |
| `model` | LLM inference | GPT-4o mini | `app` | 14.8% | $111.89 | 553.46 |
| `rules` | Output rules | Functions | `model` | 0.7% | $1.15 | 2.00 |
| `guard` | Guardrails | Content Safety | `rules` | 5.3% | $4.54 | 28.16 |
| `approval` | Human approval | Logic Apps | `guard`, `identity` | 0.2% | $2.03 | 8.00 |
| `delivery` | Building record index | Event Grid | `approval` | 1.0% | $1.25 | 5.00 |
| `archive` | Revision archive | Blob Archive | `delivery`, `data` | 1.0% | $2.15 | 4.00 |
| `monitor` | Monitoring | Azure Monitor | `archive` | 2.1% | $13.26 | 6.01 |

</details>

- **Synthetic inputs.** `drawing` takes `floor`, `site`, `elevation`. `revision_no` ranges from 1 to 27.
- **Sample record.** `{"example":"SIM-1-96020","drawing":"floor","revision_no":9,"authorized":true}`
- **Evaluation.** High revision no · `revision_no ≥ 25`. Check revision no against plans and work orders before accepting building record index.
- **FinOps.** `ocr` · Scanned pages / request × 2. 504,000 monthly units × $9.00 per million + $4.00 fixed = $8.54.
- **Monitoring.** `ocr` · Layout & OCR p95 for building record index · Alert above 1,125 ms.
- **Acceptance exercise.** Upload plans for identical unit numbers at different sites. Match the property ID and flag an illegible revision stamp.
- **Business target.** At least 98% correct building and revision links on an audited sample.

### 088 Warehouse feature lineage

[Studio](http://localhost:3000/#/studio/warehouse-lineage) · [Brief](http://localhost:3000/#/studio/warehouse-lineage/brief) · [Walkthrough](http://localhost:3000/#/studio/warehouse-lineage/build) · [Data](http://localhost:3000/#/lab/warehouse-lineage/data) · [Evals](http://localhost:3000/#/lab/warehouse-lineage/evals) · [Observability](http://localhost:3000/#/lab/warehouse-lineage/observe) · [FinOps](http://localhost:3000/#/lab/warehouse-lineage/cost) · [Back to index](#scenario-index)

Explain how a change in a warehouse source table propagates to inventory forecasts and operational dashboards.

**Azure · GPT-4o mini · Advanced**

950 daily users or producers × 12 requests each. The design uses 1 service replica and 1 quota unit. Modeled peak demand reaches 2.38 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $312.94 | $2,100.00 | 875.85 ms | 3,000 ms | `app` · 23.8% |

**Critical path**

`client` → `gateway` → `identity` → `ingest` → `data` → `graph` → `search` → `rerank` → `enrich` → `app` → `model` → `guard` → `delivery` → `monitor`

<details>
<summary>Directed flow and component estimates · 16 components · 18 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 950 / day | Start | 2.2% | $0.00 | 30.07 |
| `gateway` | API gateway | API Management | `client` | 4.8% | $36.03 | 15.07 |
| `identity` | Identity | Microsoft Entra ID | `gateway` | 3.2% | $15.95 | 12.04 |
| `cache` | Scoped cache | Azure Redis | `identity` | 3.7% | $14.68 | 4.02 |
| `ingest` | Source connectors | Event Hubs | `identity` | 2.0% | $2.34 | 3.01 |
| `data` | Transformation metadata | Azure AI Search | `ingest` | 21.1% | $29.38 | 41.07 |
| `graph` | Relationship graph | Cosmos DB | `data` | 6.3% | $7.46 | 20.93 |
| `index` | Field index | AI Search | `data` | 1.9% | $3.49 | 6.01 |
| `search` | Path search | AI Search | `graph`, `index` | 1.9% | $3.55 | 8.02 |
| `rerank` | Candidate ranking | AI Search | `search` | 1.9% | $3.82 | 12.02 |
| `enrich` | Live context | Functions | `rerank`, `identity` | 1.9% | $2.38 | 8.02 |
| `app` | Query orchestration | Container Apps | `enrich`, `cache` | 23.8% | $84.00 | 36.09 |
| `model` | LLM inference | GPT-4o mini | `app` | 13.7% | $88.65 | 650.14 |
| `guard` | Guardrails | Content Safety | `model` | 10.8% | $6.16 | 28.34 |
| `delivery` | Field impact map | Event Grid | `guard` | 2.0% | $1.34 | 5.01 |
| `monitor` | Monitoring | Azure Monitor | `delivery` | 4.3% | $13.71 | 6.03 |

</details>

- **Synthetic inputs.** `target` takes `feature`, `dashboard`, `extract`. `upstream_tables` ranges from 1 to 16.
- **Sample record.** `{"example":"SIM-1-94031","target":"extract","upstream_tables":6,"authorized":true}`
- **Evaluation.** High upstream tables · `upstream_tables ≥ 15`. Check upstream tables against transformation metadata before accepting field impact map.
- **FinOps.** `graph` · Relationship expansions / request × 3. 820,800 monthly units × $3.00 per million + $5.00 fixed = $7.46.
- **Monitoring.** `graph` · Relationship graph p95 for field impact map · Alert above 540 ms.
- **Acceptance exercise.** Remove one transformation link and add a manually registered extract. Show the gap and both affected owners.
- **Business target.** Identify all known downstream uses of a changed critical column in a controlled replay.

### 089 Catastrophe claims simulation

[Studio](http://localhost:3000/#/studio/storm-claims) · [Brief](http://localhost:3000/#/studio/storm-claims/brief) · [Walkthrough](http://localhost:3000/#/studio/storm-claims/build) · [Data](http://localhost:3000/#/lab/storm-claims/data) · [Evals](http://localhost:3000/#/lab/storm-claims/evals) · [Observability](http://localhost:3000/#/lab/storm-claims/observe) · [FinOps](http://localhost:3000/#/lab/storm-claims/cost) · [Back to index](#scenario-index)

Generate synthetic claim arrivals for a severe storm and estimate the staffing needed to keep intake queues manageable.

**Azure · XGBoost · Advanced**

1,200 daily users or producers × 48 requests each. The design uses 1 service replica and 1 quota unit. Modeled peak demand reaches 6.00 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $333.29 | $2,600.00 | 60.88 ms | 1,400 ms | `app` · 60.0% |

**Critical path**

`client` → `gateway` → `identity` → `twin` → `batch` → `queue` → `data` → `feature` → `app` → `model` → `rules` → `guard` → `approval` → `audit` → `monitor`

<details>
<summary>Directed flow and component estimates · 16 components · 18 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Scenario input | 1,200 / day | Start | 5.5% | $0.00 | 4.53 |
| `gateway` | API gateway | API Management | `client` | 12.0% | $40.18 | 2.28 |
| `identity` | Purpose & access | Microsoft Entra ID | `gateway` | 8.0% | $16.20 | 1.82 |
| `twin` | Scenario generator | Digital Twins | `identity` | 26.7% | $33.65 | 4.35 |
| `batch` | Job scheduler | Azure Batch | `twin` | 5.0% | $5.42 | 1.06 |
| `stream` | Ordered event log | Stream Analytics | `twin` | 3.8% | $8.46 | 0.90 |
| `queue` | Durable work queue | Service Bus | `stream`, `batch` | 3.8% | $1.69 | 0.60 |
| `data` | Aggregate arrival rates | Azure ML | `queue` | 33.3% | $38.82 | 3.15 |
| `feature` | Feature service | Azure ML | `data` | 5.0% | $5.07 | 0.90 |
| `app` | Scoring service | Container Apps | `feature` | 60.0% | $84.00 | 6.04 |
| `model` | ML endpoint | XGBoost | `app` | 25.0% | $41.47 | 28.93 |
| `rules` | Decision thresholds | Functions | `model` | 3.8% | $2.04 | 0.30 |
| `guard` | Guardrails | Content Safety | `rules` | 27.3% | $31.10 | 4.36 |
| `approval` | Human approval | Logic Apps | `guard`, `identity` | 0.8% | $2.17 | 1.20 |
| `audit` | Audit trail | Blob Storage | `approval`, `identity` | 3.8% | $2.38 | 0.45 |
| `monitor` | Monitoring | Azure Monitor | `audit` | 10.9% | $20.64 | 0.91 |

</details>

- **Synthetic inputs.** `storm` takes `wind`, `flood`, `hail`. `claims_per_hour` ranges from 5 to 450.
- **Sample record.** `{"example":"SIM-1-53447","storm":"flood","claims_per_hour":135,"authorized":true}`
- **Evaluation.** High claims per hour · `claims_per_hour ≥ 406`. Check claims per hour against aggregate arrival rates before accepting staffing simulation.
- **FinOps.** `twin` · Simulation draws / request × 4. 6,912,000 monthly units × $4.00 per million + $6.00 fixed = $33.65.
- **Monitoring.** `twin` · Scenario generator p95 for staffing simulation · Alert above 308 ms.
- **Acceptance exercise.** Correlate two regional peaks and reduce staffing during the first shift. Compare queue age across repeated runs.
- **Business target.** At least 95% of simulated claims receive an intake acknowledgement within one business day.

### 090 EV charging station simulation

[Studio](http://localhost:3000/#/studio/charging) · [Brief](http://localhost:3000/#/studio/charging/brief) · [Walkthrough](http://localhost:3000/#/studio/charging/build) · [Data](http://localhost:3000/#/lab/charging/data) · [Evals](http://localhost:3000/#/lab/charging/evals) · [Observability](http://localhost:3000/#/lab/charging/observe) · [FinOps](http://localhost:3000/#/lab/charging/cost) · [Back to index](#scenario-index)

Model peak waiting times for an electric vehicle charging network before expanding a busy highway site.

**Azure · XGBoost · Intermediate**

950 daily users or producers × 96 requests each. The design uses 2 service replicas and 1 quota unit. Modeled peak demand reaches 9.50 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $549.47 | $2,300.00 | 61.78 ms | 800 ms | `app` · 47.5% |

**Critical path**

`client` → `gateway` → `identity` → `twin` → `queue` → `data` → `enrich` → `feature` → `app` → `model` → `forecast` → `guard` → `archive` → `monitor`

<details>
<summary>Directed flow and component estimates · 14 components · 16 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Scenario input | 950 / day | Start | 4.3% | $0.00 | 4.52 |
| `gateway` | Admission control | API Management | `client` | 9.5% | $43.21 | 2.27 |
| `identity` | Identity | Microsoft Entra ID | `gateway` | 6.3% | $15.95 | 1.81 |
| `twin` | Scenario generator | Digital Twins | `identity` | 21.1% | $55.78 | 4.31 |
| `queue` | Durable work queue | Service Bus | `twin` | 3.0% | $3.09 | 0.60 |
| `data` | Charging session totals | Azure ML | `queue` | 26.4% | $71.89 | 3.11 |
| `enrich` | Session history | Functions | `data`, `identity` | 4.8% | $7.83 | 1.21 |
| `feature` | Windowed features | Azure ML | `enrich` | 4.0% | $9.28 | 0.90 |
| `app` | Scoring service | Container Apps | `feature` | 47.5% | $168.00 | 5.73 |
| `model` | ML endpoint | XGBoost | `app` | 39.6% | $65.66 | 29.83 |
| `forecast` | Forecast intervals | Azure ML | `model`, `feature` | 5.9% | $16.21 | 1.66 |
| `guard` | Guardrails | Content Safety | `forecast` | 21.6% | $49.25 | 4.32 |
| `archive` | Revision archive | Blob Archive | `guard`, `data` | 4.0% | $5.64 | 0.60 |
| `monitor` | Monitoring | Azure Monitor | `archive` | 8.6% | $37.68 | 0.91 |

</details>

- **Synthetic inputs.** `connector` takes `AC`, `DC fast`, `DC rapid`. `charge_minutes` ranges from 10 to 130.
- **Sample record.** `{"example":"SIM-1-01336","connector":"DC rapid","charge_minutes":115,"authorized":true}`
- **Evaluation.** High charge minutes · `charge_minutes ≥ 118`. Check charge minutes against charging session totals before accepting queue forecast.
- **FinOps.** `twin` · Simulation draws / request × 4. 10,944,000 monthly units × $4.00 per million + $12.00 fixed = $55.78.
- **Monitoring.** `queue` · Durable work queue p95 for queue forecast · Alert above 96 ms.
- **Acceptance exercise.** Simulate a holiday rush with one charger offline. Compare wait times and abandoned sessions across vehicle groups.
- **Business target.** Keep the modeled 95th percentile wait below 15 minutes at planned peak demand.

### 091 Synthetic branch traffic lab

[Studio](http://localhost:3000/#/studio/branch-load) · [Brief](http://localhost:3000/#/studio/branch-load/brief) · [Walkthrough](http://localhost:3000/#/studio/branch-load/build) · [Data](http://localhost:3000/#/lab/branch-load/data) · [Evals](http://localhost:3000/#/lab/branch-load/evals) · [Observability](http://localhost:3000/#/lab/branch-load/observe) · [FinOps](http://localhost:3000/#/lab/branch-load/cost) · [Back to index](#scenario-index)

Create reproducible synthetic transaction volumes for branch service testing without importing customer records.

**Azure · GPT-4o mini · Intermediate**

1,800 daily users or producers × 48 requests each. The design uses 2 service replicas and 1 quota unit. Modeled peak demand reaches 12.00 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $966.30 | $4,300.00 | 675.86 ms | 1,600 ms | `data` · 66.7% |

**Critical path**

`client` → `gateway` → `identity` → `twin` → `ingest` → `redact` → `data` → `index` → `rules` → `app` → `router` → `model` → `guard` → `delivery` → `archive` → `audit` → `monitor`

<details>
<summary>Directed flow and component estimates · 18 components · 21 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Scenario input | 1,800 / day | Start | 5.5% | $0.00 | 30.17 |
| `gateway` | API gateway | API Management | `client` | 12.0% | $42.78 | 15.20 |
| `identity` | Purpose & access | Microsoft Entra ID | `gateway` | 8.0% | $16.80 | 12.10 |
| `twin` | Scenario generator | Digital Twins | `identity` | 26.7% | $53.47 | 29.02 |
| `batch` | Job scheduler | Azure Batch | `twin` | 5.0% | $9.63 | 7.04 |
| `ingest` | Source connectors | Event Hubs | `twin` | 5.0% | $6.59 | 3.02 |
| `redact` | Sensitive data filter | AI Language | `ingest` | 6.7% | $11.78 | 7.05 |
| `data` | Aggregate branch counts | Azure Storage | `redact`, `batch` | 66.7% | $91.47 | 48.00 |
| `index` | Field index | AI Search | `data` | 6.0% | $10.67 | 6.04 |
| `rules` | Policy checks | Functions | `index`, `identity` | 3.8% | $3.56 | 2.01 |
| `app` | Control service | Container Apps | `rules` | 60.0% | $168.00 | 40.25 |
| `router` | Model selection | API Management | `app` | 4.3% | $6.59 | 3.01 |
| `model` | LLM inference | GPT-4o mini | `router` | 51.0% | $447.12 | 432.80 |
| `guard` | Guardrails | Content Safety | `model` | 27.3% | $46.66 | 29.05 |
| `delivery` | Synthetic traffic set | Event Grid | `guard` | 5.0% | $4.59 | 5.03 |
| `archive` | Revision archive | Blob Archive | `delivery`, `data` | 5.0% | $5.56 | 4.02 |
| `audit` | Audit trail | Blob Storage | `archive`, `identity` | 3.8% | $4.07 | 3.01 |
| `monitor` | Monitoring | Azure Monitor | `audit` | 10.9% | $36.96 | 6.07 |

</details>

- **Synthetic inputs.** `window` takes `opening`, `payday`, `closing`. `arrivals_per_min` ranges from 1 to 80.
- **Sample record.** `{"example":"SIM-1-90950","window":"closing","arrivals_per_min":53,"authorized":true}`
- **Evaluation.** High arrivals per min · `arrivals_per_min ≥ 73`. Check arrivals per min against aggregate branch counts before accepting synthetic traffic set.
- **FinOps.** `twin` · Simulation draws / request × 4. 10,368,000 monthly units × $4.00 per million + $12.00 fixed = $53.47.
- **Monitoring.** `twin` · Scenario generator p95 for synthetic traffic set · Alert above 352 ms.
- **Acceptance exercise.** Replay month-end traffic with a delayed acknowledgement. Preserve unique synthetic operation IDs across retries.
- **Business target.** Synthetic peak arrival rates within 5% of approved aggregate targets.

### 092 Enrollment demand rehearsal

[Studio](http://localhost:3000/#/studio/registration) · [Brief](http://localhost:3000/#/studio/registration/brief) · [Walkthrough](http://localhost:3000/#/studio/registration/build) · [Data](http://localhost:3000/#/lab/registration/data) · [Evals](http://localhost:3000/#/lab/registration/evals) · [Observability](http://localhost:3000/#/lab/registration/observe) · [FinOps](http://localhost:3000/#/lab/registration/cost) · [Back to index](#scenario-index)

Estimate help desk and portal capacity for opening day registration using synthetic enrollment requests.

**Azure · XGBoost · Foundation**

18,000 daily users or producers × 5 requests each. The design uses 2 service replicas and 1 quota unit. Modeled peak demand reaches 9.38 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $520.14 | $2,100.00 | 59.30 ms | 400 ms | `app` · 46.9% |

**Critical path**

`client` → `identity` → `twin` → `data` → `enrich` → `feature` → `app` → `model` → `forecast` → `rules` → `guard` → `delivery` → `monitor`

<details>
<summary>Directed flow and component estimates · 13 components · 14 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Edge producer | 18,000 / day | Start | 4.3% | $0.00 | 4.52 |
| `identity` | Identity | Microsoft Entra ID | `client` | 6.3% | $33.00 | 1.81 |
| `twin` | Scenario generator | Digital Twins | `identity` | 20.8% | $55.20 | 4.31 |
| `data` | Course demand totals | Azure ML | `twin` | 26.0% | $71.60 | 3.11 |
| `enrich` | Live context | Functions | `data`, `identity` | 4.7% | $7.78 | 1.21 |
| `feature` | Windowed features | Azure ML | `enrich` | 3.9% | $9.24 | 0.90 |
| `app` | Scoring service | Container Apps | `feature` | 46.9% | $168.00 | 5.71 |
| `model` | ML endpoint | XGBoost | `app` | 39.1% | $64.80 | 29.79 |
| `forecast` | Forecast intervals | Azure ML | `model`, `feature` | 5.9% | $16.10 | 1.66 |
| `rules` | Decision thresholds | Functions | `forecast` | 2.9% | $3.62 | 0.30 |
| `guard` | Guardrails | Content Safety | `rules` | 21.3% | $48.60 | 4.31 |
| `delivery` | Load rehearsal | Event Grid | `guard` | 3.9% | $4.70 | 0.75 |
| `monitor` | Monitoring | Azure Monitor | `delivery` | 8.5% | $37.50 | 0.91 |

</details>

- **Synthetic inputs.** `cohort` takes `first year`, `senior`, `graduate`. `seats_left` ranges from 0 to 120.
- **Sample record.** `{"example":"SIM-1-63706","cohort":"first year","seats_left":42,"authorized":true}`
- **Evaluation.** Low seats left · `seats_left ≤ 12`. Check seats left against course demand totals before accepting load rehearsal.
- **FinOps.** `twin` · Simulation draws / request × 4. 10,800,000 monthly units × $4.00 per million + $12.00 fixed = $55.20.
- **Monitoring.** `model` · ML endpoint p95 for load rehearsal · Alert above 260 ms.
- **Acceptance exercise.** Release a large cohort at once and delay course availability updates. Measure queue length and duplicate submissions.
- **Business target.** At least 99% of synthetic registration attempts receive a response within the target window.

### 093 Water demand stress scenarios

[Studio](http://localhost:3000/#/studio/water) · [Brief](http://localhost:3000/#/studio/water/brief) · [Walkthrough](http://localhost:3000/#/studio/water/build) · [Data](http://localhost:3000/#/lab/water/data) · [Evals](http://localhost:3000/#/lab/water/evals) · [Observability](http://localhost:3000/#/lab/water/observe) · [FinOps](http://localhost:3000/#/lab/water/cost) · [Back to index](#scenario-index)

Help utility planners compare seasonal demand forecasts under synthetic heat waves and changes in occupancy.

**Azure · XGBoost · Intermediate**

450 daily users or producers × 96 requests each. The design uses 1 service replica and 1 quota unit. Modeled peak demand reaches 4.50 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $300.78 | $2,100.00 | 60.97 ms | 1,200 ms | `app` · 45.0% |

**Critical path**

`client` → `gateway` → `identity` → `twin` → `stream` → `data` → `feature` → `app` → `model` → `forecast` → `reconcile` → `rules` → `guard` → `delivery` → `monitor`

<details>
<summary>Directed flow and component estimates · 15 components · 16 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Scenario input | 450 / day | Start | 4.1% | $0.00 | 4.52 |
| `gateway` | API gateway | API Management | `client` | 9.0% | $38.89 | 2.27 |
| `identity` | Identity | Microsoft Entra ID | `gateway` | 6.0% | $15.45 | 1.81 |
| `twin` | Scenario generator | Digital Twins | `identity` | 20.0% | $26.74 | 4.30 |
| `stream` | Event windows | Stream Analytics | `twin` | 2.8% | $7.59 | 0.90 |
| `data` | District meter totals | Azure ML | `stream` | 25.0% | $35.37 | 3.10 |
| `feature` | Windowed features | Azure ML | `data` | 3.8% | $4.56 | 0.90 |
| `app` | Scoring service | Container Apps | `feature` | 45.0% | $84.00 | 5.68 |
| `model` | ML endpoint | XGBoost | `app` | 18.8% | $31.10 | 28.65 |
| `forecast` | Forecast intervals | Azure ML | `model`, `feature` | 5.6% | $7.89 | 1.66 |
| `reconcile` | Result reconciliation | Data Factory | `forecast`, `data` | 4.5% | $3.30 | 0.90 |
| `rules` | Decision thresholds | Functions | `reconcile` | 2.8% | $1.78 | 0.30 |
| `guard` | Guardrails | Content Safety | `rules` | 20.5% | $23.33 | 4.31 |
| `delivery` | Demand envelopes | Event Grid | `guard` | 3.8% | $2.30 | 0.75 |
| `monitor` | Monitoring | Azure Monitor | `delivery` | 8.2% | $18.48 | 0.91 |

</details>

- **Synthetic inputs.** `district` takes `central`, `coastal`, `rural`. `demand_m3` ranges from 450 to 18,000.
- **Sample record.** `{"example":"SIM-1-68268","district":"rural","demand_m3":7005,"authorized":true}`
- **Evaluation.** High demand m3 · `demand_m3 ≥ 16245`. Check demand m3 against district meter totals before accepting demand envelopes.
- **FinOps.** `twin` · Simulation draws / request × 4. 5,184,000 monthly units × $4.00 per million + $6.00 fixed = $26.74.
- **Monitoring.** `twin` · Scenario generator p95 for demand envelopes · Alert above 264 ms.
- **Acceptance exercise.** Raise occupancy in one district and extend the hot period. Show district-level uncertainty and the change in aggregate demand.
- **Business target.** Observed peak demand falls inside the forecast interval in at least 90% of held-out weeks.

### 094 Baggage transfer digital twin

[Studio](http://localhost:3000/#/studio/baggage) · [Brief](http://localhost:3000/#/studio/baggage/brief) · [Walkthrough](http://localhost:3000/#/studio/baggage/build) · [Data](http://localhost:3000/#/lab/baggage/data) · [Evals](http://localhost:3000/#/lab/baggage/evals) · [Observability](http://localhost:3000/#/lab/baggage/observe) · [FinOps](http://localhost:3000/#/lab/baggage/cost) · [Back to index](#scenario-index)

Estimate missed baggage connections during terminal changes using a discrete-event simulation of transfer queues.

**Azure · XGBoost · Advanced**

4,500 daily users or producers × 24 requests each. The design uses 2 service replicas and 1 quota unit. Modeled peak demand reaches 11.25 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $609.96 | $2,600.00 | 64.00 ms | 900 ms | `app` · 56.3% |

**Critical path**

`client` → `gateway` → `identity` → `twin` → `ingest` → `queue` → `ocr` → `transform` → `data` → `feature` → `app` → `model` → `rules` → `guard` → `monitor`

<details>
<summary>Directed flow and component estimates · 15 components · 14 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Scenario input | 4,500 / day | Start | 5.1% | $0.00 | 4.52 |
| `gateway` | Admission control | API Management | `client` | 11.3% | $44.72 | 2.28 |
| `identity` | Identity | Microsoft Entra ID | `gateway` | 7.5% | $19.50 | 1.81 |
| `twin` | Scenario generator | Digital Twins | `identity` | 6.3% | $24.96 | 2.11 |
| `ingest` | Media intake | Event Hubs | `twin` | 4.7% | $7.24 | 0.45 |
| `queue` | Durable work queue | Service Bus | `ingest` | 3.5% | $3.30 | 0.60 |
| `ocr` | Layout & OCR | Document Intel | `queue` | 12.5% | $66.32 | 5.16 |
| `transform` | Normalize fields | Data Factory | `ocr` | 5.6% | $9.89 | 1.06 |
| `data` | Transfer scan intervals | Azure ML | `transform` | 31.3% | $75.92 | 3.14 |
| `feature` | Feature service | Azure ML | `data` | 4.7% | $9.89 | 0.90 |
| `app` | Scoring service | Container Apps | `feature` | 56.3% | $168.00 | 5.93 |
| `model` | ML endpoint | XGBoost | `app` | 46.9% | $77.76 | 30.47 |
| `rules` | Decision thresholds | Functions | `model` | 3.5% | $3.94 | 0.30 |
| `guard` | Guardrails | Content Safety | `rules` | 25.6% | $58.32 | 4.34 |
| `monitor` | Monitoring | Azure Monitor | `guard` | 10.2% | $40.20 | 0.91 |

</details>

- **Synthetic inputs.** `transfer` takes `domestic`, `international`, `interline`. `connection_min` ranges from 30 to 220.
- **Sample record.** `{"example":"SIM-1-44849","transfer":"international","connection_min":142,"authorized":true}`
- **Evaluation.** Low connection min · `connection_min ≤ 49`. Check connection min against transfer scan intervals before accepting transfer simulation.
- **FinOps.** `ocr` · Scanned pages / request × 2. 6,480,000 monthly units × $9.00 per million + $8.00 fixed = $66.32.
- **Monitoring.** `queue` · Durable work queue p95 for transfer simulation · Alert above 108 ms.
- **Acceptance exercise.** Delay three connecting flights and close a sorting lane. Compare queue lengths and missed transfers across routing alternatives.
- **Business target.** Predict missed-connection rates within two percentage points on held-out days.

### 095 Municipal permit guidance

[Studio](http://localhost:3000/#/studio/permit-guide) · [Brief](http://localhost:3000/#/studio/permit-guide/brief) · [Walkthrough](http://localhost:3000/#/studio/permit-guide/build) · [Data](http://localhost:3000/#/lab/permit-guide/data) · [Evals](http://localhost:3000/#/lab/permit-guide/evals) · [Observability](http://localhost:3000/#/lab/permit-guide/observe) · [FinOps](http://localhost:3000/#/lab/permit-guide/cost) · [Back to index](#scenario-index)

Explain published permit requirements and identify missing attachments before an applicant submits documents to municipal staff.

**Azure · GPT-4o mini · Foundation**

4,500 daily users or producers × 4 requests each. The design uses 1 service replica and 1 quota unit. Modeled peak demand reaches 3.75 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $381.35 | $2,500.00 | 892.82 ms | 2,500 ms | `app` · 37.5% |

**Critical path**

`client` → `gateway` → `identity` → `data` → `embed` → `vector` → `search` → `rerank` → `app` → `model` → `reconcile` → `rules` → `guard` → `approval` → `notify` → `monitor`

<details>
<summary>Directed flow and component estimates · 18 components · 22 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 4,500 / day | Start | 3.4% | $0.00 | 30.11 |
| `gateway` | API gateway | API Management | `client` | 7.5% | $36.62 | 15.12 |
| `identity` | Identity | Microsoft Entra ID | `gateway` | 5.0% | $19.50 | 12.06 |
| `cache` | Scoped cache | Azure Redis | `identity` | 5.8% | $15.08 | 4.02 |
| `data` | Municipal forms | Azure AI Search | `identity` | 33.3% | $31.91 | 42.00 |
| `embed` | Embedding encoder | Azure OpenAI | `data` | 3.3% | $5.73 | 15.05 |
| `vector` | Vector store | AI Search | `embed` | 2.5% | $5.08 | 9.02 |
| `index` | Field index | AI Search | `data` | 3.0% | $3.78 | 6.02 |
| `search` | Hybrid search | AI Search | `vector`, `index` | 3.0% | $3.86 | 8.02 |
| `rerank` | Candidate ranking | AI Search | `search` | 3.0% | $4.30 | 12.04 |
| `app` | Query orchestration | Container Apps | `rerank`, `cache` | 37.5% | $84.00 | 37.10 |
| `model` | LLM inference | GPT-4o mini | `app` | 21.6% | $139.97 | 657.63 |
| `reconcile` | Result reconciliation | Data Factory | `model`, `data` | 3.0% | $2.43 | 6.02 |
| `rules` | Output rules | Functions | `reconcile` | 1.9% | $1.26 | 2.00 |
| `guard` | Guardrails | Content Safety | `rules` | 17.0% | $9.72 | 28.58 |
| `approval` | Human approval | Logic Apps | `guard`, `identity` | 0.8% | $2.09 | 8.01 |
| `notify` | Notification | Event Grid | `approval` | 3.4% | $1.32 | 4.01 |
| `monitor` | Monitoring | Azure Monitor | `approval`, `notify` | 6.8% | $14.70 | 6.04 |

</details>

- **Synthetic inputs.** `permit` takes `signage`, `renovation`, `event`. `attachments` ranges from 1 to 12.
- **Sample record.** `{"example":"SIM-1-71422","permit":"renovation","attachments":5,"authorized":true}`
- **Evaluation.** Low attachments · `attachments ≤ 2`. Check attachments against municipal forms before accepting submission checklist.
- **FinOps.** `vector` · Vector queries / request × 1. 432,000 monthly units × $2.50 per million + $4.00 fixed = $5.08.
- **Monitoring.** `vector` · Vector store p95 for submission checklist · Alert above 400 ms.
- **Acceptance exercise.** Compare equivalent applications on opposite sides of a district boundary. Return the applicable checklist for each location.
- **Business target.** Every listed attachment links to the current form or ordinance for that district.

### 096 Agricultural equipment support

[Studio](http://localhost:3000/#/studio/farm-advisory) · [Brief](http://localhost:3000/#/studio/farm-advisory/brief) · [Walkthrough](http://localhost:3000/#/studio/farm-advisory/build) · [Data](http://localhost:3000/#/lab/farm-advisory/data) · [Evals](http://localhost:3000/#/lab/farm-advisory/evals) · [Observability](http://localhost:3000/#/lab/farm-advisory/observe) · [FinOps](http://localhost:3000/#/lab/farm-advisory/cost) · [Back to index](#scenario-index)

Help field coordinators retrieve maintenance schedules from equipment manuals during periods of limited connectivity.

**Azure · GPT-4o mini · Foundation**

2,700 daily users or producers × 6 requests each. The design uses 1 service replica and 1 quota unit. Modeled peak demand reaches 3.38 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $320.73 | $2,500.00 | 864.79 ms | 2,600 ms | `app` · 33.8% |

**Critical path**

`client` → `identity` → `ingest` → `data` → `embed` → `vector` → `search` → `rerank` → `app` → `model` → `rules` → `guard` → `delivery` → `monitor`

<details>
<summary>Directed flow and component estimates · 15 components · 15 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Edge producer | 2,700 / day | Start | 3.1% | $0.00 | 30.09 |
| `identity` | Identity | Microsoft Entra ID | `client` | 4.5% | $17.70 | 12.06 |
| `cache` | Scoped cache | Azure Redis | `identity` | 5.2% | $14.97 | 4.02 |
| `ingest` | Source connectors | Event Hubs | `identity` | 2.8% | $2.49 | 3.01 |
| `data` | Equipment manuals | Azure AI Search | `ingest` | 30.0% | $31.22 | 41.71 |
| `embed` | Embedding encoder | Azure OpenAI | `data` | 3.0% | $5.56 | 15.05 |
| `vector` | Vector store | AI Search | `embed` | 2.3% | $4.97 | 9.02 |
| `search` | Source search | AI Search | `vector` | 2.7% | $3.78 | 8.02 |
| `rerank` | Candidate ranking | AI Search | `search` | 2.7% | $4.17 | 12.03 |
| `app` | Query orchestration | Container Apps | `rerank`, `cache` | 33.8% | $84.00 | 36.78 |
| `model` | LLM inference | GPT-4o mini | `app` | 19.4% | $125.97 | 655.44 |
| `rules` | Output rules | Functions | `model` | 1.7% | $1.23 | 2.00 |
| `guard` | Guardrails | Content Safety | `rules` | 15.3% | $8.75 | 28.51 |
| `delivery` | Service schedule | Event Grid | `guard` | 2.8% | $1.49 | 5.01 |
| `monitor` | Monitoring | Azure Monitor | `delivery` | 6.1% | $14.43 | 6.04 |

</details>

- **Synthetic inputs.** `equipment` takes `tractor`, `harvester`, `sprayer`. `engine_hours` ranges from 10 to 8,400.
- **Sample record.** `{"example":"SIM-1-85474","equipment":"tractor","engine_hours":1872,"authorized":true}`
- **Evaluation.** High engine hours · `engine_hours ≥ 7561`. Check engine hours against equipment manuals before accepting service schedule.
- **FinOps.** `vector` · Vector queries / request × 1. 388,800 monthly units × $2.50 per million + $4.00 fixed = $4.97.
- **Monitoring.** `model` · LLM inference p95 for service schedule · Alert above 1,690 ms.
- **Acceptance exercise.** Disconnect a device and request an interval from an expired manual. Show the revision warning and request technician verification.
- **Business target.** At least 98% correct model-specific maintenance intervals in offline checks.

### 097 Construction change orders

[Studio](http://localhost:3000/#/studio/build-change) · [Brief](http://localhost:3000/#/studio/build-change/brief) · [Walkthrough](http://localhost:3000/#/studio/build-change/build) · [Data](http://localhost:3000/#/lab/build-change/data) · [Evals](http://localhost:3000/#/lab/build-change/evals) · [Observability](http://localhost:3000/#/lab/build-change/observe) · [FinOps](http://localhost:3000/#/lab/build-change/cost) · [Back to index](#scenario-index)

Prepare a change order review by comparing approved drawings, scope amendments and contractor delivery dates.

**Azure · GPT-4o mini · Advanced**

800 daily users or producers × 10 requests each. The design uses 1 service replica and 1 quota unit. Modeled peak demand reaches 1.67 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $396.87 | $2,100.00 | 1,663.72 ms | 5,400 ms | `model` · 30.7% |

**Critical path**

`client` → `gateway` → `identity` → `ingest` → `ocr` → `transform` → `data` → `enrich` → `rules` → `reconcile` → `app` → `tool` → `model` → `guard` → `approval` → `ledger` → `audit` → `monitor`

<details>
<summary>Directed flow and component estimates · 18 components · 24 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 800 / day | Start | 1.5% | $0.00 | 30.05 |
| `gateway` | API gateway | API Management | `client` | 3.3% | $35.72 | 15.05 |
| `identity` | Identity | Microsoft Entra ID | `gateway` | 2.2% | $15.80 | 12.03 |
| `ingest` | Media intake | Event Hubs | `identity` | 1.4% | $2.24 | 3.00 |
| `ocr` | Layout & OCR | Document Intel | `ingest` | 3.7% | $8.32 | 34.07 |
| `transform` | Normalize fields | Data Factory | `ocr` | 1.7% | $3.29 | 7.01 |
| `data` | Drawings and contracts | Azure Storage | `transform` | 27.8% | $30.76 | 62.31 |
| `enrich` | Live context | Functions | `data`, `identity` | 1.7% | $2.34 | 8.01 |
| `rules` | Policy checks | Functions | `enrich`, `identity` | 1.0% | $1.14 | 2.00 |
| `reconcile` | Source reconciliation | Data Factory | `rules`, `data` | 1.7% | $2.24 | 6.01 |
| `app` | Task planner | Container Apps | `reconcile` | 16.7% | $84.00 | 35.70 |
| `tool` | Bounded tool calls | Logic Apps | `app`, `data` | 2.1% | $2.62 | 16.03 |
| `model` | LLM inference | GPT-4o mini | `tool` | 30.7% | $184.32 | 1,381.17 |
| `guard` | Guardrails | Content Safety | `model` | 7.6% | $4.32 | 28.23 |
| `approval` | Human approval | Logic Apps | `guard`, `identity` | 0.7% | $2.08 | 8.01 |
| `ledger` | Usage accounting | Azure SQL | `approval` | 1.9% | $3.29 | 6.01 |
| `audit` | Audit trail | Blob Storage | `approval`, `identity`, `ledger` | 1.0% | $1.19 | 3.00 |
| `monitor` | Monitoring | Azure Monitor | `audit` | 3.0% | $13.20 | 6.02 |

</details>

- **Synthetic inputs.** `drawing_state` takes `draft`, `approved`, `superseded`. `scope_delta_usd` ranges from -4,000 to 36,000.
- **Sample record.** `{"example":"SIM-1-99676","drawing_state":"approved","scope_delta_usd":14739,"authorized":true}`
- **Evaluation.** drawing state exception · `drawing_state = draft`. Review draft records before releasing change review packet.
- **FinOps.** `ocr` · Scanned pages / request × 2. 480,000 monthly units × $9.00 per million + $4.00 fixed = $8.32.
- **Monitoring.** `ocr` · Layout & OCR p95 for change review packet · Alert above 1,350 ms.
- **Acceptance exercise.** Provide conflicting draft and approved revisions. Price only the approved scope and flag the unresolved discrepancy.
- **Business target.** Every cost or schedule change links to a verified revision and accountable owner.

### 098 Hotel service recovery desk

[Studio](http://localhost:3000/#/studio/hotel-recovery) · [Brief](http://localhost:3000/#/studio/hotel-recovery/brief) · [Walkthrough](http://localhost:3000/#/studio/hotel-recovery/build) · [Data](http://localhost:3000/#/lab/hotel-recovery/data) · [Evals](http://localhost:3000/#/lab/hotel-recovery/evals) · [Observability](http://localhost:3000/#/lab/hotel-recovery/observe) · [FinOps](http://localhost:3000/#/lab/hotel-recovery/cost) · [Back to index](#scenario-index)

Help hotel staff coordinate room changes and housekeeping requests during disruptions without duplicating reservations.

**Azure · GPT-4o mini · Intermediate**

1,800 daily users or producers × 15 requests each. The design uses 2 service replicas and 2 quota units. Modeled peak demand reaches 5.63 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $1,000.54 | $3,200.00 | 1,711.71 ms | 3,500 ms | `model` · 51.7% |

**Critical path**

`client` → `gateway` → `identity` → `ingest` → `data` → `index` → `rules` → `app` → `tool` → `model` → `guard` → `approval` → `delivery` → `archive` → `audit` → `monitor`

<details>
<summary>Directed flow and component estimates · 17 components · 23 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 1,800 / day | Start | 2.6% | $0.00 | 30.08 |
| `gateway` | API gateway | API Management | `client` | 5.6% | $37.43 | 15.09 |
| `identity` | Identity | Microsoft Entra ID | `gateway` | 3.8% | $16.80 | 12.05 |
| `ingest` | Source connectors | Event Hubs | `identity` | 2.3% | $4.81 | 3.01 |
| `data` | Room and task records | Azure Storage | `ingest` | 46.9% | $69.44 | 65.29 |
| `index` | Field index | AI Search | `data` | 2.8% | $7.46 | 6.02 |
| `rules` | Policy checks | Functions | `index`, `identity` | 1.8% | $2.49 | 2.00 |
| `app` | Task planner | Container Apps | `rules`, `identity` | 28.1% | $168.00 | 36.37 |
| `tool` | Bounded tool calls | Logic Apps | `app`, `data` | 7.0% | $8.21 | 22.80 |
| `model` | LLM inference | GPT-4o mini | `tool` | 51.7% | $622.08 | 1,464.53 |
| `guard` | Guardrails | Content Safety | `model` | 12.8% | $14.58 | 28.41 |
| `approval` | Human approval | Logic Apps | `guard`, `identity` | 1.3% | $4.27 | 8.01 |
| `delivery` | Recovery plan | Event Grid | `approval` | 2.3% | $2.81 | 5.01 |
| `archive` | Revision archive | Blob Archive | `delivery`, `data` | 2.3% | $4.49 | 4.01 |
| `ledger` | Usage accounting | Azure SQL | `approval` | 3.1% | $6.97 | 6.02 |
| `audit` | Audit trail | Blob Storage | `archive`, `identity`, `ledger` | 1.8% | $2.65 | 3.01 |
| `monitor` | Monitoring | Azure Monitor | `audit` | 5.1% | $28.05 | 6.03 |

</details>

- **Synthetic inputs.** `room_state` takes `vacant`, `cleaning`, `held`. `hold_minutes` ranges from 1 to 25.
- **Sample record.** `{"example":"SIM-1-48472","room_state":"vacant","hold_minutes":16,"authorized":true}`
- **Evaluation.** room state exception · `room_state = held`. Review held records before releasing recovery plan.
- **FinOps.** `tool` · External tool calls / request × 2. 1,620,000 monthly units × $2.60 per million + $4.00 fixed = $8.21.
- **Monitoring.** `tool` · Bounded tool calls p95 for recovery plan · Alert above 1,050 ms.
- **Acceptance exercise.** Request the same room from two desks before it is ready. Confirm readiness and reserve it for at most one guest.
- **Business target.** Zero conflicting room assignments in concurrent booking tests.

### 099 Research reuse permissions

[Studio](http://localhost:3000/#/studio/research-rights) · [Brief](http://localhost:3000/#/studio/research-rights/brief) · [Walkthrough](http://localhost:3000/#/studio/research-rights/build) · [Data](http://localhost:3000/#/lab/research-rights/data) · [Evals](http://localhost:3000/#/lab/research-rights/evals) · [Observability](http://localhost:3000/#/lab/research-rights/observe) · [FinOps](http://localhost:3000/#/lab/research-rights/cost) · [Back to index](#scenario-index)

Prepare a stewardship review when analysts request secondary use of a restricted research dataset.

**Azure · GPT-4o mini · Advanced**

350 daily users or producers × 8 requests each. The design uses 1 service replica and 1 quota unit. Modeled peak demand reaches 0.58 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $265.83 | $1,800.00 | 1,603.25 ms | 4,500 ms | `model` · 10.7% |

**Critical path**

`client` → `gateway` → `identity` → `ingest` → `redact` → `data` → `embed` → `vector` → `search` → `rules` → `app` → `tool` → `model` → `guard` → `approval` → `audit` → `monitor`

<details>
<summary>Directed flow and component estimates · 18 components · 23 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 350 / day | Start | 0.5% | $0.00 | 30.02 |
| `gateway` | API gateway | API Management | `client` | 1.2% | $35.25 | 15.02 |
| `identity` | Purpose & access | Microsoft Entra ID | `gateway` | 0.8% | $15.35 | 12.01 |
| `ingest` | Source connectors | Event Hubs | `identity` | 0.5% | $2.08 | 3.00 |
| `redact` | Sensitive data filter | AI Language | `ingest` | 0.6% | $2.25 | 7.00 |
| `data` | Data use agreements | Azure Storage | `redact` | 9.7% | $27.02 | 60.65 |
| `embed` | Embedding encoder | Azure OpenAI | `data` | 0.6% | $4.34 | 15.01 |
| `vector` | Vector store | AI Search | `embed` | 0.5% | $4.21 | 9.00 |
| `index` | Field index | AI Search | `data` | 0.6% | $3.15 | 6.00 |
| `search` | Hybrid search | AI Search | `vector`, `index` | 0.6% | $3.17 | 8.00 |
| `rules` | Policy checks | Functions | `search`, `identity` | 0.4% | $1.05 | 2.00 |
| `app` | Task planner | Container Apps | `rules`, `identity` | 5.8% | $84.00 | 35.22 |
| `tool` | Read-only tools | Logic Apps | `app`, `data` | 1.5% | $2.44 | 22.66 |
| `model` | LLM inference | GPT-4o mini | `tool` | 10.7% | $64.51 | 1,338.57 |
| `guard` | Guardrails | Content Safety | `model` | 2.7% | $1.51 | 28.08 |
| `approval` | Human approval | Logic Apps | `guard`, `identity` | 0.1% | $2.01 | 8.00 |
| `audit` | Audit trail | Blob Storage | `approval`, `identity` | 0.4% | $1.07 | 3.00 |
| `monitor` | Monitoring | Azure Monitor | `audit` | 1.1% | $12.42 | 6.01 |

</details>

- **Synthetic inputs.** `purpose` takes `audit`, `validation`, `reporting`. `retention_days` ranges from 30 to 730.
- **Sample record.** `{"example":"SIM-1-24452","purpose":"reporting","retention_days":614,"authorized":true}`
- **Evaluation.** High retention days · `retention_days ≥ 660`. Check retention days against data use agreements before accepting stewardship review.
- **FinOps.** `tool` · External tool calls / request × 2. 168,000 monthly units × $2.60 per million + $2.00 fixed = $2.44.
- **Monitoring.** `tool` · Read-only tools p95 for stewardship review · Alert above 1,350 ms.
- **Acceptance exercise.** Withdraw an agreement after submission. Recheck the active terms and stop the pending recommendation for steward review.
- **Business target.** Every flagged restriction includes a governing agreement, clause and review owner.

### 100 Newsroom correction assistant

[Studio](http://localhost:3000/#/studio/newsroom) · [Brief](http://localhost:3000/#/studio/newsroom/brief) · [Walkthrough](http://localhost:3000/#/studio/newsroom/build) · [Data](http://localhost:3000/#/lab/newsroom/data) · [Evals](http://localhost:3000/#/lab/newsroom/evals) · [Observability](http://localhost:3000/#/lab/newsroom/observe) · [FinOps](http://localhost:3000/#/lab/newsroom/cost) · [Back to index](#scenario-index)

Draft consistent corrections across published editions when editors verify a factual error in a syndicated article.

**Azure · GPT-4o mini · Intermediate**

900 daily users or producers × 6 requests each. The design uses 1 service replica and 1 quota unit. Modeled peak demand reaches 0.94 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $322.65 | $1,700.00 | 1,622.18 ms | 4,000 ms | `model` · 11.1% |

**Critical path**

`client` → `gateway` → `identity` → `ingest` → `data` → `graph` → `search` → `enrich` → `app` → `model` → `reconcile` → `guard` → `archive` → `monitor`

<details>
<summary>Directed flow and component estimates · 18 components · 24 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Conversation | 900 / day | Start | 0.9% | $0.00 | 30.03 |
| `gateway` | API gateway | API Management | `client` | 1.9% | $35.49 | 15.03 |
| `identity` | Identity | Microsoft Entra ID | `gateway` | 1.3% | $15.90 | 12.02 |
| `cache` | Session cache | Azure Redis | `identity` | 1.4% | $14.32 | 4.01 |
| `ingest` | Source connectors | Event Hubs | `identity` | 0.8% | $2.16 | 3.00 |
| `data` | Article version history | Azure Storage | `ingest` | 4.9% | $26.23 | 20.10 |
| `graph` | Relationship graph | Cosmos DB | `data` | 3.0% | $6.39 | 20.85 |
| `index` | Field index | AI Search | `data` | 0.9% | $3.28 | 6.01 |
| `search` | Path search | AI Search | `graph`, `index` | 0.9% | $3.31 | 8.01 |
| `enrich` | Session history | Functions | `search`, `identity` | 0.9% | $2.22 | 8.01 |
| `registry` | Version registry | Azure ML | `enrich` | 0.7% | $2.09 | 3.00 |
| `app` | Workflow | Container Apps | `enrich`, `cache` | 9.4% | $84.00 | 35.36 |
| `model` | LLM inference | GPT-4o mini | `app`, `registry` | 11.1% | $106.19 | 1,425.64 |
| `reconcile` | Result reconciliation | Data Factory | `model`, `data` | 0.9% | $2.15 | 6.01 |
| `guard` | Guardrails | Content Safety | `reconcile` | 4.3% | $2.92 | 28.12 |
| `notify` | Operations alert | Event Grid | `reconcile` | 0.9% | $1.10 | 4.00 |
| `archive` | Revision archive | Blob Archive | `guard`, `data` | 0.7% | $2.09 | 4.00 |
| `monitor` | Monitoring | Azure Monitor | `archive`, `notify` | 1.7% | $12.81 | 6.01 |

</details>

- **Synthetic inputs.** `edition` takes `print`, `online`, `mobile`. `linked_copies` ranges from 1 to 20.
- **Sample record.** `{"example":"SIM-1-43237","edition":"online","linked_copies":15,"authorized":true}`
- **Evaluation.** High linked copies · `linked_copies ≥ 19`. Check linked copies against article version history before accepting correction drafts.
- **FinOps.** `graph` · Relationship expansions / request × 3. 461,700 monthly units × $3.00 per million + $5.00 fixed = $6.39.
- **Monitoring.** `graph` · Relationship graph p95 for correction drafts · Alert above 720 ms.
- **Acceptance exercise.** Correct one figure in a syndicated story. Identify every affected headline, body, caption and translated edition before review.
- **Business target.** Every affected edition identified in a controlled syndication replay.

### 101 Pension contribution reconciliation

[Studio](http://localhost:3000/#/studio/pension-ledger) · [Brief](http://localhost:3000/#/studio/pension-ledger/brief) · [Walkthrough](http://localhost:3000/#/studio/pension-ledger/build) · [Data](http://localhost:3000/#/lab/pension-ledger/data) · [Evals](http://localhost:3000/#/lab/pension-ledger/evals) · [Observability](http://localhost:3000/#/lab/pension-ledger/observe) · [FinOps](http://localhost:3000/#/lab/pension-ledger/cost) · [Back to index](#scenario-index)

Reconcile monthly employer deposits against the restricted payroll ledger. Give finance staff an exception list before any member balance changes.

**Azure · GPT-4o mini · Advanced**

420 daily users or producers × 18 requests each. The design uses 1 service replica and 1 quota unit. Modeled peak demand reaches 1.05 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $235.66 | $1,200.00 | 593.03 ms | 3,500 ms | `data` · 11.7% |

**Critical path**

`client` → `gateway` → `identity` → `batch` → `data` → `rules` → `reconcile` → `app` → `router` → `model` → `guard` → `approval` → `ledger` → `monitor`

<details>
<summary>Directed flow and component estimates · 15 components · 18 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 420 / day | Start | 1.0% | $0.00 | 30.03 |
| `gateway` | API gateway | API Management | `client` | 2.1% | $35.68 | 15.03 |
| `identity` | Identity | Microsoft Entra ID | `gateway` | 1.4% | $15.42 | 12.02 |
| `batch` | Job scheduler | Azure Batch | `identity` | 0.9% | $3.32 | 7.01 |
| `data` | Payroll and deposit batches | Azure Storage | `batch` | 11.7% | $28.63 | 40.53 |
| `rules` | Policy checks | Functions | `data`, `identity` | 0.7% | $1.14 | 2.00 |
| `reconcile` | Source reconciliation | Data Factory | `rules`, `data` | 1.1% | $2.23 | 6.01 |
| `app` | Control service | Container Apps | `reconcile` | 10.5% | $84.00 | 35.41 |
| `router` | Model selection | API Management | `app` | 0.8% | $2.23 | 3.00 |
| `model` | LLM inference | GPT-4o mini | `router` | 4.5% | $39.12 | 393.83 |
| `guard` | Guardrails | Content Safety | `model` | 4.8% | $4.08 | 28.14 |
| `approval` | Human approval | Logic Apps | `guard`, `identity` | 1.1% | $2.18 | 8.01 |
| `delivery` | Unmatched deposits | Event Grid | `approval` | 0.9% | $1.23 | 5.00 |
| `ledger` | Cost reconciliation | Azure SQL | `approval` | 1.2% | $3.27 | 6.01 |
| `monitor` | Monitoring | Azure Monitor | `delivery`, `ledger` | 1.9% | $13.13 | 6.01 |

</details>

- **Synthetic inputs.** `entry_kind` takes `regular`, `correction`, `reversal`. `variance_cents_abs` ranges from 0 to 4.
- **Sample record.** `{"example":"SIM-1-73889","entry_kind":"reversal","variance_cents_abs":4,"authorized":true}`
- **Evaluation.** Unbalanced contribution · `variance_cents_abs ≥ 1`. Hold the batch for payroll review until the variance is zero.
- **FinOps.** `ledger` · Usage postings / request × 1. 226,800 monthly units × $1.20 per million + $3.00 fixed = $3.27.
- **Monitoring.** `ledger` · Cost reconciliation p95 for unmatched deposits · Alert above 350 ms.
- **Acceptance exercise.** Replay a deposit with a changed filename and a reversed contribution. Confirm one net posting and a visible reversal.
- **Business target.** Every batch reconciles to the cent or has a named exception owner before posting.

### 102 Carbon aware inference scheduling

[Studio](http://localhost:3000/#/studio/carbon-region) · [Brief](http://localhost:3000/#/studio/carbon-region/brief) · [Walkthrough](http://localhost:3000/#/studio/carbon-region/build) · [Data](http://localhost:3000/#/lab/carbon-region/data) · [Evals](http://localhost:3000/#/lab/carbon-region/evals) · [Observability](http://localhost:3000/#/lab/carbon-region/observe) · [FinOps](http://localhost:3000/#/lab/carbon-region/cost) · [Back to index](#scenario-index)

Schedule deferred inference jobs within a residency boundary. Compare power forecasts, regional prices and the batch completion deadline before routing.

**Azure · GPT-4o mini · Advanced**

360 daily users or producers × 32 requests each. The design uses 1 service replica and 1 quota unit. Modeled peak demand reaches 1.60 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $272.56 | $1,800.00 | 617.84 ms | 3,000 ms | `data` · 17.8% |

**Critical path**

`client` → `gateway` → `identity` → `batch` → `queue` → `data` → `embed` → `rerank` → `rules` → `reconcile` → `app` → `router` → `model` → `guard` → `ledger` → `monitor`

<details>
<summary>Directed flow and component estimates · 18 components · 21 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 360 / day | Start | 1.5% | $0.00 | 30.04 |
| `gateway` | API gateway | API Management | `client` | 3.2% | $36.04 | 15.05 |
| `identity` | Identity | Microsoft Entra ID | `gateway` | 2.1% | $15.36 | 12.03 |
| `batch` | Job scheduler | Azure Batch | `identity` | 1.3% | $3.48 | 7.01 |
| `ingest` | Source connectors | Event Hubs | `identity` | 1.3% | $2.35 | 3.00 |
| `queue` | Durable work queue | Service Bus | `ingest`, `batch` | 1.0% | $1.14 | 4.00 |
| `data` | Regional grid and rate feeds | Azure Storage | `queue` | 17.8% | $30.53 | 40.86 |
| `embed` | Embedding encoder | Azure OpenAI | `data` | 1.8% | $5.38 | 15.03 |
| `rerank` | Candidate ranking | AI Search | `embed` | 1.6% | $4.04 | 12.02 |
| `rules` | Policy checks | Functions | `rerank`, `identity` | 1.0% | $1.21 | 2.00 |
| `reconcile` | Source reconciliation | Data Factory | `rules`, `data` | 1.6% | $2.35 | 6.01 |
| `app` | Control service | Container Apps | `reconcile` | 16.0% | $84.00 | 35.67 |
| `router` | Model selection | API Management | `app` | 1.1% | $2.35 | 3.00 |
| `model` | LLM inference | GPT-4o mini | `router` | 6.8% | $59.62 | 394.86 |
| `guard` | Guardrails | Content Safety | `model` | 7.3% | $6.22 | 28.22 |
| `delivery` | Placement recommendation | Event Grid | `guard` | 1.3% | $1.35 | 5.01 |
| `ledger` | Cost reconciliation | Azure SQL | `guard` | 1.8% | $3.41 | 6.01 |
| `monitor` | Monitoring | Azure Monitor | `delivery`, `ledger` | 2.9% | $13.73 | 6.02 |

</details>

- **Synthetic inputs.** `job_class` takes `index`, `report`, `embedding`. `grid_age_min` ranges from 0 to 45.
- **Sample record.** `{"example":"SIM-1-31328","job_class":"index","grid_age_min":6,"authorized":true}`
- **Evaluation.** Stale grid reading · `grid_age_min ≥ 30`. Ask operations to confirm a permitted fallback before moving the job.
- **FinOps.** `ledger` · Usage postings / request × 1. 345,600 monthly units × $1.20 per million + $3.00 fixed = $3.41.
- **Monitoring.** `ledger` · Cost reconciliation p95 for placement recommendation · Alert above 300 ms.
- **Acceptance exercise.** Expire the cheapest region’s reading and delay the next forecast beyond the deadline. Require an approved local fallback.
- **Business target.** Reduce estimated emissions per completed job by 15% while meeting every residency rule and batch deadline.

### 103 Museum provenance search

[Studio](http://localhost:3000/#/studio/museum-rights) · [Brief](http://localhost:3000/#/studio/museum-rights/brief) · [Walkthrough](http://localhost:3000/#/studio/museum-rights/build) · [Data](http://localhost:3000/#/lab/museum-rights/data) · [Evals](http://localhost:3000/#/lab/museum-rights/evals) · [Observability](http://localhost:3000/#/lab/museum-rights/observe) · [FinOps](http://localhost:3000/#/lab/museum-rights/cost) · [Back to index](#scenario-index)

Let curators search the ownership graph and cite accession records for an exhibit. Route disputed transfers to a specialist before publishing a label.

**Azure · GPT-4o mini · Intermediate**

240 daily users or producers × 12 requests each. The design uses 1 service replica and 1 quota unit. Modeled peak demand reaches 0.60 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $234.48 | $950.00 | 866.70 ms | 3,500 ms | `app` · 6.0% |

**Critical path**

`client` → `gateway` → `identity` → `data` → `graph` → `search` → `rerank` → `app` → `router` → `model` → `rules` → `guard` → `approval` → `notify` → `monitor`

<details>
<summary>Directed flow and component estimates · 18 components · 22 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 240 / day | Start | 0.5% | $0.00 | 30.02 |
| `gateway` | API gateway | API Management | `client` | 1.2% | $35.26 | 15.02 |
| `identity` | Identity | Microsoft Entra ID | `gateway` | 0.8% | $15.24 | 12.01 |
| `cache` | Scoped cache | Azure Redis | `identity` | 0.9% | $14.17 | 4.00 |
| `data` | Accession register | Azure AI Search | `identity` | 5.3% | $26.11 | 40.23 |
| `graph` | Relationship graph | Cosmos DB | `data` | 1.6% | $5.62 | 20.82 |
| `index` | Field index | AI Search | `data` | 0.5% | $3.12 | 6.00 |
| `search` | Path search | AI Search | `graph`, `index` | 0.5% | $3.14 | 8.00 |
| `rerank` | Candidate ranking | AI Search | `search` | 0.5% | $3.21 | 12.01 |
| `app` | Query orchestration | Container Apps | `rerank`, `cache` | 6.0% | $84.00 | 35.22 |
| `router` | Model selection | API Management | `app` | 0.3% | $2.07 | 3.00 |
| `model` | LLM inference | GPT-4o mini | `router` | 3.5% | $22.39 | 642.29 |
| `rules` | Output rules | Functions | `model` | 0.3% | $1.04 | 2.00 |
| `guard` | Guardrails | Content Safety | `rules` | 2.7% | $1.56 | 28.08 |
| `approval` | Human approval | Logic Apps | `guard`, `identity` | 0.3% | $2.03 | 8.00 |
| `notify` | Notification | Event Grid | `approval` | 0.5% | $1.05 | 4.00 |
| `archive` | Revision archive | Blob Archive | `approval`, `data` | 0.4% | $2.04 | 4.00 |
| `monitor` | Monitoring | Azure Monitor | `archive`, `notify` | 1.1% | $12.43 | 6.01 |

</details>

- **Synthetic inputs.** `title_state` takes `verified`, `disputed`, `incomplete`. `transfer_count` ranges from 1 to 15.
- **Sample record.** `{"example":"SIM-1-64337","title_state":"incomplete","transfer_count":2,"authorized":true}`
- **Evaluation.** Disputed title · `title_state = disputed`. Refer the disputed transfer to the collection curator before publication.
- **FinOps.** `graph` · Relationship expansions / request × 3. 207,360 monthly units × $3.00 per million + $5.00 fixed = $5.62.
- **Monitoring.** `graph` · Relationship graph p95 for provenance summary · Alert above 630 ms.
- **Acceptance exercise.** Remove the middle deed from a three-owner history. Require an explicit gap and suppress restricted donor notes.
- **Business target.** Every displayed ownership link cites an accessible dated record and every disputed link reaches a curator.

### 104 Legal hold evidence search

[Studio](http://localhost:3000/#/studio/hold-review) · [Brief](http://localhost:3000/#/studio/hold-review/brief) · [Walkthrough](http://localhost:3000/#/studio/hold-review/build) · [Data](http://localhost:3000/#/lab/hold-review/data) · [Evals](http://localhost:3000/#/lab/hold-review/evals) · [Observability](http://localhost:3000/#/lab/hold-review/observe) · [FinOps](http://localhost:3000/#/lab/hold-review/cost) · [Back to index](#scenario-index)

Find private archived correspondence covered by an active hold. Cite the applicable retention policy and show conflicting scope to a legal reviewer.

**Azure · GPT-4o mini · Advanced**

690 daily users or producers × 14 requests each. The design uses 1 service replica and 1 quota unit. Modeled peak demand reaches 2.01 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $306.58 | $1,700.00 | 914.77 ms | 3,900 ms | `app` · 20.1% |

**Critical path**

`client` → `gateway` → `identity` → `batch` → `ocr` → `transform` → `redact` → `data` → `embed` → `vector` → `search` → `app` → `model` → `guard` → `approval` → `audit` → `monitor`

<details>
<summary>Directed flow and component estimates · 18 components · 20 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 690 / day | Start | 1.8% | $0.00 | 30.06 |
| `gateway` | API gateway | API Management | `client` | 4.0% | $35.87 | 15.06 |
| `identity` | Purpose & access | Microsoft Entra ID | `gateway` | 2.7% | $15.69 | 12.03 |
| `cache` | Scoped cache | Azure Redis | `identity` | 3.1% | $14.58 | 4.01 |
| `batch` | Job scheduler | Azure Batch | `identity` | 1.3% | $3.32 | 7.01 |
| `ocr` | Layout & OCR | Document Intel | `batch` | 3.6% | $8.17 | 34.07 |
| `transform` | Normalize fields | Data Factory | `ocr` | 1.6% | $3.28 | 7.01 |
| `redact` | Sensitive data filter | AI Language | `transform` | 2.2% | $2.87 | 7.02 |
| `data` | Hold notices and correspondence | Azure AI Search | `redact` | 17.9% | $28.71 | 40.87 |
| `embed` | Embedding encoder | Azure OpenAI | `data` | 1.8% | $4.93 | 15.03 |
| `vector` | Vector store | AI Search | `embed` | 1.3% | $4.58 | 9.01 |
| `search` | Source search | AI Search | `vector` | 1.6% | $3.46 | 8.01 |
| `app` | Query orchestration | Container Apps | `search`, `cache` | 20.1% | $84.00 | 35.88 |
| `model` | LLM inference | GPT-4o mini | `app` | 11.6% | $75.12 | 648.39 |
| `guard` | Guardrails | Content Safety | `model` | 9.1% | $5.22 | 28.28 |
| `approval` | Human approval | Logic Apps | `guard`, `identity` | 0.9% | $2.10 | 8.01 |
| `audit` | Audit trail | Blob Storage | `approval`, `identity` | 1.3% | $1.23 | 3.00 |
| `monitor` | Monitoring | Azure Monitor | `audit` | 3.7% | $13.45 | 6.02 |

</details>

- **Synthetic inputs.** `scope` takes `active`, `conflict`, `narrowed`. `notice_count` ranges from 1 to 7.
- **Sample record.** `{"example":"SIM-1-16883","scope":"active","notice_count":3,"authorized":true}`
- **Evaluation.** Conflicting notices · `scope = conflict`. Send both notices to counsel and keep the evidence manifest on hold.
- **FinOps.** `ocr` · Scanned pages / request × 2. 463,680 monthly units × $9.00 per million + $4.00 fixed = $8.17.
- **Monitoring.** `ocr` · Layout & OCR p95 for evidence manifest · Alert above 975 ms.
- **Acceptance exercise.** Withdraw one of two overlapping notices. Keep items covered by the second notice and remove access to unrelated documents.
- **Business target.** No out-of-scope document identifiers in the export and every retained item linked to an active notice.

### 105 Data erasure verification

[Studio](http://localhost:3000/#/studio/erasure-proof) · [Brief](http://localhost:3000/#/studio/erasure-proof/brief) · [Walkthrough](http://localhost:3000/#/studio/erasure-proof/build) · [Data](http://localhost:3000/#/lab/erasure-proof/data) · [Evals](http://localhost:3000/#/lab/erasure-proof/evals) · [Observability](http://localhost:3000/#/lab/erasure-proof/observe) · [FinOps](http://localhost:3000/#/lab/erasure-proof/cost) · [Back to index](#scenario-index)

Trace a personal data erasure request through downstream systems. Gather completion receipts from scoped APIs and require human approval before closing the request.

**Azure · GPT-4o mini · Advanced**

800 daily users or producers × 9 requests each. The design uses 1 service replica and 1 quota unit. Modeled peak demand reaches 1.50 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $381.06 | $1,400.00 | 1,637.02 ms | 4,500 ms | `model` · 27.6% |

**Critical path**

`client` → `gateway` → `identity` → `stream` → `redact` → `data` → `graph` → `search` → `app` → `tool` → `model` → `reconcile` → `guard` → `approval` → `audit` → `monitor`

<details>
<summary>Directed flow and component estimates · 18 components · 23 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 800 / day | Start | 1.4% | $0.00 | 30.04 |
| `gateway` | API gateway | API Management | `client` | 3.0% | $35.65 | 15.05 |
| `identity` | Purpose & access | Microsoft Entra ID | `gateway` | 2.0% | $15.80 | 12.02 |
| `stream` | Ordered event log | Stream Analytics | `identity` | 0.9% | $5.43 | 6.01 |
| `redact` | Sensitive data filter | AI Language | `stream` | 1.7% | $2.65 | 7.01 |
| `data` | Lineage and erasure receipts | Azure Storage | `redact` | 25.0% | $30.18 | 62.00 |
| `graph` | Relationship graph | Cosmos DB | `data` | 5.0% | $6.94 | 20.89 |
| `embed` | Embedding encoder | Azure OpenAI | `data` | 1.7% | $4.86 | 15.03 |
| `search` | Path search | AI Search | `graph`, `embed` | 1.5% | $3.43 | 8.01 |
| `app` | Task planner | Container Apps | `search` | 15.0% | $84.00 | 35.62 |
| `tool` | Read-only tools | Logic Apps | `app`, `data` | 1.9% | $2.56 | 16.03 |
| `model` | LLM inference | GPT-4o mini | `tool` | 27.6% | $165.89 | 1,373.09 |
| `reconcile` | Result reconciliation | Data Factory | `model`, `data` | 1.5% | $2.22 | 6.01 |
| `guard` | Guardrails | Content Safety | `reconcile` | 6.8% | $3.89 | 28.20 |
| `approval` | Human approval | Logic Apps | `guard`, `identity` | 1.7% | $2.18 | 8.01 |
| `notify` | Operations alert | Event Grid | `reconcile` | 1.4% | $1.13 | 4.01 |
| `audit` | Audit trail | Blob Storage | `approval`, `identity` | 0.9% | $1.17 | 3.00 |
| `monitor` | Monitoring | Azure Monitor | `audit`, `notify` | 2.7% | $13.08 | 6.02 |

</details>

- **Synthetic inputs.** `destination` takes `index`, `replica`, `archive`. `pending_receipts` ranges from 0 to 5.
- **Sample record.** `{"example":"SIM-1-73220","destination":"index","pending_receipts":4,"authorized":true}`
- **Evaluation.** Outstanding destinations · `pending_receipts ≥ 1`. Keep the case open and ask the privacy lead to verify missing receipts.
- **FinOps.** `graph` · Relationship expansions / request × 3. 648,000 monthly units × $3.00 per million + $5.00 fixed = $6.94.
- **Monitoring.** `stream` · Ordered event log p95 for closure recommendation · Alert above 675 ms.
- **Acceptance exercise.** Replay a duplicate receipt while a downstream system is offline. Keep the request open until every unique destination is accounted for.
- **Business target.** Every closure accounts for all in-scope copies and every legal exception has an owner.

### 106 Wildfire relief supply planning

[Studio](http://localhost:3000/#/studio/relief-depot) · [Brief](http://localhost:3000/#/studio/relief-depot/brief) · [Walkthrough](http://localhost:3000/#/studio/relief-depot/build) · [Data](http://localhost:3000/#/lab/relief-depot/data) · [Evals](http://localhost:3000/#/lab/relief-depot/evals) · [Observability](http://localhost:3000/#/lab/relief-depot/observe) · [FinOps](http://localhost:3000/#/lab/relief-depot/cost) · [Back to index](#scenario-index)

Help relief staff prepare a supply order proposal from live depot inventory and shelter requests during a wildfire. Require dispatcher approval for every transfer.

**Azure · GPT-4o mini · Advanced**

180 daily users or producers × 28 requests each. The design uses 1 service replica and 1 quota unit. Modeled peak demand reaches 1.05 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $313.72 | $1,350.00 | 1,597.97 ms | 5,500 ms | `model` · 19.3% |

**Critical path**

`client` → `gateway` → `identity` → `stream` → `data` → `enrich` → `rules` → `app` → `tool` → `model` → `guard` → `approval` → `ledger` → `audit` → `monitor`

<details>
<summary>Directed flow and component estimates · 16 components · 22 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 180 / day | Start | 1.0% | $0.00 | 30.03 |
| `gateway` | API gateway | API Management | `client` | 2.1% | $35.45 | 15.03 |
| `identity` | Identity | Microsoft Entra ID | `gateway` | 1.4% | $15.18 | 12.02 |
| `stream` | Ordered event log | Stream Analytics | `identity` | 0.7% | $5.30 | 6.00 |
| `data` | Depot stock and shelter requests | Azure Storage | `stream` | 17.5% | $28.63 | 61.27 |
| `enrich` | Live context | Functions | `data`, `identity` | 1.1% | $2.21 | 8.01 |
| `rules` | Policy checks | Functions | `enrich`, `identity` | 0.7% | $1.09 | 2.00 |
| `app` | Task planner | Container Apps | `rules` | 10.5% | $84.00 | 35.41 |
| `tool` | Bounded tool calls | Logic Apps | `app`, `data` | 2.6% | $2.79 | 22.69 |
| `model` | LLM inference | GPT-4o mini | `tool` | 19.3% | $116.12 | 1,354.34 |
| `guard` | Guardrails | Content Safety | `model` | 4.8% | $2.72 | 28.14 |
| `approval` | Human approval | Logic Apps | `guard`, `identity` | 0.7% | $2.08 | 8.01 |
| `notify` | Notification | Event Grid | `approval` | 1.0% | $1.09 | 4.00 |
| `ledger` | Usage accounting | Azure SQL | `approval` | 1.2% | $3.18 | 6.01 |
| `audit` | Audit trail | Blob Storage | `approval`, `identity`, `ledger` | 0.7% | $1.12 | 3.00 |
| `monitor` | Monitoring | Azure Monitor | `audit`, `notify` | 1.9% | $12.76 | 6.01 |

</details>

- **Synthetic inputs.** `supply` takes `water`, `blankets`, `lighting`. `snapshot_age_min` ranges from 0 to 30.
- **Sample record.** `{"example":"SIM-1-67128","supply":"lighting","snapshot_age_min":18,"authorized":true}`
- **Evaluation.** Stale depot count · `snapshot_age_min ≥ 15`. Refresh the stock snapshot and ask the depot lead to confirm available units.
- **FinOps.** `tool` · External tool calls / request × 2. 302,400 monthly units × $2.60 per million + $2.00 fixed = $2.79.
- **Monitoring.** `tool` · Bounded tool calls p95 for draft supply allocation · Alert above 1,650 ms.
- **Acceptance exercise.** Reserve the last pallet elsewhere after the proposal. Recheck availability at approval and surface the shortfall instead of issuing a duplicate.
- **Business target.** No approved allocation exceeds available stock and every request has a timestamp and owner.

### 107 Semiconductor wafer yield drift

[Studio](http://localhost:3000/#/studio/wafer-yield) · [Brief](http://localhost:3000/#/studio/wafer-yield/brief) · [Walkthrough](http://localhost:3000/#/studio/wafer-yield/build) · [Data](http://localhost:3000/#/lab/wafer-yield/data) · [Evals](http://localhost:3000/#/lab/wafer-yield/evals) · [Observability](http://localhost:3000/#/lab/wafer-yield/observe) · [FinOps](http://localhost:3000/#/lab/wafer-yield/cost) · [Back to index](#scenario-index)

Detect changes in wafer yield after an equipment recipe revision. Compare live sensor windows to a qualified reference lot and flag outliers for process engineers.

**Azure · XGBoost · Advanced**

620 daily users or producers × 75 requests each. The design uses 1 service replica and 1 quota unit. Modeled peak demand reaches 4.84 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $250.33 | $1,400.00 | 53.79 ms | 360 ms | `app` · 48.4% |

**Critical path**

`client` → `identity` → `stream` → `data` → `feature` → `app` → `model` → `reconcile` → `rules` → `evaluate` → `guard` → `monitor`

<details>
<summary>Directed flow and component estimates · 14 components · 17 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Edge producer | 620 / day | Start | 4.4% | $0.00 | 4.52 |
| `identity` | Identity | Microsoft Entra ID | `client` | 6.5% | $15.62 | 1.81 |
| `stream` | Ordered event log | Stream Analytics | `identity` | 3.0% | $7.79 | 0.90 |
| `data` | Lot measurements and recipe IDs | Azure ML | `stream` | 26.9% | $36.16 | 3.11 |
| `feature` | Feature service | Azure ML | `data` | 4.0% | $4.67 | 0.90 |
| `training` | Training pipeline | Azure ML | `feature` | 0.1% | $10.25 | 0.42 |
| `app` | Scoring service | Container Apps | `feature` | 48.4% | $84.00 | 5.74 |
| `model` | ML endpoint | XGBoost | `app`, `training` | 20.2% | $33.48 | 28.71 |
| `reconcile` | Result reconciliation | Data Factory | `model`, `data` | 4.8% | $3.40 | 0.90 |
| `rules` | Decision thresholds | Functions | `reconcile` | 3.0% | $1.84 | 0.30 |
| `evaluate` | Quality evaluation | AI Foundry | `rules`, `data` | 6.1% | $7.19 | 1.66 |
| `guard` | Guardrails | Content Safety | `evaluate` | 22.0% | $25.11 | 4.32 |
| `notify` | Operations alert | Event Grid | `evaluate` | 4.4% | $1.84 | 0.60 |
| `monitor` | Monitoring | Azure Monitor | `guard`, `notify` | 8.8% | $18.98 | 0.91 |

</details>

- **Synthetic inputs.** `chamber` takes `etch`, `coat`, `clean`. `yield_drop_bps` ranges from 0 to 450.
- **Sample record.** `{"example":"SIM-1-63316","chamber":"clean","yield_drop_bps":80,"authorized":true}`
- **Evaluation.** Yield shift · `yield_drop_bps ≥ 300`. Ask a process engineer to examine the chamber after a drop of 300 basis points.
- **FinOps.** `training` · Amortized training jobs / request × 0.02. 27,900 monthly units × $9.00 per million + $10.00 fixed = $10.25.
- **Monitoring.** `model` · ML endpoint p95 for drift warning · Alert above 234 ms.
- **Acceptance exercise.** Shift one chamber while keeping the plant average stable. Require an alert for the affected recipe and no alert for the control chamber.
- **Business target.** Detect at least 95% of confirmed excursions with fewer than two false alarms per hundred stable lots.

### 108 Streetlight repair prioritization

[Studio](http://localhost:3000/#/studio/streetlights) · [Brief](http://localhost:3000/#/studio/streetlights/brief) · [Walkthrough](http://localhost:3000/#/studio/streetlights/build) · [Data](http://localhost:3000/#/lab/streetlights/data) · [Evals](http://localhost:3000/#/lab/streetlights/evals) · [Observability](http://localhost:3000/#/lab/streetlights/observe) · [FinOps](http://localhost:3000/#/lab/streetlights/cost) · [Back to index](#scenario-index)

Predict streetlight repairs from nightly heartbeat gaps, recent maintenance and weather. Separate a district telemetry outage from individual lamp failures.

**Azure · XGBoost · Intermediate**

2,800 daily users or producers × 18 requests each. The design uses 1 service replica and 1 quota unit. Modeled peak demand reaches 5.25 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $314.75 | $1,550.00 | 58.83 ms | 850 ms | `app` · 52.5% |

**Critical path**

`client` → `gateway` → `identity` → `batch` → `data` → `rerank` → `enrich` → `feature` → `app` → `model` → `forecast` → `guard` → `archive` → `monitor`

<details>
<summary>Directed flow and component estimates · 17 components · 22 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 2,800 / day | Start | 4.8% | $0.00 | 4.52 |
| `gateway` | API gateway | API Management | `client` | 10.5% | $39.54 | 2.28 |
| `identity` | Identity | Microsoft Entra ID | `gateway` | 7.0% | $17.80 | 1.81 |
| `batch` | Job scheduler | Azure Batch | `identity` | 4.4% | $5.12 | 1.05 |
| `stream` | Event windows | Stream Analytics | `identity` | 3.3% | $8.02 | 0.90 |
| `data` | Lamp heartbeat history | Azure ML | `stream`, `batch` | 29.2% | $37.10 | 3.12 |
| `rerank` | Candidate ranking | AI Search | `data` | 5.3% | $7.54 | 1.81 |
| `enrich` | Session history | Functions | `rerank`, `identity` | 5.3% | $4.12 | 1.21 |
| `feature` | Windowed features | Azure ML | `enrich` | 4.4% | $4.81 | 0.90 |
| `training` | Training pipeline | Azure ML | `feature` | 0.2% | $10.27 | 0.42 |
| `app` | Scoring service | Container Apps | `feature` | 52.5% | $84.00 | 5.83 |
| `model` | ML endpoint | XGBoost | `app`, `training` | 21.9% | $36.29 | 28.78 |
| `forecast` | Forecast intervals | Azure ML | `model`, `feature` | 6.6% | $8.54 | 1.66 |
| `guard` | Guardrails | Content Safety | `forecast` | 23.9% | $27.22 | 4.33 |
| `notify` | Operations alert | Event Grid | `forecast` | 4.8% | $1.91 | 0.60 |
| `archive` | Revision archive | Blob Archive | `guard`, `data` | 4.4% | $2.91 | 0.60 |
| `monitor` | Monitoring | Azure Monitor | `archive`, `notify` | 9.5% | $19.56 | 0.91 |

</details>

- **Synthetic inputs.** `fixture` takes `road`, `path`, `square`. `silent_hours` ranges from 0 to 18.
- **Sample record.** `{"example":"SIM-1-83683","fixture":"road","silent_hours":18,"authorized":true}`
- **Evaluation.** Extended signal gap · `silent_hours ≥ 6`. Check the shared relay before recommending a fixture inspection.
- **FinOps.** `training` · Amortized training jobs / request × 0.02. 30,240 monthly units × $9.00 per million + $10.00 fixed = $10.27.
- **Monitoring.** `stream` · Event windows p95 for inspection shortlist · Alert above 128 ms.
- **Acceptance exercise.** Silence a relay and one independent lamp. Report the shared outage once and retain the separate inspection candidate.
- **Business target.** At least 85% of recommended inspections identify a fault and each district receives a weekly coverage report.

### 109 Accessible diagram descriptions

[Studio](http://localhost:3000/#/studio/accessible-diagrams) · [Brief](http://localhost:3000/#/studio/accessible-diagrams/brief) · [Walkthrough](http://localhost:3000/#/studio/accessible-diagrams/build) · [Data](http://localhost:3000/#/lab/accessible-diagrams/data) · [Evals](http://localhost:3000/#/lab/accessible-diagrams/evals) · [Observability](http://localhost:3000/#/lab/accessible-diagrams/observe) · [FinOps](http://localhost:3000/#/lab/accessible-diagrams/cost) · [Back to index](#scenario-index)

Draft short and long descriptions for scanned textbook charts. Compare image labels to the source table and ask a specialist to review differences before publication.

**Azure · GPT-4o mini · Intermediate**

330 daily users or producers × 27 requests each. The design uses 1 service replica and 1 quota unit. Modeled peak demand reaches 1.24 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $321.38 | $1,300.00 | 784.62 ms | 3,900 ms | `model` · 15.7% |

**Critical path**

`client` → `gateway` → `identity` → `ingest` → `ocr` → `transform` → `data` → `reconcile` → `app` → `model` → `guard` → `approval` → `delivery` → `monitor`

<details>
<summary>Directed flow and component estimates · 14 components · 14 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 330 / day | Start | 1.1% | $0.00 | 30.03 |
| `gateway` | API gateway | API Management | `client` | 2.5% | $35.80 | 15.04 |
| `identity` | Identity | Microsoft Entra ID | `gateway` | 1.7% | $15.33 | 12.02 |
| `ingest` | Media intake | Event Hubs | `identity` | 1.0% | $2.27 | 3.00 |
| `ocr` | Layout & OCR | Document Intel | `ingest` | 2.8% | $8.81 | 34.04 |
| `transform` | Frame processing | Data Factory | `ocr` | 1.2% | $3.32 | 7.01 |
| `data` | Chart images and source tables | Azure Storage | `transform` | 13.8% | $29.28 | 40.64 |
| `reconcile` | Source reconciliation | Data Factory | `data` | 1.2% | $2.27 | 6.01 |
| `app` | Workflow | Container Apps | `reconcile` | 12.4% | $84.00 | 35.49 |
| `model` | LLM inference | GPT-4o mini | `app` | 15.7% | $118.68 | 554.14 |
| `guard` | Guardrails | Content Safety | `model` | 5.6% | $4.81 | 28.17 |
| `approval` | Human approval | Logic Apps | `guard`, `identity` | 1.2% | $2.20 | 8.01 |
| `delivery` | Accessible chart description | Event Grid | `approval` | 1.0% | $1.27 | 5.01 |
| `monitor` | Monitoring | Azure Monitor | `delivery` | 2.3% | $13.34 | 6.01 |

</details>

- **Synthetic inputs.** `chart` takes `bar`, `line`, `scatter`. `unreadable_labels` ranges from 0 to 3.
- **Sample record.** `{"example":"SIM-1-59541","chart":"line","unreadable_labels":1,"authorized":true}`
- **Evaluation.** Unresolved labels · `unreadable_labels ≥ 1`. Have an accessibility editor verify unclear axis or legend text.
- **FinOps.** `ocr` · Scanned pages / request × 2. 534,600 monthly units × $9.00 per million + $4.00 fixed = $8.81.
- **Monitoring.** `ocr` · Layout & OCR p95 for accessible chart description · Alert above 975 ms.
- **Acceptance exercise.** Use a chart with a reversed vertical scale and a negative value. Verify both appear correctly in the long description.
- **Business target.** All axis units and trend directions match the source in the reviewed sample.

### 110 Maritime shift handover

[Studio](http://localhost:3000/#/studio/marine-handover) · [Brief](http://localhost:3000/#/studio/marine-handover/brief) · [Walkthrough](http://localhost:3000/#/studio/marine-handover/build) · [Data](http://localhost:3000/#/lab/marine-handover/data) · [Evals](http://localhost:3000/#/lab/marine-handover/evals) · [Observability](http://localhost:3000/#/lab/marine-handover/observe) · [FinOps](http://localhost:3000/#/lab/marine-handover/cost) · [Back to index](#scenario-index)

Align authorized voice recordings and equipment images with a vessel log. Draft a time-ordered handover for the incoming officer and mark uncertain timestamps.

**Azure · GPT-4o mini · Advanced**

650 daily users or producers × 8 requests each. The design uses 1 service replica and 1 quota unit. Modeled peak demand reaches 0.72 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $275.77 | $1,200.00 | 806.71 ms | 4,200 ms | `model` · 9.2% |

**Critical path**

`client` → `gateway` → `identity` → `batch` → `queue` → `transcribe` → `transform` → `data` → `app` → `model` → `rules` → `evaluate` → `guard` → `approval` → `delivery` → `audit` → `monitor`

<details>
<summary>Directed flow and component estimates · 18 components · 21 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 650 / day | Start | 0.7% | $0.00 | 30.02 |
| `gateway` | API gateway | API Management | `client` | 1.4% | $35.47 | 15.02 |
| `identity` | Identity | Microsoft Entra ID | `gateway` | 1.0% | $15.65 | 12.01 |
| `batch` | Job scheduler | Azure Batch | `identity` | 0.6% | $3.22 | 7.00 |
| `ingest` | Media intake | Event Hubs | `identity` | 0.6% | $2.16 | 3.00 |
| `queue` | Durable work queue | Service Bus | `ingest`, `batch` | 0.5% | $1.06 | 4.00 |
| `transcribe` | Speech recognition | AI Speech | `queue` | 2.4% | $9.74 | 43.41 |
| `transform` | Frame processing | Data Factory | `transcribe` | 0.7% | $3.19 | 7.01 |
| `data` | Voice notes and deck images | Azure Storage | `transform` | 8.0% | $27.50 | 40.35 |
| `app` | Workflow | Container Apps | `data` | 7.2% | $84.00 | 35.27 |
| `model` | LLM inference | GPT-4o mini | `app` | 9.2% | $69.26 | 549.49 |
| `rules` | Output rules | Functions | `model` | 0.5% | $1.09 | 2.00 |
| `evaluate` | Quality evaluation | AI Foundry | `rules`, `data` | 0.9% | $3.47 | 11.01 |
| `guard` | Guardrails | Content Safety | `evaluate` | 3.3% | $2.81 | 28.10 |
| `approval` | Human approval | Logic Apps | `guard`, `identity` | 0.6% | $2.09 | 8.00 |
| `delivery` | Shift evidence timeline | Event Grid | `approval` | 0.6% | $1.16 | 5.00 |
| `audit` | Audit trail | Blob Storage | `delivery`, `identity` | 0.5% | $1.12 | 3.00 |
| `monitor` | Monitoring | Azure Monitor | `audit` | 1.3% | $12.78 | 6.01 |

</details>

- **Synthetic inputs.** `device` takes `recorder`, `camera`, `bridge`. `offset_seconds_abs` ranges from 0 to 150.
- **Sample record.** `{"example":"SIM-1-28638","device":"recorder","offset_seconds_abs":74,"authorized":true}`
- **Evaluation.** Device clock disagreement · `offset_seconds_abs ≥ 60`. Require the watch officer to confirm the offset before pairing the evidence.
- **FinOps.** `transcribe` · Speech segments / request × 3. 468,000 monthly units × $8.00 per million + $6.00 fixed = $9.74.
- **Monitoring.** `transcribe` · Speech recognition p95 for shift evidence timeline · Alert above 1,176 ms.
- **Acceptance exercise.** Move the camera clock two minutes forward across midnight. Keep the pair unresolved until the officer confirms the offset.
- **Business target.** Every handover item links to a source timestamp and all unresolved time discrepancies receive review.

### 111 Research grant feedback drafting

[Studio](http://localhost:3000/#/studio/grant-feedback) · [Brief](http://localhost:3000/#/studio/grant-feedback/brief) · [Walkthrough](http://localhost:3000/#/studio/grant-feedback/build) · [Data](http://localhost:3000/#/lab/grant-feedback/data) · [Evals](http://localhost:3000/#/lab/grant-feedback/evals) · [Observability](http://localhost:3000/#/lab/grant-feedback/observe) · [FinOps](http://localhost:3000/#/lab/grant-feedback/cost) · [Back to index](#scenario-index)

Draft applicant feedback from confidential panel comments and approved rubric scores. Preserve disagreements and remove reviewer identities before release.

**Azure · GPT-4o mini · Intermediate**

460 daily users or producers × 11 requests each. The design uses 1 service replica and 1 quota unit. Modeled peak demand reaches 0.88 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $314.69 | $1,100.00 | 1,623.07 ms | 5,200 ms | `model` · 10.4% |

**Critical path**

`client` → `gateway` → `identity` → `redact` → `data` → `embed` → `vector` → `search` → `rules` → `app` → `model` → `guard` → `approval` → `audit` → `monitor`

<details>
<summary>Directed flow and component estimates · 18 components · 23 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 460 / day | Start | 0.8% | $0.00 | 30.02 |
| `gateway` | API gateway | API Management | `client` | 1.8% | $35.46 | 15.03 |
| `identity` | Purpose & access | Microsoft Entra ID | `gateway` | 1.2% | $15.46 | 12.01 |
| `cache` | Scoped cache | Azure Redis | `identity` | 1.4% | $14.30 | 4.01 |
| `redact` | Sensitive data filter | AI Language | `identity` | 1.0% | $2.46 | 7.01 |
| `data` | Panel notes and rubric | Azure Storage | `redact` | 4.6% | $26.15 | 20.10 |
| `embed` | Embedding encoder | Azure OpenAI | `data` | 0.9% | $4.58 | 15.01 |
| `vector` | Vector store | AI Search | `embed` | 0.7% | $4.36 | 9.01 |
| `index` | Field index | AI Search | `data` | 0.8% | $3.26 | 6.01 |
| `search` | Hybrid search | AI Search | `vector`, `index` | 0.8% | $3.29 | 8.01 |
| `registry` | Version registry | Azure ML | `search` | 0.6% | $2.09 | 3.00 |
| `rules` | Policy checks | Functions | `search`, `identity` | 0.5% | $1.09 | 2.00 |
| `app` | Query orchestration | Container Apps | `rules`, `cache` | 8.8% | $84.00 | 35.34 |
| `model` | LLM inference | GPT-4o mini | `app`, `registry` | 10.4% | $99.50 | 1,424.40 |
| `guard` | Guardrails | Content Safety | `model` | 4.0% | $2.73 | 28.12 |
| `approval` | Human approval | Logic Apps | `guard`, `identity` | 0.6% | $2.08 | 8.00 |
| `audit` | Audit trail | Blob Storage | `approval`, `identity` | 0.5% | $1.12 | 3.00 |
| `monitor` | Monitoring | Azure Monitor | `audit` | 1.6% | $12.76 | 6.01 |

</details>

- **Synthetic inputs.** `criterion` takes `scope`, `methods`, `impact`. `score_spread` ranges from 0 to 5.
- **Sample record.** `{"example":"SIM-1-51146","criterion":"methods","score_spread":1,"authorized":true}`
- **Evaluation.** Panel score spread · `score_spread ≥ 3`. Ask the chair to verify that dissenting views survived the draft.
- **FinOps.** `vector` · Vector queries / request × 1. 144,210 monthly units × $2.50 per million + $4.00 fixed = $4.36.
- **Monitoring.** `vector` · Vector store p95 for applicant feedback draft · Alert above 832 ms.
- **Acceptance exercise.** Include conflicting scores and a distinctive affiliation in the notes. Preserve the disagreement while withholding the affiliation.
- **Business target.** Every released observation maps to the rubric and no reviewer identity appears in the draft.

### 112 Product recall notice drafting

[Studio](http://localhost:3000/#/studio/recall-notice) · [Brief](http://localhost:3000/#/studio/recall-notice/brief) · [Walkthrough](http://localhost:3000/#/studio/recall-notice/build) · [Data](http://localhost:3000/#/lab/recall-notice/data) · [Evals](http://localhost:3000/#/lab/recall-notice/evals) · [Observability](http://localhost:3000/#/lab/recall-notice/observe) · [FinOps](http://localhost:3000/#/lab/recall-notice/cost) · [Back to index](#scenario-index)

Draft multilingual recall notices from approved batch identifiers and a signed remedy. Verify regional wording and route exceptions to a human editor before any channel release.

**Azure · GPT-4o mini · Advanced**

120 daily users or producers × 16 requests each. The design uses 1 service replica and 1 quota unit. Modeled peak demand reaches 0.33 requests per second.

| 30-day spend | Budget | Modeled p95 | Target | Highest utilization |
| ---: | ---: | ---: | ---: | --- |
| $237.26 | $1,150.00 | 1,590.53 ms | 5,100 ms | `model` · 4.0% |

**Critical path**

`client` → `gateway` → `identity` → `batch` → `data` → `app` → `router` → `model` → `reconcile` → `guard` → `approval` → `notify` → `monitor`

<details>
<summary>Directed flow and component estimates · 15 components · 19 dependencies</summary>

| ID | Component | Service or profile | Waits for | Use | 30 days | Time (ms) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| `client` | Request source | 120 / day | Start | 0.3% | $0.00 | 30.01 |
| `gateway` | API gateway | API Management | `client` | 0.7% | $35.17 | 15.01 |
| `identity` | Identity | Microsoft Entra ID | `gateway` | 0.4% | $15.12 | 12.01 |
| `cache` | Scoped cache | Azure Redis | `identity` | 0.5% | $14.12 | 4.00 |
| `batch` | Job scheduler | Azure Batch | `identity` | 0.3% | $3.08 | 7.00 |
| `data` | Approved recall register | Azure Storage | `batch` | 1.8% | $25.44 | 20.04 |
| `registry` | Version registry | Azure ML | `data` | 0.2% | $2.03 | 3.00 |
| `app` | Workflow | Container Apps | `data`, `cache` | 3.3% | $84.00 | 35.12 |
| `router` | Model selection | API Management | `app` | 0.2% | $2.05 | 3.00 |
| `model` | LLM inference | GPT-4o mini | `router`, `registry` | 4.0% | $37.76 | 1,413.80 |
| `reconcile` | Result reconciliation | Data Factory | `model`, `data` | 0.6% | $2.11 | 8.49 |
| `guard` | Guardrails | Content Safety | `reconcile` | 1.5% | $1.04 | 28.04 |
| `approval` | Human approval | Logic Apps | `guard`, `identity` | 0.1% | $2.02 | 8.00 |
| `notify` | Notification | Event Grid | `approval` | 0.3% | $1.03 | 4.00 |
| `monitor` | Monitoring | Azure Monitor | `approval`, `notify` | 0.6% | $12.29 | 6.00 |

</details>

- **Synthetic inputs.** `lot_check` takes `matched`, `mismatch`, `verified`. `affected_lots` ranges from 1 to 24.
- **Sample record.** `{"example":"SIM-1-57981","lot_check":"mismatch","affected_lots":23,"authorized":true}`
- **Evaluation.** Lot identifier mismatch · `lot_check = mismatch`. Withhold the draft and verify every lot against the signed recall register.
- **FinOps.** `reconcile` · Matched records / request × 2. 109,440 monthly units × $1.00 per million + $2.00 fixed = $2.11.
- **Monitoring.** `reconcile` · Result reconciliation p95 for regional notice drafts · Alert above 918 ms.
- **Acceptance exercise.** Supply two nonconsecutive lots with a shared prefix. Verify exact identifiers and exclude the lot in between in every language.
- **Business target.** All affected lots and remedy instructions are preserved across every reviewed locale.

## Regenerate the inventory

From the project root, run `node_modules/.bin/tsx scripts/architectures.ts` after changing the catalog, pricing, planning rules or simulator. Add `--check` to detect stale output without rewriting it. The check compares sorted directed edges independently of labels and reconciles component spend and critical path timing for every case.

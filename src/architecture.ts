import { readBlueprint, type Blueprint } from '../blueprint.mjs'
import type { Scenario } from './catalog'
import type { Config } from './engine'
import { localBlueprint } from './localAgents'

export type Role =
  'client' | 'identity' | 'gateway' | 'guard' | 'app' | 'data' | 'cache' | 'model' | 'monitor'
type Profile = [
  role: Role,
  setup: number,
  rate: number,
  capacity: number,
  ms: number,
  purpose: string,
  azure: string,
  aws: string,
  gcp: string,
  portable: string,
]
// Illustrative operations. Rates are per million work units, setup per replica.
// Service names explain responsibility. These are not live SKU prices.
export const operations: Record<string, Profile> = {
  ingest: [
    'gateway',
    2,
    1,
    120,
    3,
    'Validate source envelopes and attach a stable event identifier',
    'Event Hubs',
    'Kinesis',
    'Pub/Sub',
    'Kafka',
  ],
  queue: [
    'gateway',
    1,
    0.4,
    160,
    4,
    'Buffer bursts and isolate poison messages for replay',
    'Service Bus',
    'SQS',
    'Cloud Tasks',
    'RabbitMQ',
  ],
  stream: [
    'gateway',
    5,
    2,
    160,
    6,
    'Order events by entity, enforce a watermark and bound lateness',
    'Stream Analytics',
    'Managed Flink',
    'Dataflow',
    'Flink',
  ],
  transform: [
    'app',
    3,
    1.2,
    100,
    7,
    'Convert input fields to a versioned canonical schema',
    'Data Factory',
    'Glue',
    'Dataflow',
    'Beam',
  ],
  redact: [
    'guard',
    2,
    3,
    90,
    7,
    'Mask identifiers before sending content outside its trust boundary',
    'AI Language',
    'Comprehend',
    'Sensitive Data',
    'Local DLP',
  ],
  embed: [
    'model',
    4,
    4,
    90,
    15,
    'Encode permitted source segments and retain the embedding version',
    'Azure OpenAI',
    'Titan Embeddings',
    'Vertex AI',
    'Local encoder',
  ],
  rerank: [
    'model',
    3,
    3,
    100,
    12,
    'Rescore retrieved candidates against the original query',
    'AI Search',
    'Bedrock Rerank',
    'Vertex AI Search',
    'Cross-encoder',
  ],
  feature: [
    'data',
    3,
    1.2,
    120,
    6,
    'Join point-in-time features without future information',
    'Azure ML',
    'Feature Store',
    'Vertex AI',
    'Feast',
  ],
  rules: [
    'guard',
    1,
    0.6,
    160,
    2,
    'Enforce deterministic policy thresholds before releasing an action',
    'Functions',
    'Lambda',
    'Cloud Run',
    'Policy engine',
  ],
  tool: [
    'app',
    2,
    2.6,
    80,
    16,
    'Execute scoped tool calls with a retry budget and idempotency key',
    'Logic Apps',
    'Step Functions',
    'Workflows',
    'Temporal',
  ],
  approval: [
    'identity',
    2,
    1,
    75,
    8,
    'Enqueue exceptions for an independent reviewer and capture the outcome',
    'Logic Apps',
    'Step Functions',
    'Workflows',
    'Review queue',
  ],
  audit: [
    'monitor',
    1,
    0.8,
    160,
    3,
    'Write an immutable receipt with the decision and model version',
    'Blob Storage',
    'S3 Object Lock',
    'Cloud Storage',
    'Append-only log',
  ],
  delivery: [
    'gateway',
    1,
    1,
    120,
    5,
    'Deliver a validated outcome and record acknowledgement',
    'Event Grid',
    'EventBridge',
    'Eventarc',
    'Event bus',
  ],
  archive: [
    'data',
    2,
    0.6,
    120,
    4,
    'Apply retention and deletion rules to versioned artifacts',
    'Blob Archive',
    'S3 Glacier',
    'Archive Storage',
    'Object storage',
  ],
  training: [
    'model',
    10,
    9,
    70,
    20,
    'Submit a versioned training job and track its lineage',
    'Azure ML',
    'SageMaker',
    'Vertex AI',
    'Kubeflow',
  ],
  registry: [
    'data',
    2,
    0.6,
    130,
    3,
    'Resolve an approved model version and rollback target',
    'Azure ML',
    'Model Registry',
    'Vertex AI',
    'MLflow',
  ],
  evaluate: [
    'monitor',
    3,
    3,
    80,
    11,
    'Run checks against held-out records and publish slice-level results',
    'AI Foundry',
    'Bedrock Evals',
    'Vertex AI',
    'Eval worker',
  ],
  router: [
    'gateway',
    2,
    1,
    140,
    3,
    'Choose a healthy model endpoint with enough capacity and the right region',
    'API Management',
    'API Gateway',
    'Apigee',
    'Envoy',
  ],
  index: [
    'data',
    3,
    1.8,
    100,
    6,
    'Update searchable fields and remove stale source revisions',
    'AI Search',
    'OpenSearch',
    'Vertex AI Search',
    'OpenSearch',
  ],
  ocr: [
    'model',
    4,
    9,
    90,
    24,
    'Extract page text with bounding boxes and confidence scores',
    'Document Intel',
    'Textract',
    'Document AI',
    'Tesseract',
  ],
  transcribe: [
    'model',
    6,
    8,
    90,
    25,
    'Transcribe audio segments and retain speaker and time offsets',
    'AI Speech',
    'Transcribe',
    'Speech-to-Text',
    'Speech worker',
  ],
  reconcile: [
    'app',
    2,
    1,
    100,
    6,
    'Match independent records and flag unexplained variances',
    'Data Factory',
    'Glue',
    'BigQuery',
    'SQL worker',
  ],
  batch: [
    'app',
    3,
    1.4,
    120,
    7,
    'Schedule bounded work partitions and checkpoint progress',
    'Azure Batch',
    'AWS Batch',
    'Cloud Batch',
    'Batch jobs',
  ],
  notify: [
    'gateway',
    1,
    0.6,
    110,
    4,
    'Route an alert to its owner and suppress duplicate notifications',
    'Event Grid',
    'SNS',
    'Pub/Sub',
    'Alertmanager',
  ],
  vector: [
    'data',
    4,
    2.5,
    120,
    9,
    'Search nearest permitted vectors and retain source references',
    'AI Search',
    'OpenSearch',
    'Vector Search',
    'pgvector',
  ],
  graph: [
    'data',
    5,
    3,
    90,
    12,
    'Traverse relationships within the permitted entity scope',
    'Cosmos DB',
    'Neptune',
    'Spanner Graph',
    'Graph store',
  ],
  search: [
    'data',
    3,
    2,
    100,
    8,
    'Retrieve relevant records with filters for tenant and effective time',
    'AI Search',
    'OpenSearch',
    'Vertex AI Search',
    'OpenSearch',
  ],
  ledger: [
    'data',
    3,
    1.2,
    90,
    6,
    'Commit a balanced journal entry exactly once and retain its receipt',
    'Azure SQL',
    'Aurora',
    'Spanner',
    'PostgreSQL',
  ],
  twin: [
    'app',
    6,
    4,
    90,
    14,
    'Project alternate states without mutating the operational source',
    'Digital Twins',
    'IoT TwinMaker',
    'Cloud Run',
    'State simulator',
  ],
  enrich: [
    'app',
    2,
    1.4,
    100,
    8,
    'Resolve related entities and attach source and freshness metadata',
    'Functions',
    'Lambda',
    'Cloud Run',
    'Lookup service',
  ],
  forecast: [
    'model',
    4,
    3,
    80,
    11,
    'Compute a time-bounded forecast with an uncertainty interval',
    'Azure ML',
    'SageMaker',
    'Vertex AI',
    'Forecast worker',
  ],
}

export function service(id: string, provider: Config['provider']) {
  const p = operations[id]
  return p[provider === 'Azure' ? 6 : provider === 'AWS' ? 7 : provider === 'GCP' ? 8 : 9]
}
export function condition(plan: Blueprint) {
  const rule = plan.evaluation
  return (
    plan.schema[rule.field] + ' ' + { gte: '≥', lte: '≤', equals: '=' }[rule.operator] + ' ' + rule.value
  )
}

function build(s: Scenario, c: Config) {
  const plan = readBlueprint(c.generated ?? localBlueprint(s, c))
  const nodes = plan.nodes.map((n) => ({ ...n, role: operations[n.id]?.[0] ?? (n.id as Role) }))
  // Infrastructure selected after a plan was generated is still explicit in the execution graph.
  function insert(id: string, label: string, before: string) {
    if (nodes.some((n) => n.id === id)) return
    const i = nodes.findIndex((n) => n.id === before)
    const target = nodes[i]
    nodes.splice(i, 0, { id, label, after: target.after, role: id as Role })
    target.after = [id]
  }
  if (c.provider === 'Hybrid') insert('gateway', 'Private gateway', 'app')
  if (c.cache > 0) insert('cache', 'Response cache', 'app')
  const edges = nodes.flatMap((n) => n.after.map((parent) => [parent, n.id] as [string, string]))
  const keys = nodes.map((n) => n.id)
  const byId = Object.fromEntries(nodes.map((n) => [n.id, n]))
  return { ...plan, nodes, edges, keys, byId }
}
export type Architecture = ReturnType<typeof build>
const compiled = new WeakMap<Scenario, Map<string, Architecture>>()
export function architecture(s: Scenario, c: Config) {
  const key = JSON.stringify([
    c.generated,
    c.provider,
    c.cache > 0,
    c.guardrails,
    c.failover,
    c.users,
    c.requests,
    c.latency,
    c.budget,
    c.peak,
  ])
  let cache = compiled.get(s)
  if (!cache) {
    cache = new Map()
    compiled.set(s, cache)
  }
  const existing = cache.get(key)
  if (existing) return existing
  const plan = build(s, c)
  if (cache.size >= 16) cache.delete(cache.keys().next().value!)
  cache.set(key, plan)
  return plan
}

// Longest dependency path. Sibling services can overlap. A join waits for the last predecessor.
export function schedule(a: Architecture, durations: Record<string, number>) {
  const starts: Record<string, number> = {}
  const ends: Record<string, number> = {}
  const prev: Record<string, string> = {}
  let last = 'client'
  for (const { id, after } of a.nodes) {
    const latest = after.reduce((best, k) => (!best || ends[k] > ends[best] ? k : best), '')
    prev[id] = latest
    starts[id] = ends[latest] ?? 0
    ends[id] = starts[id] + durations[id]
    if (ends[id] > ends[last]) last = id
  }
  const critical: string[] = []
  for (let id = last; id; id = prev[id]) if (durations[id] > 0) critical.unshift(id)
  return { starts, critical, latency: ends[last] }
}
export function isBackend(id: string) {
  return (
    id === 'data' ||
    id === 'model' ||
    (Boolean(operations[id]) &&
      !['ingest', 'queue', 'stream', 'redact', 'approval', 'audit', 'delivery', 'notify'].includes(id))
  )
}

// The generator samples each category and integer uniformly. Lab traces use
// the actual record. Aggregate estimates assume clean inputs before injections.
export function reviewFraction({ schema, evaluation }: Blueprint) {
  if (evaluation.operator === 'equals') return 1 / schema.choices.length
  const { min, max } = schema
  const threshold = Number(evaluation.value)
  const count =
    evaluation.operator === 'gte' ? max - Math.ceil(threshold) + 1 : Math.floor(threshold) - min + 1
  return count / (max - min + 1)
}

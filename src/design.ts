import { architecture, operations, service, condition } from './architecture'
import { readBlueprint } from '../blueprint.mjs'
import { readCustom, type Custom } from './custom'
import { scenarios, type Scenario } from './catalog'
import { defaults, models, simulate, type Config, type Part } from './engine'

export type Result = ReturnType<typeof simulate>
type Revision = Pick<Scenario, 'brief' | 'stages' | 'metric' | 'source' | 'action' | 'risk' | 'test'>
export function readRevision(s: Revision): Revision {
  const { brief, stages, metric, source, action, risk, test } = s
  return { brief, stages, metric, source, action, risk, test }
}
export type Design = {
  revision?: Revision
  custom?: Custom
  id: string
  config: Config
  checks: Record<string, string>
  achieved: number[]
}
export type Saved = Design & { name: string; savedAt: string }
export const fresh = (s: Scenario): Design => ({
  ...(s.id.startsWith('custom-') ? { custom: readCustom(s) } : {}),
  id: s.id,
  config: defaults(s),
  checks: {},
  achieved: [],
})
export const fmt = (num: number, maximumFractionDigits = 1) =>
  num.toLocaleString('en-US', { maximumFractionDigits })
export const usd = (n: number) => '$' + fmt(n, n < 10 ? 2 : 0)
export const time = (n: number) => (n >= 1000 ? fmt(n / 1000, 2) + ' s' : fmt(n, 0) + ' ms')
export const providers = ['Azure', 'AWS', 'GCP', 'Cloud agnostic', 'Hybrid'] as const
export const failures = ['None', 'Traffic spike', 'Model outage', 'Slow database', 'Cache offline'] as const
export const fields = {
  users: ['Daily users', 1, 1000000000],
  requests: ['Requests per user / day', 1, 1000000],
  input: ['Input tokens', 1, 32000],
  output: ['Output tokens', 1, 32000],
  peak: ['Peak traffic factor', 1, 100],
  replicas: ['Service replicas', 1, 128],
  quota: ['Model quota multiplier', 1, 64],
  cache: ['Cache hit rate (%)', 0, 100],
  budget: ['Monthly budget (USD)', 1, 1000000000],
  latency: ['P95 target (ms)', 1, 86400000],
  load: ['Load multiplier', 0.1, 20],
} as const
export function details(s: Scenario, c: Config) {
  const vendor = (...names: [string, string, string, string, string]) =>
    names[providers.indexOf(c.provider)]
  const isML = s.family === 'ML'
  const pattern = {
    RAG: ['RAG orchestrator', 'Hybrid retrieval', 'Vector index'],
    Agents: ['AI agent', 'Tool routing', 'Tool store'],
    Platform: ['AI router', 'Policy routing', 'Registry'],
    ML: ['ML pipeline', 'Feature scoring', 'Feature store'],
    Multimodal: ['Media pipeline', 'Media processing', 'Object store'],
    'Generative AI': ['Orchestrator', 'Prompt assembly', 'Context store'],
  }[s.family]
  const tech: Record<Part, [string, string, string, string]> = {
    client: [
      isML ? 'Producers' : 'Users',
      fmt(c.users, 0) + ' / day',
      s.brief,
      'Check accessibility, consent and how users can request help.',
    ],
    gateway: [
      'API gateway',
      vendor('API Management', 'API Gateway', 'Cloud Endpoints', 'Envoy', 'Private link'),
      'Validate the caller and enforce a tenant-specific rate limit. Reject excess traffic with a retry interval.',
      'Bound request sizes and isolate client quotas.',
    ],
    identity: [
      'Identity',
      vendor('Microsoft Entra ID', 'Amazon Cognito', 'Identity Platform', 'OIDC broker', 'Federated IAM'),
      s.stages[0],
      'Use short-lived tokens, verify the audience and fetch current entitlements.',
    ],
    app: [
      pattern[0],
      vendor('Container Apps', 'AWS Fargate', 'Cloud Run', 'Kubernetes', 'Private cluster'),
      s.stages[2],
      pattern[1] + ' should run with scoped credentials, deadlines and bounded retries.',
    ],
    guard: [
      'Guardrails',
      c.guardrails
        ? vendor('Content Safety', 'Bedrock Guardrails', 'Model Armor', 'Policy engine', 'Local DLP')
        : 'Bypassed',
      'Apply data loss prevention, validate inputs and verify outputs before release. ' + s.risk,
      'Route ambiguous cases to a human. Keep deterministic permissions outside the model.',
    ],
    model: [
      isML ? 'ML endpoint' : 'LLM inference',
      c.model,
      'Produce the proposed output. ' + s.action + '. ' + s.metric + '.',
      'Use a versioned deployment and a tested fallback. Benchmark quality again after changing the model.',
    ],
    data: [
      pattern[2],
      isML
        ? vendor('Azure ML', 'SageMaker', 'Vertex AI', 'Feature service', 'Private features')
        : s.family === 'RAG'
          ? vendor('Azure AI Search', 'OpenSearch', 'Vertex AI Search', 'pgvector', 'Private index')
          : vendor('Azure Storage', 'Amazon S3', 'Cloud Storage', 'Object storage', 'Private storage'),
      s.source + '. ' + s.stages[1],
      'Enforce retention, tenant filters and encryption at the data layer.',
    ],
    cache: [
      'Cache',
      vendor('Azure Redis', 'ElastiCache', 'Memorystore', 'Valkey', 'Private cache'),
      'Reuse eligible results only within the same tenant, permissions, source revision and model version.',
      'Purge stale entries after access changes. Do not cache actions or sensitive responses.',
    ],
    monitor: [
      'Monitoring',
      vendor('Azure Monitor', 'CloudWatch', 'Cloud Monitoring', 'OpenTelemetry', 'Private collector'),
      s.stages[3],
      'Define alert ownership and sample redacted traces. ' + s.test,
    ],
  }
  if (c.provider === 'Hybrid') {
    tech.gateway[2] +=
      ' Keep source records, entitlements and caches in the private zone. Only minimized, policy-checked requests may cross the link to the hosted endpoint.'
    tech.model[3] +=
      ' Check that hosted inference is allowed for this data class. Test private-link failure before release.'
  }
  if (c.provider === 'Cloud agnostic')
    tech.app[3] +=
      ' Keep the inference API portable and prove the same workload can run in a second environment.'
  const plan = architecture(s, c)
  const result: typeof tech = {}
  for (const node of plan.nodes) {
    const k = node.id
    const operation = operations[k]
    const info: (typeof tech)[string] = tech[k] ?? [
      node.label,
      service(k, c.provider),
      operation[5] + '. ' + s.source + ' → ' + s.action + '.',
      'Validate the dependency with a controlled outage and replay a known record.',
    ]
    info[0] = node.label
    if (k === plan.finops.node)
      info[2] +=
        ' ' +
        plan.finops.driver +
        ' · ' +
        (c.driverUnits ?? plan.finops.units) +
        ' units per request on this path.'
    if (k === plan.monitoring.node)
      info[3] += ' Alert on ' + plan.monitoring.signal + ' above ' + plan.monitoring.thresholdMs + ' ms.'
    result[k] = info
  }
  return result
}

export const controls = [
  ['Identity & isolation', 'Record the tenant boundary, least-privilege role and a negative access test.'],
  [
    'Privacy & residency',
    'Classify the inputs. Identify permitted regions, retention, deletion and redaction rules.',
  ],
  [
    'Responsible AI',
    'Document limitations, adverse impacts, quality thresholds, bias evaluation and appeal paths.',
  ],
  [
    'Human oversight',
    'Name the accountable decision maker. Test abstention, explicit approval and escalation.',
  ],
  [
    'Data & model lineage',
    'Identify approved source revisions, model and prompt versions, licenses and change history.',
  ],
  [
    'Operational resilience',
    'Test partial failure, rollback, recovery time and recovery point objectives.',
  ],
  [
    'Observability & response',
    'Record a trace redaction test, alert channel, incident owner and response playbook.',
  ],
  [
    'Financial accountability',
    'Assign a cost centre, confirm provider rates and document a spend threshold.',
  ],
] as const

export function goals(s: Scenario, c: Config, r: Result, achieved: readonly number[] = []) {
  // Serving a fully cached workload exercises neither the primary nor the standby.
  const modelTraffic = c.failure === 'Model outage' && r.parts.model.demand > 0
  return [
    ['Exercise peak traffic', 'Set the load multiplier to at least 3×.', c.load >= 3],
    [
      'Restore capacity',
      'At 3× load or higher, keep all parts below 100% with no errors. Increase quota and replicas under Advanced settings.',
      c.load >= 3 && r.util < 100 && r.error === 0,
    ],
    [
      'Lose the primary model',
      'Set cache hits below 100%, disable failover and inject a model outage. Confirm that requests fail.',
      modelTraffic && !c.failover && !r.fault && r.error > 0,
    ],
    [
      'Prove the fallback',
      'First lose the primary model. Keep the outage active, enable failover and serve uncached requests with no errors.',
      achieved.includes(2) && modelTraffic && c.failover && r.error === 0,
    ],
    [
      'Pass the design review',
      'Return to normal conditions at 1× or more, meet the original budget and latency, and record evidence for all eight controls. ' +
        s.test,
      c.failure === 'None' && c.load >= 1 && r.healthy && r.cost <= s.budget && r.latency <= s.latency,
    ],
  ] as const
}
export function validated(raw: unknown): Design {
  if (!raw || typeof raw !== 'object') throw Error('Expected a design file.')
  const d = raw as Design
  const created = d.custom ? readCustom(d.custom) : undefined
  if (created && created.id !== d.id) throw Error('Invalid custom scenario ID')
  const s = scenarios.find((x) => x.id === d.id) ?? created
  if (!s || !d.config) throw Error('Unknown scenario or invalid design file.')
  const c = d.config
  const cfg = defaults(s)
  for (const key of Object.keys(fields) as (keyof typeof fields)[]) {
    const [, min, max] = fields[key]
    const value = c[key]
    if (
      !Number.isFinite(value) ||
      value < min ||
      value > max ||
      (key !== 'load' && !Number.isInteger(value))
    )
      throw Error('Out of range: ' + key)
    cfg[key] = value
  }
  if (
    !providers.includes(c.provider) ||
    !failures.includes(c.failure) ||
    !models.some((m) => m.name === c.model && m.ml === (s.family === 'ML')) ||
    typeof c.failover !== 'boolean' ||
    typeof c.guardrails !== 'boolean'
  )
    throw Error('Unsupported model or simulation settings.')
  Object.assign(cfg, {
    provider: c.provider,
    failure: c.failure,
    model: c.model,
    failover: c.failover,
    guardrails: c.guardrails,
  })
  if (c.generated) cfg.generated = readBlueprint(c.generated)
  if (c.generationReview && typeof c.generationReview === 'string')
    cfg.generationReview = c.generationReview.slice(0, 3000)
  if (c.skipReview === true) cfg.skipReview = true
  if (c.driverUnits !== undefined) {
    if (!Number.isFinite(c.driverUnits) || c.driverUnits < 0.01 || c.driverUnits > 1000)
      throw Error('Invalid work units')
    cfg.driverUnits = c.driverUnits
  }
  const checks: Record<string, string> = {}
  controls.forEach((_, i) => {
    const note = d.checks?.[i]
    if (typeof note === 'string' && note.trim()) checks[i] = note.slice(0, 500)
  })
  const achieved = [0, 1, 2, 3, 4].filter((n) => Array.isArray(d.achieved) && d.achieved.includes(n))
  const result: Design = { ...fresh(s), config: cfg, checks, achieved }
  if (d.revision) {
    const revision = readCustom({
      ...s,
      ...readRevision(d.revision),
      id: 'custom-validated-case',
      review: 'Revised draft',
      origin: cfg.generated ? 'Live agent' : 'Local planner',
    })
    result.revision = readRevision(revision)
  }
  const effective = result.revision ? { ...s, ...result.revision } : s
  if (typeof c.nodeFault === 'string' && architecture(effective, cfg).keys.includes(c.nodeFault))
    cfg.nodeFault = c.nodeFault
  return result
}
export function download(name: string, content: string, type = 'text/plain') {
  const a = document.createElement('a')
  const url = URL.createObjectURL(new Blob([content], { type }))
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
export function report(s: Scenario, d: Design) {
  const c = d.config,
    r = simulate(s, c),
    parts = details(s, c)
  const note = (str: string) =>
    str
      .replace(/[<>]/g, '')
      .replace(/[\r\n]/g, ' ')
      .replace(/[\\[\]*_!|]/g, '\\$&')
  return [
    '# ' + note(s.title),
    '',
    'Design review • ' + new Date().toISOString().slice(0, 10),
    '',
    note(s.brief),
    '',
    s.family + ' · ' + note(s.industry) + ' · ' + s.level,
    '',
    '## Success and risk',
    '',
    note(s.metric) + '.',
    '',
    note(s.risk),
    '',
    note(s.test),
    '',
    '## Proposed flow',
    '',
    ...s.stages.flatMap((x, i) => [i + 1 + '. ' + note(x), '']),
    ...(d.custom ? ['## Design rationale', '', note(d.custom.review), ''] : []),
    '## Simulation',
    '',
    'Illustrative 30-day USD forecast. No traffic was sent. Confirm supplier prices, regional availability and measured service levels before approval.',
    '',
    '- Monthly cost ' + usd(r.cost) + ' vs ' + usd(c.budget) + ' budget',
    '- P95 ' + time(r.latency) + ' vs ' + time(c.latency) + ' target',
    '- Peak demand ' + fmt(r.rps, 2) + ' requests/s',
    '- Peak utilization ' + fmt(r.util) + '%',
    '- Error rate ' + fmt(r.error) + '%',
    '',
    '| Component | Example service | USD/month | Demand | Limit | Unit |',
    '|---|---|---:|---:|---:|---|',
    ...r.architecture.keys.map((k) =>
      [
        '',
        ...parts[k].slice(0, 2).map(note),
        r.parts[k].cost.toFixed(2),
        fmt(r.parts[k].demand, 3),
        fmt(r.parts[k].limit, 3),
        r.parts[k].unit,
        '',
      ].join('|'),
    ),
    '',
    '## Dependencies and checks',
    '',
    ...r.architecture.nodes.map(
      (n) => '- ' + note(n.label) + ' ← ' + (n.after.map((p) => note(parts[p][0])).join(', ') || 'Start'),
    ),
    '',
    'Review rule · ' + note(condition(r.architecture)) + ' → ' + note(r.architecture.evaluation.action),
    '',
    'Cost driver · ' + note(r.architecture.finops.driver) + ' × ' + r.expense.units,
    '',
    'Monitor · ' +
      note(r.architecture.monitoring.signal) +
      ' above ' +
      r.architecture.monitoring.thresholdMs +
      ' ms',
    '',
    ...(c.generationReview ? [note(c.generationReview), ''] : []),
    '## Next checks',
    '',
    ...r.tips.map((t) => '- ' + t),
    '',
    '## Review evidence (self-reported)',
    '',
    ...controls.map(([title], i) => '- ' + title + ' — ' + note(d.checks[i] || 'Pending')),
    '',
    '## Model inputs',
    '',
    ...Object.entries(c)
      .filter(([k]) => !['generated', 'generationReview'].includes(k))
      .map(([k, v]) => '- ' + (fields[k as keyof typeof fields]?.[0] || k) + ' = ' + note(String(v))),
  ].join('\n')
}

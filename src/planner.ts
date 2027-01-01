import type { Scenario } from './catalog'
import { fields, providers } from './design'
import { defaults, models, simulate, type Config } from './engine'

export type Brief = {
  brief: string
  industry: string
  family: Scenario['family']
  provider: Config['provider']
  users: number
  requests: number
  budget: number
  latency: number
}

type Pattern = {
  source: string
  action: string
  risk: string
  test: string
  measure: string
  prepare: string
  decide: string
}

// Explicit rules keep every assumption auditable and every plan reproducible offline.
const patterns: Record<Scenario['family'], Pattern> = {
  RAG: {
    source: 'documents',
    action: 'answer',
    risk: 'a stale or inaccessible passage could support a misleading answer',
    test: 'Remove access to the highest-ranked source and repeat the question. Require fresh citations or an abstention.',
    measure: 'At least 95% of sampled claims supported by authorized citations',
    prepare:
      'Index section boundaries, effective dates and access lists. Combine exact terms with semantic retrieval.',
    decide: 'Rerank permitted passages, cite each material claim and abstain on conflicting sources.',
  },
  Agents: {
    source: 'records',
    action: 'proposal',
    risk: 'a tool timeout could trigger a second action after the first one succeeded',
    test: 'Drop a tool acknowledgement and retry. Verify one committed action, its approval and a stable operation ID.',
    measure: 'Zero duplicate side effects across retry and timeout tests',
    prepare:
      'Separate read tools from write tools. Validate argument schemas and record the source revision.',
    decide:
      'Limit tool calls, require independent approval for consequential changes and reuse the operation ID during retries.',
  },
  ML: {
    source: 'features',
    action: 'estimate',
    risk: 'a shift in input distributions could conceal poor performance on a smaller population',
    test: 'Replay a later period with missing features. Require uncertain cases to follow a reviewed fallback.',
    measure: 'Meet or exceed the approved baseline on every critical evaluation slice',
    prepare: 'Join features as of prediction time and reserve a later period for validation.',
    decide:
      'Check feature freshness, score with a pinned model and defer uncertain predictions to a reviewer.',
  },
  Platform: {
    source: 'traces',
    action: 'report',
    risk: 'shared quotas could let one tenant consume another team’s serving capacity',
    test: 'Overload a single tenant. Verify fair admission, bounded retries and independent cost attribution.',
    measure: 'At least 99% successful requests for unaffected tenants during a burst',
    prepare: 'Attach tenant, endpoint and rate-card versions to redacted operational events.',
    decide:
      'Apply scoped quotas, route within approved regions and isolate failing endpoints with a circuit breaker.',
  },
  Multimodal: {
    source: 'media',
    action: 'findings',
    risk: 'missing or degraded media could yield apparently complete results',
    test: 'Replace an input with a degraded sample. Require a quality warning and a traceable review request.',
    measure: 'At least 95% agreement with reviewers on the annotated evaluation set',
    prepare:
      'Check consent and media quality, then retain source offsets and segment IDs through preprocessing.',
    decide: 'Link findings to original segments and route low-confidence results to an operator.',
  },
  'Generative AI': {
    source: 'examples',
    action: 'draft',
    risk: 'a fluent draft could introduce unsupported facts or unauthorized commitments',
    test: 'Omit a required fact from the input. Verify the draft requests that fact and stays pending review.',
    measure: 'Every material claim in the release sample verified by a reviewer',
    prepare:
      'Collect approved examples, required fields and source facts with their permitted reuse terms.',
    decide:
      'Validate structured output, compare claims with the supplied facts and hold publication for owner approval.',
  },
}

// Domain controls refine the architecture pattern without a remote classifier.
const domains: [RegExp, string, string, string][] = [
  [
    /\b(invoices?|payables?)\b/i,
    'Supplier invoices',
    'Invoice',
    'Reconcile quantities against approved orders and isolate beneficiary changes.',
  ],
  [
    /\b(claims?|adjusters?)\b/i,
    'Claim histories',
    'Claim',
    'Use the effective policy version and refer settlement questions to an adjuster.',
  ],
  [
    /\b(fraud|payments?|transactions?)\b/i,
    'Transaction events',
    'Transaction',
    'Tokenize account references and keep authorization in a separate policy service.',
  ],
  [
    /\b(policies|policy|handbook)\b/i,
    'Policy revisions',
    'Policy',
    'Check the governing jurisdiction and effective date before surfacing a clause.',
  ],
  [
    /\b(churn|retention)\b/i,
    'Subscription history',
    'Retention',
    'Exclude activity recorded after cancellation and respect outreach permissions.',
  ],
  [
    /\b(stock|inventory|replenishment|demand)\b/i,
    'Sales and inventory',
    'Demand',
    'Mark periods with no available stock to avoid mistaking missing supply for low demand.',
  ],
  [
    /\b(sensor\w*|maintenance|telemetry)\b/i,
    'Equipment telemetry',
    'Equipment',
    'Validate units and flag missing readings separately from equipment failures.',
  ],
  [
    /\b(incident\w*|alarms?|outages?)\b/i,
    'Incident records',
    'Incident',
    'Deduplicate correlated alerts and preserve the original event timestamps.',
  ],
  [
    /\b(costs?|finops|billing|spend)\b/i,
    'Billing and usage',
    'Spend',
    'Reconcile allocated charges to billing totals and separate unattributed usage.',
  ],
  [
    /\b(patient\w*|clinical|medical)\b/i,
    'Authorized care records',
    'Care record',
    'Verify consent and keep clinical decisions with qualified staff.',
  ],
  [
    /\b(audio|speech|voice|call recordings?|contact center|call cent(er|re))\b/i,
    'Consented audio',
    'Call',
    'Remove payment details at transcription and discard context when callers change.',
  ],
  [
    /\b(images?|photos?|camera\w*|vision)\b/i,
    'Labeled images',
    'Image',
    'Reject unreadable frames and retain coordinates for human inspection.',
  ],
  [
    /\b(pdf|pdfs|contracts?)\b/i,
    'Document sections',
    'Document',
    'Preserve original page numbers and verify the revision before quoting a passage.',
  ],
]
const regulated =
  /bank|insur|health|medical|financ|pharma|clinical|credit|patient|privacy|personal|sensitive|confidential|\bpii\b/i
const clean = (s: string) =>
  s
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
const format = (v: number) => v.toLocaleString('en-US', { maximumFractionDigits: 2 })
const initialRequest =
  /^(?:(?:please|we need|i want|i need|need|to|create|design|build|implement|a|an|the|ai|assistant|agent|system|that|can|help me)\s+)+/i
const genericWords =
  /^(a|an|the|highly|available|chatbot|can|that|need|with|using|from|for|to|our|by|in|and|or|into|via|on|of|their|model|assistant|agent|data|ai|we|use|automate|detect|review|generate|predict|check|monitor|answer|recommend|identify|analyze|analyse|my|your|help|please|provide|platform|improve|create|app|new|process|requests?)$/i

function describe(input: Brief): Scenario {
  const { family, provider, users, requests, budget, latency } = input
  if (typeof input.brief !== 'string' || typeof input.industry !== 'string')
    throw new RangeError('Enter a valid brief and industry.')
  const industry = clean(input.industry)
  const brief = clean(input.brief)
  if (!industry || !/[\p{L}\p{N}]/u.test(brief)) throw new RangeError('Enter an industry and a use case.')
  if (industry.length > 80 || brief.length > 2500)
    throw new RangeError('Use up to 80 characters for the industry and 2,500 for the brief.')
  if (!Object.hasOwn(patterns, family) || !providers.includes(provider))
    throw new RangeError('Choose a supported family and provider.')
  for (const key of ['users', 'requests', 'budget', 'latency'] as const) {
    const [name, min, max] = fields[key]
    if (!Number.isInteger(input[key]) || input[key] < min || input[key] > max)
      throw new RangeError(
        name + ' must be a whole number between ' + format(min) + ' and ' + format(max) + '.',
      )
  }

  const pattern = patterns[family]
  const first = brief
    .split(/[.!?\n]/)[0]
    .replace(initialRequest, '')
    .split(/\s+(?:using|based on|from|with|so that|by)\s+/i)[0]
  const phrase = first.match(/[\p{L}\p{N}][\p{L}\p{N}’-]*/gu) ?? []
  const headline = phrase.slice(0, 8)
  while (headline.length > 1 && headline.join(' ').length > 58) headline.pop()
  const title = capital(
    headline
      .join(' ')
      .replace(/\s+(the|of|for|and|to|a|in)$/i, '')
      .slice(0, 58) || industry + ' ' + family,
  )
  const subject =
    phrase
      .filter((w) => !genericWords.test(w))
      .slice(0, 2)
      .join(' ') || industry
  const domain = domains.find(([matches]) => matches.test(brief))
  const topic = domain?.[2] ?? capital(subject.length <= 15 ? subject : subject.split(' ')[0].slice(0, 15))
  const source = domain?.[1] ?? topic + ' ' + pattern.source
  const action = topic + ' ' + pattern.action
  const sensitive = regulated.test(industry + ' ' + brief)
  const boundary =
    provider === 'Hybrid'
      ? 'Keep raw inputs private and check the outbound payload before it crosses the private link.'
      : provider === 'Cloud agnostic'
        ? 'Use portable identity and data contracts, then test a second deployment target.'
        : 'Verify ' + provider + ' service availability and residency in the target region.'
  const daily = format(users * requests)
  return {
    id: 'custom',
    title,
    family,
    industry,
    brief,
    users,
    requests,
    budget,
    latency,
    source,
    action,
    level:
      sensitive || family === 'Agents' || provider === 'Hybrid' || users * requests > 100000
        ? 'Advanced'
        : 'Intermediate',
    risk:
      'In “' +
      title +
      '”, ' +
      pattern.risk +
      '.' +
      (sensitive
        ? ' Keep sensitive fields out of traces and require an authorized reviewer for consequential decisions.'
        : ''),
    metric: pattern.measure + ' for “' + title + '” at ' + daily + ' requests per day',
    test:
      'Use synthetic ' +
      industry +
      ' inputs for “' +
      title +
      '”. ' +
      pattern.test +
      ' Repeat at a 3× peak and compare p95 with ' +
      format(latency) +
      ' ms.',
    stages: [
      'Define who can use “' +
        title +
        '” in ' +
        industry +
        '. Authenticate ' +
        format(users) +
        ' daily callers and enforce purpose-specific access. ' +
        boundary,
      'Proposed input for “' +
        title +
        '” — ' +
        source +
        '. ' +
        pattern.prepare +
        (domain ? ' ' + domain[3] : '') +
        (sensitive ? ' Minimize identifying fields before processing.' : ''),
      'Prepare “' + action + '” on ' + provider + '. ' + pattern.decide,
      'Replay ' +
        daily +
        ' requests per day for “' +
        title +
        '” and a 3× burst. Track failed requests, the ' +
        format(latency) +
        ' ms p95 target and the $' +
        format(budget) +
        ' monthly limit. Review quality separately before release.',
    ],
  }
}

function compatible(s: Scenario) {
  const usesVision = /\b(image\w*|photo\w*|vision|camera\w*|video|x-ray)\b/i.test(s.brief)
  return models.filter((m) => {
    if (s.family === 'ML') return m.ml && usesVision === (m.name === 'MobileNetV3')
    if (s.family === 'Multimodal') return !m.ml && !m.name.startsWith('Llama')
    return !m.ml
  })
}

// Probe the simulator at one replica and one quota unit. Demand is independent
// of provisioned capacity, so its utilization reveals the required unit counts.
function candidates(s: Scenario, provider: Config['provider'], generated?: Config['generated']) {
  const baseline = defaults(s)
  const needsStandby =
    !/\b(no|without|disable) (failover|standby)\b/i.test(s.brief) &&
    /\b(failover|standby|high availability|highly available|no downtime|disaster recovery|outage resilience)\b/i.test(
      s.brief,
    )
  const disallowCache =
    regulated.test(s.industry + ' ' + s.brief) ||
    /\b(private|sensitive|personal|real[- ]time|live|uncached|no cache|no caching|pii|confidential)\b/i.test(
      s.brief,
    )
  const base = {
    ...baseline,
    ...(generated ? { generated } : {}),
    provider,
    cache:
      disallowCache || (generated && !generated.nodes.some((n) => n.id === 'cache')) ? 0 : baseline.cache,
    failover: needsStandby,
  }
  const { parts } = simulate(s, { ...base, replicas: 1, quota: 1 })
  const service = Math.max(
    ...Object.entries(parts)
      .filter(([name]) => name !== 'model')
      .map(([, p]) => p.util),
  )
  const units = (util: number, limit: number) => [
    ...new Set(
      [99, 85, 70, 50, 33, 25, 15, 8, 4]
        .map((target) => Math.min(limit, Math.max(1, Math.ceil(util / target))))
        .concat(limit),
    ),
  ]
  const replicas = units(service, fields.replicas[2])
  const quota = units(parts.model.util, fields.quota[2])
  return compatible(s).flatMap((m) =>
    replicas.flatMap((r) => quota.map((q) => ({ ...base, model: m.name, replicas: r, quota: q }))),
  )
}

type Run = ReturnType<typeof simulate>
function quality(r: Run, c: Config) {
  // First protect capacity, then compare normalized overshoot of both targets.
  return [
    r.healthy ? 0 : r.util < 100 ? 1 : 2,
    r.error,
    Math.max(0, r.latency / c.latency - 1) + Math.max(0, r.cost / c.budget - 1),
  ]
}

function rank(s: Scenario, config: Config) {
  const normal = simulate(s, config)
  const burst = simulate(s, { ...config, failure: 'Traffic spike' })
  return {
    config,
    normal,
    burst,
    scores: [
      ...quality(normal, config),
      ...quality(burst, config),
      normal.cost,
      config.quota,
      normal.latency,
    ],
  }
}

/** Compare options locally. A transient spike and sustained demand have different bills. */
export function plan(
  input: Brief,
  existing?: Scenario,
  generated?: Config['generated'],
): {
  scenario: Scenario
  config: Config
  review: string
  alternatives: number
} {
  const scenario = existing
    ? {
        ...existing,
        ...(input.brief.trim() !== existing.brief.trim() && !generated
          ? { ...describe(input), id: existing.id, title: existing.title }
          : {}),
        users: input.users,
        requests: input.requests,
        budget: input.budget,
        latency: input.latency,
        brief: input.brief,
      }
    : describe(input)
  const options = candidates(scenario, input.provider, generated).map((c) => rank(scenario, c))
  options.sort((a, b) => {
    for (let i = 0; i < a.scores.length; i++)
      if (a.scores[i] !== b.scores[i]) return a.scores[i] - b.scores[i]
    return 0
  })
  const { config, normal, burst } = options[0]
  const sustained = simulate(scenario, { ...config, load: 3 })
  const recommendation = !normal.healthy
    ? 'No tested profile meets all base targets. ' + normal.tips.join(' ')
    : !burst.healthy
      ? 'To absorb bursts, ' +
        (burst.tips.slice(1).join(' ') || burst.tips[0]).replace(/^./, (c) => c.toLowerCase())
      : 'Validate output quality on held-out examples and confirm regional quotas before reserving capacity.'
  const cheapest = options.filter((o) => o.normal.healthy).sort((a, b) => a.normal.cost - b.normal.cost)[0]
  const review = [
    'Local rules compared ' +
      options.length +
      ' configurations for ' +
      format(config.users * config.requests) +
      ' requests per day. Normal capacity, budget and p95 come first, then a 3× burst, then monthly cost and quota.',
    config.model +
      ' on ' +
      config.provider +
      ' with ' +
      config.replicas +
      ' service replica' +
      (config.replicas === 1 ? '' : 's') +
      ' and ' +
      config.quota +
      ' quota unit' +
      (config.quota === 1 ? '' : 's') +
      ' ' +
      (normal.healthy ? 'meets' : 'misses') +
      ' the base targets at $' +
      format(normal.cost) +
      '/month and ' +
      format(normal.latency) +
      ' ms p95.',
    'Assumed cache hit rate is ' +
      config.cache +
      '%. Standby routing is ' +
      (config.failover ? 'enabled' : 'off') +
      '.',
    'A 3× peak at unchanged daily volume ' +
      (burst.healthy ? 'meets' : 'misses') +
      ' targets with ' +
      format(burst.error) +
      '% errors and ' +
      format(burst.latency) +
      ' ms p95. Sustained 3× volume costs an estimated $' +
      format(sustained.cost) +
      '/month.',
    cheapest && cheapest.normal.cost < normal.cost
      ? 'The cheapest viable base configuration saves $' +
        format(normal.cost - cheapest.normal.cost) +
        '/month but at peak has ' +
        format(cheapest.burst.error) +
        '% errors and ' +
        format(cheapest.burst.latency) +
        ' ms p95.'
      : '',
    recommendation,
    'Rates and service availability are assumptions. Model quality is unscored.',
  ]
    .filter(Boolean)
    .join(' ')
  return { scenario, config, review, alternatives: options.length }
}

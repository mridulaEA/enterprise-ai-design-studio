import type { Blueprint } from '../blueprint.mjs'
import { workshopFor } from './workshops'
import { getSchema } from './records'
import { scenarios, type Scenario } from './catalog'
import type { Config } from './engine'

// Inspect business requirements, not catalog identifiers. Generic workshop steps
// and prospective failure tests should not change the normal production path.
function requirements(s: Scenario, c: Config) {
  const text = [s.title, s.brief, s.source, s.action].join(' ').toLowerCase()
  const has = (re: RegExp) => re.test(text)
  const averageRps = (c.users * c.requests) / 86400
  const sensitive =
    /bank|insur|health|human resources|pharma|financ|life sciences/i.test(s.industry) ||
    has(/personal data|private|confidential|\bpii\b|protected|patient|regulated|sensitive/)
  const audio = has(/\bvoice|speech|phone|transcri|call stream|contact cent|audio|caption|recording/)
  const image = has(
    /camera|image|video|radiograph|artwork|\bvision|visual|frames|dashcam|creative|photograph|photos/,
  )
  const scan = has(
    /\bscan(?:ned|ning|s)?\b|\bocr\b|\bpdf\b|drawing|archive|bid document|invoice|document intake/,
  )
  const stream = has(
    /\blive |real.time|stream|sensor|telemetry|arrivals?|event feed|clicks?|transaction risk|cell site|\bmeters?\b|alert|dashcam|on a moving|\biot\b/,
  )
  const batch = has(
    /nightly|batch|aggregate|morning|daily |overnight|month|schedule[d ]|training job|reconcile|recordings|archive/,
  )
  const graph = has(/dependency|dependencies|\bgraph|lineage|ownership|downstream|syndicat|migration wave/)
  const temporal = has(
    /forecast|seasonal|remaining time|arrival window|predict|demand|time series|failure|earl[y ]|anomal|breakdown/,
  )
  const synthetic = has(/synthetic|simulat|rehears|sandbox|digital twin|stress scenario/)
  const evaluation = has(
    /evaluat|benchmark|scorecard|challenger|rollout|prompt release|canary|quality review|shadow mode|held.out/,
  )
  const finance = has(
    /finops|billing|payments?|pricing|costs?|budget|\bspend\b|quotes?|ledger|charges?|priced|rate card|prices?|credits?|usage limits/,
  )
  const external = has(
    /inventory|availability|slots?|\bbook|calendar|shipment|carrier|vendor|stock|portal|registry|sales|order[s ]|supplier|weather|\bapi\b/,
  )
  const write = has(
    /submit|reservations?|booking|rebook|payment|updat[e ]|exchange|return|commit|room change|issuing|enroll|deliver[y ]|purchase|send|transfer|change order/,
  )
  const human = has(
    /reviewer|human|approv|operator|specialist|\baudit\b|escalat|discrepanc|assess|manual\b|sign.off|uncertain|steward|staff|claims?|clinical|officer|qualified/,
  )
  const lowLatency = c.latency <= 400 || has(/\bedge |on.device|offline|limited connectivity/)
  const highLoad = averageRps > 1
  const retrieval =
    s.family === 'RAG' ||
    has(
      /cited|citations?|retriev|search|source links|knowledge|wiki|manuals|polic(?:ies|y)|agreements|runbooks|\breferences\b|requirements|clauses/,
    )
  const memory = has(
    /conversation|continuit|across weeks|history|turns|remember|resume a|collaborat|session|co.writer/,
  )
  const monitoring = has(
    /observability|monitor|latency|metrics|trace|error|backlog|stale|delay|detect|outage|incident|anomal|drift|heartbeat|warning/,
  )
  const training = has(
    /training (?:job|queue|platform|data|environment|and inference)|train a |fine.tun|model version|rollout|learning|online rank|release process|classifier|adapt a model|inference queues/,
  )
  const tools =
    s.family === 'Agents' || has(/tool call|\btools\b|\bagentic\b|calls? an api|workflow|code change/)
  return {
    text,
    averageRps,
    sensitive,
    audio,
    image,
    scan,
    stream,
    batch,
    graph,
    temporal,
    synthetic,
    evaluation,
    finance,
    external,
    write,
    human,
    lowLatency,
    highLoad,
    retrieval,
    memory,
    monitoring,
    training,
    tools,
  }
}

type Need = ReturnType<typeof requirements>
type Kind = Blueprint['nodes'][number]['id']
type Schema = Blueprint['schema']

// Reuse a relevant domain's data contract for new briefs. The wiring still
// comes from the requested operations, rather than from the matched example.
const analogousInputs: [RegExp, string][] = [
  [/invoice|accounts payable/, 'invoices'],
  [/fraud|transaction risk/, 'fraud'],
  [/storm|catastrophe/, 'storm-claims'],
  [/claims?/, 'claims'],
  [/credit|loan/, 'credit'],
  [/consumer churn|subscriber|churn|retention plan/, 'churn'],
  [/solar/, 'solar-drift'],
  [/turbine/, 'turbine'],
  [/vehicle charg|ev charg/, 'charging'],
  [/sensor|predictive maintenance|equipment health/, 'maintenance'],
  [/defect|factory|inspection line/, 'quality'],
  [/camera|road hazard/, 'roads'],
  [/image|photo|product listing/, 'catalog-merge'],
  [/voice|phone|audio|call cent|speech/, 'contact'],
  [/video|recording/, 'lectures'],
  [/scan|\bocr\b/, 'pages'],
  [/\bpdf\b/, 'pdf'],
  [/grocery|inventory|replenish/, 'grocery'],
  [/forecast|demand/, 'energy'],
  [/delivery|eta\b/, 'eta'],
  [/flight|airline|baggage/, 'airline'],
  [/freight|supply chain/, 'supply'],
  [/security|alert triage/, 'security'],
  [/tracing|telemetry|latency|observability/, 'traces'],
  [/incident|runbook/, 'on-call'],
  [/ticket|help desk/, 'tickets'],
  [/translation|translate/, 'translate'],
  [/price|cost|finops|spend|billing/, 'allocation'],
  [/contract|regulat/, 'compliance'],
  [/policy|policies|handbook|knowledge base/, 'knowledge'],
  [/appointment/, 'reception'],
  [/\bcode\b|coding/, 'review'],
  [/gpu|accelerator/, 'accelerator'],
  [/tenant/, 'widget'],
  [/lineage|ownership/, 'ownership'],
]

function dataContract(s: Scenario, r: Need) {
  const original = !s.id.startsWith('custom') && scenarios.find((x) => x.id === s.id)
  if (original && original.brief === s.brief) return getSchema(s)
  const match =
    analogousInputs.find(([test]) => test.test(s.brief.toLowerCase())) ??
    analogousInputs.find(([test]) => test.test(r.text))
  return getSchema(match ? { ...s, id: match[1] } : s)
}

function architecture(s: Scenario, c: Config, r: Need) {
  const ml = s.family === 'ML'
  const platform = s.family === 'Platform'
  const conversational = /chat|questions?|turns|assistant|interactive|bot\b/.test(r.text)
  const file = r.scan || r.audio || r.image
  const regulatedWrite = r.write && (r.tools || r.sensitive)
  const archival = /archiv|version|edition|records|documents?|retention|custody/.test(r.text)
  const comparison = /compar|match|verif|reconcil|merg|check|discrep|correction|balance/.test(r.text)
  const publicService = /\bpublic\b|anonymous|visitor|shopper|passenger information/.test(r.text)
  const broadcast = /notif|warn|alert|email|dispatch|publish|channel|report|escalat|briefing/.test(r.text)
  const search = /search|discover|index|lookup|queries|find |locate|similar|matching|link/.test(r.text)
  const workflow = /workflow|order|task|submit|schedule|proposal|plan|job\b|worker|process|booking/.test(
    r.text,
  )
  const gated = r.human && (!ml || r.sensitive || regulatedWrite)
  const separateReads = !r.stream && !r.batch && !file && !ml && !r.synthetic
  const sessionCache = c.cache > 0 || s.id === 'knowledge'
  const constrainedSpend = c.budget / (c.users * c.requests * 30) < (ml ? 0.00005 : 0.0015)

  // Rank applicable capabilities to fit the readable diagram limit. Important
  // boundaries and actually configured services take precedence over conveniences.
  const offers: [Kind, boolean, number][] = [
    ['gateway', c.provider === 'Hybrid' || !r.lowLatency || r.sensitive, 100],
    ['identity', r.sensitive || !publicService || regulatedWrite, 99],
    ['cache', sessionCache, 100],
    [
      'router',
      c.failover || platform || /gateway|endpoint|route|provider/.test(r.text),
      c.failover ? 100 : 52,
    ],
    ['redact', r.sensitive && (file || conversational || !ml), 92],
    ['approval', gated || regulatedWrite, 94],
    ['audit', r.sensitive || regulatedWrite || /evidence|audit|traceab/.test(r.text), 83],
    ['twin', r.synthetic, 97],
    ['ocr', r.scan, 96],
    ['transcribe', r.audio, 96],
    [
      'ingest',
      file || r.training || archival || r.retrieval || /feed|source|event|upload/.test(r.text),
      48,
    ],
    ['stream', r.stream, 84],
    [
      'queue',
      (r.highLoad && !r.lowLatency) || (r.batch && workflow) || /queue|backlog|asynchron/.test(r.text),
      75,
    ],
    ['batch', r.batch && !r.lowLatency, 77],
    [
      'transform',
      file || /normaliz|alignment|contract|harmoniz|extract|schema|clean/.test(r.text),
      file ? 73 : 56,
    ],
    ['feature', ml, 90],
    [
      'training',
      r.training || (ml && /calibrat|adapti|classif|retrain|drift|predict|continuously/.test(r.text)),
      78,
    ],
    [
      'registry',
      r.training || r.evaluation || /deployment|version|model registry|release/.test(r.text),
      62,
    ],
    ['graph', r.graph, 95],
    ['embed', (r.retrieval && !r.graph) || /deduplicat|similarity|recommend/.test(r.text), 81],
    ['vector', r.retrieval && !r.graph, 82],
    ['index', search || archival || (r.retrieval && r.graph), 64],
    ['search', search || r.graph || (r.retrieval && !r.tools), 70],
    ['rerank', s.family === 'RAG' || /rank|recommend|shortlist/.test(r.text), 68],
    ['enrich', r.external || r.memory, 70],
    ['tool', r.tools, 96],
    ['forecast', r.temporal && ml, 80],
    [
      'evaluate',
      r.evaluation || r.training || /quality|drift|precision|accuracy|uncertain/.test(r.text),
      r.evaluation ? 95 : 65,
    ],
    ['reconcile', comparison, 76],
    [
      'rules',
      r.write ||
        r.sensitive ||
        platform ||
        workflow ||
        /limit|regulat|permission|eligib|cost|budget/.test(r.text),
      63,
    ],
    ['ledger', r.finance || constrainedSpend || regulatedWrite, r.finance ? 88 : 53],
    ['delivery', !broadcast && (!ml || workflow || r.lowLatency), 44],
    ['notify', broadcast || r.monitoring, 69],
    ['archive', archival || r.memory, 55],
  ]
  const selected = new Set(
    offers
      .filter((x) => x[1])
      .sort((a, b) => b[2] - a[2])
      .slice(0, 12)
      .map((x) => x[0]),
  )
  // At least one priced operation must survive even for a sparse or novel brief.
  if (!costs.some(([id]) => selected.has(id))) {
    if (selected.size === 12) selected.delete([...selected].at(-1)!)
    selected.add('delivery')
  }
  const nodes: Blueprint['nodes'] = []
  function node(id: Kind, label: string, ...after: Kind[]) {
    nodes.push({ id, label: label.trim().slice(0, 36).trim(), after: [...new Set(after)] })
    return id
  }
  function step(id: Kind, label: string, from: Kind, ...also: Kind[]) {
    return selected.has(id) ? node(id, label, from, ...also) : from
  }
  const source = node(
    'client',
    r.lowLatency
      ? 'Edge producer'
      : r.synthetic
        ? 'Scenario input'
        : conversational
          ? 'Conversation'
          : 'Request source',
  )
  const edge = step('gateway', r.highLoad ? 'Admission control' : 'API gateway', source)
  const auth = step('identity', r.sensitive ? 'Purpose & access' : 'Identity', edge)
  const cache = step('cache', r.memory ? 'Session cache' : 'Scoped cache', auth)
  const origin = step('twin', 'Scenario generator', auth)
  const schedule = step('batch', 'Job scheduler', origin)
  const events = step('stream', r.temporal ? 'Event windows' : 'Ordered event log', origin)
  const feed = step('ingest', file ? 'Media intake' : 'Source connectors', events)
  const queued = step('queue', 'Durable work queue', feed, ...(schedule !== origin ? [schedule] : []))
  const input = queued === feed && schedule !== origin && feed === origin ? schedule : queued
  const audio = step('transcribe', 'Speech recognition', input)
  const pages = step('ocr', 'Layout & OCR', input)
  const media = step(
    'transform',
    r.image ? 'Frame processing' : r.audio ? 'Time alignment' : 'Normalize fields',
    pages !== input ? pages : audio,
    ...(audio !== input && pages !== input ? [audio] : []),
  )
  const clean = step('redact', 'Sensitive data filter', media)
  const extras: Kind[] = []
  if (schedule !== origin && !selected.has('queue') && feed !== origin) extras.push(schedule)
  if (!selected.has('transform') && pages !== input && audio !== input) extras.push(audio)
  const db = node('data', s.source, clean, ...extras)

  // Independent data preparation branches. For request-time enrichment, join
  // authoritative operational data after retrieval rather than embedding it.
  const linked = step('graph', 'Relationship graph', db)
  const mergeIndexes = !selected.has('search') && !selected.has('rerank')
  // When the component cap removes every join, encode the graph context
  // directly. Otherwise both branches remain independent until retrieval.
  const vectors = step('embed', 'Embedding encoder', mergeIndexes && !selected.has('index') ? linked : db)
  const vectorIndex = step('vector', 'Vector store', vectors)
  const keyword = step('index', 'Field index', db, ...(mergeIndexes ? [linked, vectorIndex] : []))
  const indexes = [linked, vectorIndex, keyword].filter((id) => id !== db)
  let context = mergeIndexes ? (indexes.at(-1) ?? db) : (indexes[0] ?? db)
  if (selected.has('search'))
    context = node(
      'search',
      r.graph ? 'Path search' : indexes.length > 1 ? 'Hybrid search' : 'Source search',
      ...(indexes.length ? indexes : [db]),
    )
  else if (indexes.length > 1 && selected.has('rerank'))
    context = node('rerank', 'Candidate ranking', ...indexes)
  if (selected.has('rerank') && !nodes.some((n) => n.id === 'rerank'))
    context = node('rerank', 'Candidate ranking', context)
  const enriched = step('enrich', r.memory ? 'Session history' : 'Live context', context, auth)
  const features = step('feature', r.temporal ? 'Windowed features' : 'Feature service', enriched)
  const trained = step('training', 'Training pipeline', features)
  const registry = step('registry', 'Version registry', trained)
  const modelBranch = registry !== features
  const earlyRules = (r.tools || platform || r.sensitive) && !ml
  const prepared = earlyRules ? step('rules', 'Policy checks', features, auth) : features
  const precheck = comparison && (r.finance || r.scan || r.external)
  const checked = precheck ? step('reconcile', 'Source reconciliation', prepared, db) : prepared
  const app = node(
    'app',
    r.tools
      ? 'Task planner'
      : ml
        ? 'Scoring service'
        : platform
          ? 'Control service'
          : r.retrieval
            ? 'Query orchestration'
            : 'Workflow',
    checked,
    ...(cache !== auth ? [cache] : separateReads ? [auth] : []),
  )
  const tool = step('tool', r.write ? 'Bounded tool calls' : 'Read-only tools', app, db)
  const route = step('router', c.failover ? 'Standby routing' : 'Model selection', tool)
  const model = node(
    'model',
    ml ? 'ML endpoint' : 'LLM inference',
    route,
    ...(modelBranch ? [registry] : []),
  )
  const forecast = step('forecast', 'Forecast intervals', model, features)
  const compared = precheck ? forecast : step('reconcile', 'Result reconciliation', forecast, db)
  const ruled = earlyRules ? compared : step('rules', ml ? 'Decision thresholds' : 'Output rules', compared)
  const auditEval = step('evaluate', 'Quality evaluation', ruled, r.synthetic ? origin : db)
  const guard = node('guard', c.guardrails ? 'Guardrails' : 'Guardrails off', auditEval)
  const approved = step('approval', 'Human approval', guard, auth)
  const delivered = step('delivery', s.action, approved)
  const notice = step(
    'notify',
    r.monitoring ? 'Operations alert' : 'Notification',
    r.monitoring ? auditEval : delivered,
  )
  const recorded = step('archive', 'Revision archive', delivered, db)
  const ledger = step(
    'ledger',
    r.finance ? 'Cost reconciliation' : 'Usage accounting',
    r.finance || regulatedWrite ? approved : route,
  )
  const audit = step(
    'audit',
    'Audit trail',
    recorded,
    auth,
    ...(ledger !== approved && selected.has('ledger') ? [ledger] : []),
  )
  const monitorParents = [audit]
  if (selected.has('notify')) monitorParents.push(notice)
  if (selected.has('ledger') && !selected.has('audit')) monitorParents.push(ledger)
  node('monitor', 'Monitoring', ...monitorParents)
  return nodes
}

// A review condition marks a record for inspection. It does not claim a failed
// model evaluation or a violation of regulatory policy.
function evaluation(s: Scenario, schema: Schema): Blueprint['evaluation'] {
  const { category, choices, measure, min, max } = schema
  const flagged = choices.find((v) =>
    /^(expired|retry|open|missing|manual review|draft|private|held|spot|exam|restricted|removed|curtailed|damage|access change|login anomaly)$/.test(
      v,
    ),
  )
  if (flagged) {
    return {
      name: category.replaceAll('_', ' ') + ' exception',
      field: 'category',
      operator: 'equals',
      value: flagged,
      action: ('Review ' + flagged + ' records before releasing ' + s.action.toLowerCase() + '.')
        .slice(0, 100)
        .trim(),
    }
  }
  const low =
    /^(handover_pct|battery_pct|connection_min|layover_min|lead_days|credits_left|seats_left|stock_units|evidence_count|attachments|cutoff_min|disclosure_ms|verified_items|history_months|rubric_points|passages|exposure_us)$/.test(
      measure,
    )
  const value = low ? Math.floor(min + 0.1 * (max - min)) : Math.ceil(min + 0.9 * (max - min))
  const fieldName = measure.replaceAll('_', ' ')
  return {
    name: (low ? 'Low ' : 'High ') + fieldName,
    field: 'measure',
    operator: low ? 'lte' : 'gte',
    value,
    action: (
      'Check ' +
      fieldName +
      ' against ' +
      s.source.toLowerCase() +
      ' before accepting ' +
      s.action.toLowerCase() +
      '.'
    )
      .slice(0, 100)
      .trim(),
  }
}

// Driver units count operations per request, including sampled background work.
// Each row also identifies a latency budget share for the service handling it.
const costs: [Kind, string, number, number][] = [
  ['transcribe', 'Speech segments', 3, 0.28],
  ['ocr', 'Scanned pages', 2, 0.25],
  ['twin', 'Simulation draws', 4, 0.22],
  ['graph', 'Relationship expansions', 3, 0.18],
  ['training', 'Amortized training jobs', 0.02, 0.4],
  ['tool', 'External tool calls', 2, 0.3],
  ['forecast', 'Forecast horizons', 3, 0.28],
  ['vector', 'Vector queries', 1, 0.16],
  ['evaluate', 'Quality checks', 2, 0.22],
  ['ledger', 'Usage postings', 1, 0.1],
  ['transform', 'Transform passes', 1, 0.15],
  ['stream', 'Stream events', 2, 0.15],
  ['feature', 'Feature reads', 2, 0.18],
  ['reconcile', 'Matched records', 2, 0.18],
  ['queue', 'Enqueue and dequeue', 2, 0.12],
  ['batch', 'Batch submissions', 0.05, 0.2],
  ['router', 'Routing decisions', 1, 0.08],
  ['enrich', 'Context lookups', 1, 0.18],
  ['index', 'Index reads', 1, 0.16],
  ['search', 'Lookup queries', 1, 0.15],
  ['notify', 'Notifications', 1, 0.1],
  ['archive', 'Revision writes', 1, 0.1],
  ['audit', 'Audit writes', 1, 0.1],
  ['delivery', 'Output deliveries', 1, 0.1],
]

export function localBlueprint(s: Scenario, c: Config): Blueprint {
  const r = requirements(s, c)
  const schema = dataContract(s, r)
  const nodes = architecture(s, c, r)
  const present = new Set(nodes.map((n) => n.id))
  const priced = costs.find(([id]) => present.has(id))
  if (!priced) throw new Error('Architecture is missing a priced operation')
  const [node, driver, units, share] = priced
  const focus =
    [
      c.failover && 'router',
      r.evaluation && 'evaluate',
      r.lowLatency && 'model',
      r.monitoring && r.stream && 'stream',
      r.highLoad && 'queue',
      r.finance && 'ledger',
      r.sensitive && r.write && 'approval',
      node,
    ].find((id): id is string => typeof id === 'string' && present.has(id)) ?? node
  const portion = focus === 'model' ? 0.65 : (costs.find(([id]) => id === focus)?.[3] ?? share)
  return {
    nodes,
    schema,
    evaluation: workshopFor(s)?.rule ?? evaluation(s, schema),
    finops: { node, driver: driver + ' / request', units },
    monitoring: {
      node: focus,
      signal: ((nodes.find((n) => n.id === focus)?.label ?? focus) + ' p95 for ' + s.action.toLowerCase())
        .slice(0, 100)
        .trim(),
      thresholdMs: Math.max(1, Math.round(c.latency * portion)),
    },
  }
}

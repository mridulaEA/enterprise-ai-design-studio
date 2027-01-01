import type { Scenario } from './catalog'

// One categorical feature and one required integer measurement per workload.
// Values and intervals are fictional workshop inputs, not observed distributions.
type Schema = [category: string, choices: string, measurement: string, min: number, max: number]

const schemas: Record<string, Schema> = {
  knowledge: ['collection', 'policy|playbook|service guide', 'revision', 1, 45],
  supply: ['mode', 'rail|truck|sea', 'delay_hours', 1, 96],
  compliance: ['rule_state', 'draft|effective|expired', 'clauses_changed', 1, 17],
  contact: ['queue', 'billing|network|plans', 'call_seconds', 20, 900],
  maintenance: ['machine', 'filler|sealer|packer', 'motor_temp_c', 32, 88],
  'model-ops': ['release', 'shadow|canary|stable', 'traffic_pct', 1, 100],
  security: ['event', 'access change|login anomaly|policy alert', 'event_count', 1, 120],
  intake: ['form', 'application|schedule|statement', 'page_count', 1, 64],
  procurement: ['pricing', 'monthly|annual|per unit', 'quote_usd', 150, 48000],
  migration: ['runtime', 'mainframe|container|VM', 'dependencies', 1, 34],
  energy: ['building', 'office|lab|warehouse', 'peak_kw', 45, 810],
  'data-quality': ['contract', 'inventory|orders|pricing', 'null_rows', 0, 60],
  proposals: ['section', 'scope|timeline|credentials', 'evidence_count', 1, 14],
  reconcile: ['ledger', 'receivables|cash|payables', 'variance_cents', -8500, 8500],
  leave: ['leave_type', 'annual|personal|study', 'days_requested', 1, 12],
  lectures: ['chapter', 'intro|demo|recap', 'start_sec', 0, 2700],
  returns: ['reason', 'size|damage|wrong item', 'order_age_days', 1, 55],
  commerce: ['department', 'audio|laptops|displays', 'stock_units', 0, 75],
  valuation: ['condition', 'excellent|good|fair', 'battery_pct', 45, 100],
  'on-call': ['service', 'gateway|checkout|catalog', 'error_pct', 1, 65],
  'ad-review': ['placement', 'mobile|web|TV', 'disclosure_ms', 200, 7000],
  invoices: ['currency', 'USD|EUR|GBP', 'amount_minor', 1200, 980000],
  'trial-review': ['source', 'registry|paper|amendment', 'outcome_count', 1, 12],
  serving: ['tier', 'standard|interactive|batch', 'context_tokens', 256, 16000],
  failover: ['circuit', 'closed|open|half-open', 'timeouts', 0, 15],
  research: ['source', 'press|filing|journal', 'age_days', 1, 730],
  wiki: ['space', 'engineering|finance|onboarding', 'index_lag_sec', 1, 480],
  airline: ['fare', 'basic|flex|business', 'bag_weight_kg', 5, 35],
  analytics: ['measure', 'revenue|margin|volume', 'window_days', 1, 90],
  review: ['language', 'TypeScript|Python|Java', 'changed_lines', 1, 560],
  fraud: ['channel', 'web|contactless|in store', 'amount_cents', 150, 65000],
  claims: ['claim', 'property|auto|travel', 'case_revision', 1, 16],
  reception: ['slot', 'morning|afternoon|evening', 'lead_days', 1, 30],
  pages: ['scan', 'color|grayscale|mono', 'page_number', 1, 240],
  digest: ['edition', 'APAC|EMEA|Americas', 'article_count', 5, 90],
  creative: ['format', 'banner|poster|square', 'variants', 1, 12],
  finops: ['task', 'rewrite|extract|summarize', 'output_tokens', 30, 1500],
  banking: ['intent', 'branch hours|fees|transfers', 'redactions', 0, 5],
  ranking: ['shelf', 'popular|related|recent', 'candidates', 25, 500],
  tuning: ['training', 'managed|private GPU', 'gpu_hours', 1, 240],
  quality: ['line', 'A|B|C', 'exposure_us', 150, 2600],
  sandbox: ['suite', 'unit|integration|smoke', 'time_limit_sec', 15, 300],
  portals: ['shipment', 'dispatched|in transit|arrived', 'status_age_min', 1, 480],
  ownership: ['asset', 'dataset|application|API', 'graph_depth', 1, 6],
  churn: ['plan', 'basic|premium|family', 'inactive_days', 0, 65],
  grocery: ['aisle', 'produce|bakery|dairy', 'units_sold', 1, 300],
  credit: ['fixture', 'complete|thin history|manual review', 'history_months', 1, 180],
  tickets: ['queue', 'software|devices|access', 'message_words', 5, 260],
  eta: ['stage', 'kitchen|pickup|transit', 'distance_m', 180, 14000],
  turbine: ['mode', 'idle|generating|curtailed', 'wind_kph', 2, 75],
  imaging: ['view', 'frontal|lateral|portable', 'queue_age_min', 1, 60],
  translate: ['locale_pair', 'en-fr|de-en|es-en', 'protected_terms', 0, 6],
  roads: ['surface', 'asphalt|gravel|concrete', 'sightings', 1, 13],
  clicks: ['slot', 'feed|sidebar|search', 'impressions', 100, 20000],
  starter: ['turn', 'initial|follow-up|retry', 'history_tokens', 10, 3000],
  pdf: ['section', 'body|appendix|table', 'page', 1, 125],
  resume: ['section', 'skills|experience|education', 'verified_items', 1, 18],
  'team-chat': ['audience', 'team|private|public', 'thread_replies', 0, 35],
  minutes: ['meeting', 'planning|review|workshop', 'duration_min', 10, 120],
  travel: ['leg', 'flight|rail|transfer', 'layover_min', 25, 270],
  writing: ['plan', 'trial|team|enterprise', 'credits_left', 0, 4000],
  prompts: ['version', 'stable|candidate|rollback', 'schema_errors', 0, 13],
  widget: ['site', 'storefront|help|partner', 'daily_quota', 100, 12000],
  coauthor: ['change', 'insert|replace|comment', 'base_revision', 1, 180],
  allocation: ['cost_center', 'platform|sales|support', 'usage_cents', 40, 72000],
  accelerator: ['capacity', 'reserved|on demand|spot', 'gpu_minutes', 12, 7200],
  'transcription-cost': ['tier', 'live|deferred', 'voiced_seconds', 20, 800],
  'retail-cache': ['catalog', 'home|clothing|electronics', 'cache_age_sec', 1, 3600],
  'media-cost': ['resolution', 'HD|FHD|4K', 'render_minutes', 1, 95],
  'bank-batch': ['batch', 'scheduled|retry|expedited', 'cutoff_min', 30, 540],
  'coverage-evals': ['question', 'exclusion|renewal|deductible', 'policy_year', 2020, 2026],
  'language-evals': ['locale', 'es|it|fr', 'required_facts', 2, 19],
  'drug-labels': ['revision', 'moved|added|removed', 'section_count', 1, 45],
  'course-evals': ['mode', 'exam|practice|tutorial', 'rubric_points', 1, 10],
  'voice-evals': ['intent', 'play|pause|skip', 'noise_db', 30, 85],
  'booking-evals': ['seat', 'held|expired|confirmed', 'tool_calls', 1, 9],
  'tower-observability': ['sector', 'north|east|west', 'handover_pct', 65, 100],
  'solar-drift': ['weather', 'clear|cloudy|rain', 'forecast_kw', 3, 620],
  traces: ['span', 'retrieve|infer|tool', 'duration_ms', 5, 2600],
  'port-observability': ['terminal', 'coastal|river|cargo', 'feed_lag_sec', 5, 1100],
  'subtitle-quality': ['feed', 'live|replay|regional', 'offset_ms', -500, 2500],
  'hospital-queues': ['state', 'queued|routed|retry', 'wait_minutes', 1, 860],
  'research-catalog': ['license', 'open|restricted|partner', 'mapped_fields', 2, 60],
  'distribution-quality': ['handoff', 'depot|transit|arrival', 'reading_c', 1, 12],
  'catalog-merge': ['unit', 'box|pack|case', 'pack_size', 1, 24],
  'train-events': ['event', 'arrival|departure|delay', 'sequence_no', 1, 480],
  'property-index': ['drawing', 'floor|site|elevation', 'revision_no', 1, 27],
  'warehouse-lineage': ['target', 'feature|dashboard|extract', 'upstream_tables', 1, 16],
  'storm-claims': ['storm', 'wind|flood|hail', 'claims_per_hour', 5, 450],
  charging: ['connector', 'AC|DC fast|DC rapid', 'charge_minutes', 10, 130],
  'branch-load': ['window', 'opening|payday|closing', 'arrivals_per_min', 1, 80],
  registration: ['cohort', 'first year|senior|graduate', 'seats_left', 0, 120],
  water: ['district', 'central|coastal|rural', 'demand_m3', 450, 18000],
  baggage: ['transfer', 'domestic|international|interline', 'connection_min', 30, 220],
  'permit-guide': ['permit', 'signage|renovation|event', 'attachments', 1, 12],
  'farm-advisory': ['equipment', 'tractor|harvester|sprayer', 'engine_hours', 10, 8400],
  'build-change': ['drawing_state', 'draft|approved|superseded', 'scope_delta_usd', -4000, 36000],
  'hotel-recovery': ['room_state', 'vacant|cleaning|held', 'hold_minutes', 1, 25],
  'research-rights': ['purpose', 'audit|validation|reporting', 'retention_days', 30, 730],
  'pension-ledger': ['entry_kind', 'regular|correction|reversal', 'variance_cents_abs', 0, 4],
  'carbon-region': ['job_class', 'index|report|embedding', 'grid_age_min', 0, 45],
  'museum-rights': ['title_state', 'verified|disputed|incomplete', 'transfer_count', 1, 15],
  'hold-review': ['scope', 'active|conflict|narrowed', 'notice_count', 1, 7],
  'erasure-proof': ['destination', 'index|replica|archive', 'pending_receipts', 0, 5],
  'relief-depot': ['supply', 'water|blankets|lighting', 'snapshot_age_min', 0, 30],
  'wafer-yield': ['chamber', 'etch|coat|clean', 'yield_drop_bps', 0, 450],
  streetlights: ['fixture', 'road|path|square', 'silent_hours', 0, 18],
  'accessible-diagrams': ['chart', 'bar|line|scatter', 'unreadable_labels', 0, 3],
  'marine-handover': ['device', 'recorder|camera|bridge', 'offset_seconds_abs', 0, 150],
  'grant-feedback': ['criterion', 'scope|methods|impact', 'score_spread', 0, 5],
  'recall-notice': ['lot_check', 'matched|mismatch|verified', 'affected_lots', 1, 24],
  newsroom: ['edition', 'print|online|mobile', 'linked_copies', 1, 20],
}

const fallback: Record<Scenario['family'], Schema> = {
  RAG: ['retrieval', 'keyword|vector|hybrid', 'passages', 1, 16],
  Agents: ['operation', 'read|propose|confirm', 'calls', 1, 8],
  ML: ['split', 'train|validation|holdout', 'feature_count', 4, 80],
  Multimodal: ['media', 'audio|image|video', 'segments', 1, 25],
  Platform: ['route', 'primary|secondary|batch', 'requests_min', 10, 3000],
  'Generative AI': ['format', 'summary|draft|table', 'token_limit', 60, 1400],
}

export function getSchema(s: Scenario) {
  const [category, options, measure, min, max] = Object.hasOwn(schemas, s.id)
    ? schemas[s.id]
    : fallback[s.family]
  return { category, choices: options.split('|'), measure, min, max }
}

// Derive each row independently, avoiding any change to latency sampling or
// neighboring examples when a fault flag changes or rows are viewed out of order.
export function exampleRecord(
  s: Scenario,
  seed: number,
  index: number,
  missing: boolean,
  drift: boolean,
  unsafe: boolean,
  schema = getSchema(s),
): Record<string, string | number | boolean | null> {
  const { category: feature, choices, measure, min: low, max: high } = schema
  let state = seed >>> 0
  for (const char of s.id) state = Math.imul(state ^ char.charCodeAt(0), 16777619)
  state ^= Math.imul(index + 1, 2654435761)
  const draw = (range: number) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return Math.floor((range * state) / 4294967296)
  }
  const id = 'SIM-' + (index + 1) + '-' + draw(100000).toString().padStart(5, '0')
  const category = choices[draw(choices.length)]
  return {
    example: id,
    [feature]: drift ? 'unseen' : category,
    [measure]: missing ? null : low + draw(high - low + 1),
    authorized: !unsafe,
  }
}

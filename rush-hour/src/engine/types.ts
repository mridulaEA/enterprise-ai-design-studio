export type Target = 'aws' | 'azure' | 'gcp' | 'hybrid' | 'neutral'
export type Cloud = 'aws' | 'azure' | 'gcp'
export type Area = 'us' | 'eu'
export type Tier = 'small' | 'medium' | 'large'
export type Basis = 'vendor' | 'assumption'
/** The five lines on the map. */
export type Line = 'request' | 'knowledge' | 'action' | 'background' | 'control'

export type Kind =
  | 'channel' | 'edge' | 'identity' | 'app' | 'model' | 'modelgw' | 'embed' | 'rerank' | 'vector' | 'guard'
  | 'cache' | 'db' | 'files' | 'queue' | 'worker' | 'workflow' | 'ocr' | 'stt' | 'tts' | 'tools' | 'policy'
  | 'approval' | 'sandbox' | 'monitor' | 'trace' | 'evals' | 'secrets' | 'stream' | 'warehouse' | 'features'
  | 'scorer' | 'trainer' | 'edgebox' | 'graph' | 'external' | 'browser' | 'image' | 'video'

export interface Price { us: number; eu?: number; per: string; basis: Basis; source?: string; readOn?: string }
export interface PriceLine { what: string; qty: string; price: Price; free?: number }
/** Something that can run out. `use` is a formula for demand at the busiest moment. */
export interface Cap {
  what: string; unit: string; use: string; limit: number; eu?: number
  raise?: number[]; basis: Basis; source?: string
  /** Turned away at once when full, like a rate limit, rather than made to wait. */
  rejects?: boolean
}
export interface Scale { unit: string; slots: number; min: number; max: number; raise?: number[]; delayS: number; basis: Basis; source?: string }
/** Model capacity bought in advance. Tokens are counted as new input tokens: an output token counts for `out` of them, a repeated one for `cached`. */
export interface Reserve { unit: string; tpm: number; out: number; cached: number; min: number; step: number; month: Price; long: Price; longer: string; basis: Basis; source?: string }
export interface ModelSpec { tier: Tier; tpm: number; tpmSteps?: number[]; ttftMs: number; tps: number; global?: boolean; selfHosted?: boolean; tuned?: boolean; limitBasis: Basis; limitSource?: string; reserve?: Reserve }
export interface Product {
  id: string; name: string; vendor: string; kind: Kind; targets: Target[]
  blurb: string
  /** Milliseconds one call takes. A formula, so models can depend on tokens. */
  ms: string
  /** Spread of service times: 0 is constant, 1 is very uneven. */
  cv?: number
  scale?: Scale
  caps?: Cap[]
  price: PriceLine[]
  model?: ModelSpec
  mode?: Mode
  open?: boolean
  onPrem?: boolean
}

/* ------------------------------- Patterns ------------------------------- */
export interface PartSpec {
  kind: Kind; name: string; at: [number, number]; line: Line
  why: string; without: string
  /** Parts a design cannot run without. */
  core?: boolean
  ms?: string; model?: 'main' | 'helper' | 'judge'
  slots?: number
  /** The flavour of product this part needs, such as speech to text for recordings and not for live calls. */
  mode?: Mode
  /** The shared language other systems use to reach this part. */
  speaks?: 'MCP' | 'A2A'
}
export type Mode = 'recordings' | 'managed' | 'plain text'
export type Num = number | string
export interface Call {
  to: string; label: string; n?: Num; p?: Num
  /** Siblings with this key are alternatives. Draw once using their relative p weights. */
  choice?: string
  /** Work done while this part is held, such as an application waiting on a model. */
  inside?: Call[]
  /** Repeats the inner calls, for agent loops. */
  repeat?: Num
  later?: boolean
  /** A hit here skips the rest of the request. Names the variable with the hit rate. */
  hit?: string
  effect?: boolean
  /** Goes here only when this other part is missing from the design. */
  unless?: string
}
export interface StoryStep { kind: 'start' | 'break' | 'fix' | 'know' | 'end'; title: string; body: string; show: string[]; focus?: string[]; hurt?: string[] }
export interface Pattern {
  id: string; name: string; short: string; about: string
  parts: Record<string, PartSpec>
  plan: Call[]
  /** Extra lines drawn on the map that are not part of a request, such as a nightly refresh. */
  tracks?: { from: string; to: string; label: string; line: Line }[]
  /** Its steps do not make the prompt longer, such as one picture after another. */
  steady?: boolean
  /** Where a line joins the rest of the map, when the busiest caller is not the clearest place. */
  hubs?: Partial<Record<Line, string>>
  defaults: Partial<Workload>
  story: StoryStep[]
  watch: string[]
}

/* ------------------------------ Scenarios ------------------------------- */
export interface Workload {
  perDay: number; hours: number; peak: number; users: number
  tin: number; tcached: number; tout: number; helperIn: number; helperOut: number
  steps: number; toolsPerStep: number
  pages: number; minutes: number; chars: number; kb: number; gb: number
  hitRate: number; actRate: number; reviewRate: number; reviewMin: number
  corpus: number; changes: number; gpuHours: number; scanGb: number; devices: number
  /** Millions of tokens of examples a model is tuned on each month, and the length of a video clip in seconds. */
  trainM: number; clip: number
  daysPerMonth: number
}
export type DataClass = 'public' | 'internal' | 'personal' | 'health' | 'payment' | 'secret' | 'children' | 'biometric'
export type Area3 = 'biometrics' | 'infrastructure' | 'education' | 'employment' | 'essential-services' | 'law' | 'migration' | 'justice' | 'product-safety' | 'none'
export interface EvalGoal { what: string; target: number; now: number; cases: number; by: 'code' | 'model' | 'people' }
export interface Scenario {
  id: string; title: string; line: string
  group: 'industry' | 'practice'; sector: string
  pattern: string; who: string; audience: 'staff' | 'customers' | 'partners' | 'machines'
  load: Partial<Workload>
  systems: string[]
  data: DataClass[]; rule3: Area3
  /** 0 suggests, 1 drafts, 2 acts after approval, 3 acts within limits, 4 acts alone. */
  autonomy: 0 | 1 | 2 | 3 | 4
  slo: { p95: number; ok: number }
  value: { kind: 'minutes' | 'dollars'; each: number; rate?: number; share: number }
  first: string; worst: string
  evals: EvalGoal[]
  rules: string[]
  tags: string[]
  tier?: Tier
  names?: Record<string, string>
  /** How the design stands when you open it. Used by scenarios that begin with a problem. */
  opening?: { area?: Area; load?: number; knobs?: Partial<Knobs>; faults?: Fault[]; shape?: Shape; removed?: string[]; why: string }
}

/* -------------------------------- Designs -------------------------------- */
export interface Knobs {
  tier: Tier; helperTier: Tier
  routes: number; spare: boolean
  quotaStep: number; serverStep: number; capStep: number
  cacheHit: number; promptCache: number; batchShare: number; smallShare: number
  trim: number; stepCap: number; outputCap: number
  retries: number; timeoutS: number
  /** How long to wait for a slow system, as a multiple of its normal time. */
  giveUp: number
  breaker: boolean; idempotent: boolean; clientRetries: number
  /** Servers kept running all day, as a multiple of what the busiest hour needs. 0 follows demand. */
  warm: number; arm: boolean; commit: number
  /** Parts with a second live copy in another region. */
  standby: string[]
  /** When a system of record is down: read the last known copy, and let changes wait in line. */
  defer: boolean
  /** Rounds of reading the failures and fixing their causes. Each takes about a week of someone's time. */
  tuning: number
  reviewShare: number; regional: boolean
  /** Model capacity bought in advance, as a share of what today's busiest minute needs. */
  reserve: number
  /** When reserved capacity is full, send the rest to the pay-by-token lane. Without it, the rest is turned away. */
  spill: boolean
  /** Calls to cloud services use private addresses inside your own network. */
  links: boolean
  /** When an answer gets lost, look up whether the action happened before doing it again. */
  checkFirst: boolean
}
export type Shape = 'steady' | 'spike' | 'ramp' | 'day' | 'bursty'
export interface Fault { part: string; kind: 'down' | 'slow' | 'errors' | 'limit'; from: number; to: number; by?: number }
export interface Design {
  scenario: string; target: Target; base: Cloud; area: Area; load: number
  knobs: Knobs; removed: string[]; products: Record<string, string>
  faults: Fault[]
}

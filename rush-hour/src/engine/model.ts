import { products as catalogue, productById } from '../catalog/products.ts'
import { modelRows } from '../catalog/prices.ts'
import { evaluate, explain, type Vars } from './formula.ts'
import { waiting } from './queueing.ts'
import type { Area, Call, Cloud, Design, Kind, Knobs, Num, PartSpec, Pattern, Product, Scenario, Target, Tier, Workload } from './types.ts'

export const HOURS = 730
export const BASE: Workload = {
  perDay: 10000, hours: 10, peak: 3, users: 2000, tin: 1800, tcached: 1500, tout: 350, helperIn: 600, helperOut: 60,
  steps: 1, toolsPerStep: 1, pages: 3, minutes: 3, chars: 260, kb: 4, gb: 60, hitRate: 0, actRate: 0.3, reviewRate: 0.05, reviewMin: 4,
  corpus: 400000, changes: 3000, gpuHours: 20, scanGb: 12, devices: 0, daysPerMonth: 30,
}
/** In a hybrid design these parts stay in your own data centre. The rest run in the chosen cloud. */
const AT_HOME = new Set<Kind>(['vector', 'db', 'files', 'graph', 'warehouse', 'external', 'approval', 'policy', 'secrets', 'stream', 'tools', 'edgebox', 'identity'])

export const WORDS: Record<string, string> = {
  calls: 'calls', peak: 'calls a second', units: 'running on average', hours: 'hours', in: 'new tokens', cached: 'repeated tokens', out: 'output tokens', text: 'tokens checked',
  users: 'people', gb: 'GB', kb: 'KB', pages: 'pages', minutes: 'minutes', chars: 'characters', reviewMin: 'minutes each', days: 'days', gpuHours: 'GPU hours', scanGb: 'GB read', devices: 'devices',
}

/** Patterns whose agents work in steps. */
const LOOPS = (calls: Call[]): boolean => calls.some((c) => c.repeat !== undefined || (c.inside ? LOOPS(c.inside) : false))
export const hasLoop = (p: Pattern) => LOOPS(p.plan)

export function defaultKnobs(s: Scenario, p: Pattern): Knobs {
  const steps = s.load.steps ?? p.defaults.steps ?? BASE.steps
  return {
    tier: s.tier ?? 'small', helperTier: 'small', routes: 1, spare: false, quotaStep: 0, serverStep: 0, capStep: 0,
    cacheHit: 0, promptCache: 0.7, batchShare: 0, smallShare: 0, trim: 0, stepCap: hasLoop(p) ? steps * 2 + 1 : 0, outputCap: 0,
    retries: 2, giveUp: 6, timeoutS: Math.max(p.id === 'score' || p.id === 'recs' ? 0.25 : 3, +(s.slo.p95 * 3).toPrecision(2)), breaker: false, idempotent: false, clientRetries: 0,
    warm: 0, arm: false, commit: 0, tuning: 0, standby: [], defer: false, reviewShare: s.load.reviewRate ?? p.defaults.reviewRate ?? BASE.reviewRate, regional: false,
  }
}
/** `plain` skips the scenario's opening problem, and gives the design as it runs on a good day. */
export const newDesign = (s: Scenario, p: Pattern, target: Target = 'aws', area: Area = 'us', base: Cloud = 'aws', plain = false): Design => {
  const o = plain ? undefined : s.opening
  return { scenario: s.id, target, base, area: o?.area ?? area, load: o?.load ?? 1, knobs: { ...defaultKnobs(s, p), ...o?.knobs }, removed: [...(o?.removed ?? [])], products: {}, faults: [...(o?.faults ?? [])] }
}

export interface Part {
  id: string; spec: PartSpec; kind: Kind; name: string; product: Product; options: Product[]
  /** Average times this part is used for one request. */
  perRequest: number
  vars: Vars
  ms: number
  /** How long a slot is held, including time spent waiting on other parts. */
  holdMs: number
  slots: number; minUnits: number; maxUnits: number; peakUnits: number; pool?: string
  /** Limits in force for this design, after fitting them to today's load. Filled in by `assess`. */
  tokens?: Ladder; caps: Ladder[]; servers?: Ladder
  /** Model destinations after product overrides and routing. */
  destinations?: Destination[]
}
export interface Destination { product: Product; share: number; ms: number; allowance?: Ladder }
/** A limit and where it can go next. `first` is what a new account gets; `now` is what this design has. */
export interface Ladder { first: number; now: number; next: number[]; raised: boolean }
export interface Use { first: number; raised: boolean; part: string; what: string; unit: string; used: number; limit: number; share: number; breaksAt: number; basis: 'vendor' | 'assumption'; source?: string; how: string; raise?: number[]; kind: 'servers' | 'tokens' | 'cap'; rejects: boolean
  /** Work piles up here, but nobody is turned away. True for the people who review. */
  soft: boolean }
export interface Bill { part: string; what: string; usd: number; how: string; unit: string; price: number; basis: 'vendor' | 'assumption'; source?: string; usOnly: boolean }
export interface Assessment {
  design: Design; scenario: Scenario; pattern: Pattern; work: Workload
  parts: Map<string, Part>
  requests: number; peakRps: number
  uses: Use[]; over: Use[]; worst: Use | undefined; breaksAt: number; firstToBreak: string | undefined
  latency: { mean: number; p95: number; steady: boolean }
  bill: Bill[]; byPart: Map<string, number>
  /** Technology and reviewer time are kept apart, because they are paid for in different ways. */
  tech: number; people: number; reviewers: number; total: number; each: number
  /** The review desk: hours of work a day, hours your team has, and how fast the pile grows. */
  desk?: { part: string; need: number; have: number; breaksAt: number; backlog: number }
  modelShare: number
}

export const productsFor = (kind: Kind, target: Target, base: Cloud): Product[] => {
  if (target !== 'hybrid') return catalogue.filter((p) => p.kind === kind && p.targets.includes(target))
  const home = catalogue.filter((p) => p.kind === kind && p.targets.includes('hybrid') && (p.onPrem || p.open || p.targets.length === 5))
  const cloud = catalogue.filter((p) => p.kind === kind && p.targets.includes(base))
  const list = AT_HOME.has(kind) ? [...home, ...cloud] : [...cloud, ...home]
  return [...new Map(list.map((p) => [p.id, p])).values()]
}

const isModel = (k: Kind) => k === 'model'
function choose(spec: PartSpec, design: Design, scenario: Scenario, options: Product[], tier: Tier): Product {
  if (isModel(spec.kind)) {
    const wantOwn = scenario.pattern === 'private'
    return options.find((p) => p.model!.tier === tier && !!p.model!.selfHosted === wantOwn) ?? options.find((p) => !!p.model!.selfHosted === wantOwn) ?? options.find((p) => p.model!.tier === tier) ?? options[0]!
  }
  if (spec.kind === 'identity') {
    // Almost every company has a sign-in already, and an AI system should use it. A new one is a choice, with its own price.
    return options.find((p) => p.id === (scenario.audience === 'customers' ? 'id-customer' : 'id-staff')) ?? options[0]!
  }
  if (spec.kind === 'modelgw' && design.target === 'azure') return options.find((p) => p.id === 'modelgw-aca') ?? options[0]!
  return options[0]!
}

export const num = (x: Num | undefined, vars: Vars, other: number) => (x === undefined ? other : typeof x === 'number' ? x : evaluate(x, vars))

export interface Resolved { design: Design; scenario: Scenario; pattern: Pattern; work: Workload; parts: Map<string, Part>; plan: Call[]; flow: Vars; peakRps: number; requests: number }

/** Give the surviving alternatives the whole request if an optional destination was removed. */
function routePlan(calls: Call[], parts: Map<string, Part>, flow: Vars): Call[] {
  const weights = new Map<string, number>()
  for (const c of calls) if (c.choice && parts.has(c.to)) {
    weights.set(c.choice, (weights.get(c.choice) ?? 0) + num(c.p, flow, 1))
  }
  return calls.map(c => {
    if (c.inside) c = { ...c, inside: routePlan(c.inside, parts, flow) }
    if (!c.choice) return c
    const total = weights.get(c.choice)
    return { ...c, p: total && parts.has(c.to) ? num(c.p, flow, 1) / total : 0 }
  })
}

/** All consumers use the same resolved distribution, including the self-hosted case. */
function destinations(p: Part, k: Knobs): Destination[] {
  const primary = { product: p.product, share: 1, ms: p.ms }
  if (p.spec.model === 'helper' || p.spec.model === 'judge' || p.product.model?.selfHosted || !(k.smallShare > 0)) return [primary]
  const small = p.options.find(o => o.model?.tier === 'small' && !o.model.selfHosted)
  if (!small || small.id === p.product.id) return [primary]
  const share = Math.min(1, k.smallShare)
  const ms = evaluate(p.spec.ms ?? small.ms, { ...p.vars, ttft: small.model!.ttftMs, tps: small.model!.tps })
  return [{ ...primary, share: 1 - share }, { product: small, share, ms }].filter(x => x.share > 0)
}

/** Turns a scenario, a pattern and a set of choices into concrete parts with products, sizes and demand. */
export function resolve(scenario: Scenario, pattern: Pattern, design: Design): Resolved {
  const k = design.knobs
  const work: Workload = { ...BASE, ...pattern.defaults, ...scenario.load }
  if (k.stepCap > 0) work.steps = Math.min(work.steps, k.stepCap)
  if (k.outputCap > 0) work.tout = Math.min(work.tout, k.outputCap)
  work.reviewRate = k.reviewShare
  const growth = 1 + 0.22 * (work.steps - 1) * (1 - k.trim)
  const tin = work.tin * (1 - k.trim) * growth
  const flow: Vars = { ...work, cacheHit: k.cacheHit, smallShare: k.smallShare }
  const requests = work.perDay * design.load * work.daysPerMonth
  const peakRps = (work.perDay * design.load) / (work.hours * 3600) * work.peak

  const parts = new Map<string, Part>()
  for (const [id, spec] of Object.entries(pattern.parts)) {
    if (design.removed.includes(id)) continue
    const options = productsFor(spec.kind, design.target, design.base)
    const tier = spec.model === 'helper' || spec.model === 'judge' ? k.helperTier : k.tier
    const picked = design.products[id] ? options.find((p) => p.id === design.products[id]) : undefined
    const product = picked ?? choose(spec, design, scenario, options, tier)
    if (!product) throw new Error(`No ${spec.kind} product for ${design.target}`)
    parts.set(id, { id, spec, kind: spec.kind, name: scenario.names?.[id] ?? (spec.kind === 'external' && scenario.systems[0] ? scenario.systems[0] : spec.name), product, options, perRequest: 0, vars: {}, ms: 0, holdMs: 0, slots: 0, minUnits: 0, maxUnits: 0, peakUnits: 0, caps: [] })
  }

  // How often each part is used for one request.
  const count = (calls: Call[], times: number) => {
    let left = times
    for (const c of calls) {
      if (c.unless && parts.has(c.unless)) continue
      // Background work (e.g. tracing) still runs when the answer was cached.
      const m = (c.later ? times : left) * num(c.n, flow, 1) * num(c.p, flow, 1)
      const part = parts.get(c.to)
      if (part) part.perRequest += m
      if (c.inside) count(c.inside, m * num(c.repeat, flow, 1))
      if (c.hit && part) left *= 1 - num(c.hit, flow, 0)
    }
  }
  const plan = routePlan(pattern.plan, parts, flow)
  count(plan, 1)

  // A limit that can never be raised rules a product out when today's load would not fit under it.
  for (const part of parts.values()) {
    if (design.products[part.id] || part.kind === 'model' || part.kind === 'identity') continue
    const rate = work.perDay * work.peak / (work.hours * 3600) * part.perRequest
    const fits = (o: Product) => (o.caps ?? []).every((c) => c.raise?.length || !c.rejects || evaluate(c.use, { ...work, peak: rate, calls: 0, text: 240, days: 30, units: 1 } as Vars) * HEADROOM <= (design.area === 'eu' ? c.eu ?? c.limit : c.limit))
    if (!fits(part.product)) part.product = part.options.find(fits) ?? part.product
  }

  for (const part of parts.values()) {
    const helper = part.spec.model === 'helper' || part.spec.model === 'judge'
    const fresh = helper ? work.helperIn : tin + work.tcached * (1 - k.promptCache)
    const m = part.product.model
    const calls = requests * part.perRequest
    part.vars = {
      calls, peak: peakRps * part.perRequest, units: 0, hours: HOURS, in: fresh, cached: helper ? 0 : work.tcached * k.promptCache, out: helper ? work.helperOut : work.tout,
      text: Math.min(2000, (160 + work.tout) / 2), users: work.users * design.load, gb: work.gb * (0.5 + design.load / 2), kb: work.kb,
      pages: work.pages, minutes: work.minutes, chars: work.chars, reviewMin: work.reviewMin, days: work.daysPerMonth, gpuHours: work.gpuHours, scanGb: work.scanGb, devices: work.devices * design.load,
      ttft: m?.ttftMs ?? 0, tps: m?.tps ?? 1, steps: work.steps,
    }
    part.ms = part.spec.ms ? evaluate(part.spec.ms, part.vars) : evaluate(part.product.ms, part.vars)
    if (m) {
      part.destinations = destinations(part, k)
      part.ms = part.destinations.reduce((total, x) => total + x.ms * x.share, 0)
    }
    part.holdMs = part.ms
    const scale = part.product.scale
    if (scale) {
      part.slots = part.spec.slots ?? scale.slots
      part.minUnits = scale.min
      part.maxUnits = scale.max
      const pool = /-(fargate|aca|run|k8s|dc)$/.exec(part.product.id)?.[1]
      if (pool) part.pool = pool
    }
  }
  return { design, scenario, pattern, work, parts, plan, flow, peakRps, requests }
}

export const HEADROOM = 1.25
const nice = (x: number) => { const m = 10 ** Math.floor(Math.log10(x)); return Math.ceil(x / m * 2) / 2 * m }
/**
 * Accounts start with a default limit, and companies raise it as they grow. We assume yours already fits today's
 * load with a quarter to spare, and no more. Each step after that is a request the vendor has to agree to.
 */
export function ladder(first: number, raise: number[] | undefined, today: number, step: number): Ladder {
  const all = [first, ...(raise ?? [])]
  let i = all.findIndex((x) => x >= today * HEADROOM)
  if (i < 0) { if (!raise?.length) return { first, now: first, next: [], raised: false }; all.push(nice(today * 1.6)); i = all.length - 1 }
  const top = all[all.length - 1]!
  const rest = [...all.slice(i), ...(raise?.length ? [top * 2, top * 4] : [])]
  const at = Math.min(step, rest.length - 1)
  return { first, now: rest[at]!, next: rest.slice(at + 1, at + 3), raised: rest[at]! > first }
}
/** Tokens that count toward a model's allowance. Repeated tokens read from the prompt cache do not. */
export const tokensPerCall = (p: Part, k: Knobs) => (p.vars.in! + p.vars.out!) * (1 - k.batchShare)

/** A product has one allowance across helpers, main models and small-model routes. */
function tokenUses(parts: Map<string, Part>, work: Workload, design: Design): Use[] {
  const k = design.knobs
  type Contributor = { part: Part; destination: Destination; baseline: number }
  const pools = new Map<string, Contributor[]>()
  const peak = work.perDay * work.peak / (work.hours * 3600)
  for (const part of parts.values()) for (const destination of part.destinations ?? []) {
    const { product, share } = destination
    if (!Number.isFinite(product.model?.tpm)) continue
    const baseline = peak * 60 * part.perRequest * share * (part.vars.in! + part.vars.out!)
    const pool = pools.get(product.id) ?? []
    pool.push({ part, destination, baseline })
    pools.set(product.id, pool)
  }
  return [...pools.values()].map(pool => {
    const owner = pool.reduce((a, b) => a.baseline >= b.baseline ? a : b)
    const { product } = owner.destination
    const m = product.model!
    const baseline = pool.reduce((n, x) => n + x.baseline, 0)
    const base = ladder(m.tpm, m.tpmSteps, baseline, k.quotaStep)
    const limit = base.now * k.routes
    const allowance = { ...base, now: limit, next: base.next.map(x => x * k.routes) }
    const details = pool.map(({ part, destination }) => {
      destination.allowance = allowance
      if (part.product.id === product.id) part.tokens = allowance
      const calls = part.vars.peak! * 60 * destination.share
      return part.name + ' (' + fmt(calls) + ' calls/min × ' + fmt(tokensPerCall(part, k)) + ' tokens)'
    })
    const demand = baseline * (1 - k.batchShare)
    const used = demand * design.load
    return {
      part: owner.part.id, kind: 'tokens', what: 'Tokens a minute · ' + product.name, unit: 'tokens a minute',
      used, limit, first: base.first, raised: base.raised, share: used / limit, breaksAt: demand > 0 ? limit / demand : Infinity,
      basis: m.limitBasis, ...(m.limitSource ? { source: m.limitSource } : {}), rejects: true, soft: false,
      ...(allowance.next.length ? { raise: allowance.next } : {}), how: details.join(' + '),
    }
  })
}

const TARGET_BUSY = 0.7
/** Hours of real review work in one person's day. */
const SHIFT = 6.5

export function assess(scenario: Scenario, pattern: Pattern, design: Design): Assessment {
  const r = resolve(scenario, pattern, design)
  const { parts, work, flow, peakRps, requests } = r
  const k = design.knobs

  // Slots are held while the inner work runs, so inner times are worked out first. Two passes settle queues.
  const waits = new Map<string, number>()
  const time = (calls: Call[]): { mean: number; var: number } => {
    let mean = 0, variance = 0, left = 1
    const alternatives = new Map<string, number>()
    for (const c of calls) {
      if (c.unless && parts.has(c.unless)) continue
      const part = parts.get(c.to)
      const inner = c.inside ? time(c.inside) : { mean: 0, var: 0 }
      const loops = num(c.repeat, flow, 1)
      const own = part ? part.ms + (waits.get(c.to) ?? 0) : 0
      const held = own + inner.mean * loops
      if (part && c.inside) part.holdMs = part.ms + inner.mean * loops
      if (c.later) continue
      const n = num(c.n, flow, 1) * num(c.p, flow, 1) * left
      mean += n * held
      const cv = part?.product.cv ?? 0.3
      const serviceVar = part?.destinations?.reduce((v, x) => v + x.share * ((x.ms * (x.product.cv ?? 0.3)) ** 2 + (x.ms - part.ms) ** 2), 0)
      const ownVar = part ? (serviceVar ?? (part.ms * cv) ** 2) + (waits.get(c.to) ?? 0) ** 2 : 0
      if (c.choice) {
        // Exclusive calls cannot both consume time in a single request.
        const previous = alternatives.get(c.choice) ?? 0
        variance -= 2 * previous * n * held
        alternatives.set(c.choice, previous + n * held)
      }
      // Loop counts vary from request to request, which widens the slow end.
      variance += n * (ownVar + inner.var * loops) + (loops > 1 ? loops * 0.5 * inner.mean ** 2 * n : 0) + (n < 1 ? n * (1 - n) * held ** 2 : 0)
      if (c.hit && part) left *= 1 - num(c.hit, flow, 0)
    }
    return { mean, var: variance }
  }
  let t = time(r.plan)
  const sizes = () => {
    for (const p of parts.values()) {
      if (!p.product.scale) continue
      const busy = p.vars.peak! * p.holdMs / 1000 / p.slots
      const today = busy / (design.load || 1)
      const cap = ladder(p.product.scale.max, p.product.scale.raise, today, p.kind === 'model' ? k.quotaStep : k.serverStep).now
      if (k.warm > 0) p.minUnits = Math.max(p.product.scale.min, Math.min(cap, Math.ceil((busy / TARGET_BUSY) * k.warm)))
      p.maxUnits = Math.max(p.minUnits, cap)
      p.peakUnits = Math.min(Math.max(p.minUnits, Math.ceil(busy / TARGET_BUSY)), p.maxUnits)
      const average = (p.vars.calls! / (work.daysPerMonth * 86400)) * p.holdMs / 1000 / p.slots / 0.6
      p.vars.units = Math.max(p.minUnits, Math.min(average, Math.max(p.minUnits, p.maxUnits)))
      const w = waiting(p.peakUnits * p.slots, p.vars.peak! * p.holdMs / 1000, p.holdMs).mean
      waits.set(p.id, Number.isFinite(w) ? w : 0) // an overloaded part has no settled wait; it is reported as unsteady below
    }
  }
  sizes(); t = time(r.plan); sizes(); t = time(r.plan)

  /* ------------------------------ Limits ------------------------------- */
  const uses: Use[] = tokenUses(parts, work, design)
  // Zero adoption still provisions minimum resources, but has no moving demand.
  const load = design.load || 1
  const need = (p: Part) => p.vars.peak! * p.holdMs / 1000 / p.slots
  const poolNeed = (pool: string, atOne: boolean) => [...parts.values()].filter((p) => p.pool === pool).reduce((a, p) => a + Math.max(p.minUnits, need(p) / (atOne ? load : 1)), 0)
  for (const p of parts.values()) {
    const scale = p.product.scale
    const soft = p.kind === 'approval'
    const add = (u: Omit<Use, 'part' | 'soft' | 'share' | 'breaksAt' | 'first' | 'raised' | 'raise' | 'limit'>, l: Ladder) => {
      const share = l.now > 0 ? u.used / l.now : 0
      uses.push({ ...u, part: p.id, soft, share, limit: l.now, first: l.first, raised: l.raised, ...(l.next.length ? { raise: l.next } : {}), breaksAt: share > 0 ? load / share : Infinity })
    }
    if (scale) {
      const own = need(p)
      const others = p.pool ? poolNeed(p.pool, false) - Math.max(p.minUnits, own) : 0
      const l = ladder(scale.max, scale.raise, p.pool ? poolNeed(p.pool, true) : own / load, p.kind === 'model' ? k.quotaStep : k.serverStep)
      p.servers = l
      p.maxUnits = Math.max(p.minUnits, l.now)
      const fixed = p.pool ? [...parts.values()].filter((o) => o.pool === p.pool && o !== p && need(o) < o.minUnits).reduce((a, o) => a + o.minUnits, 0) : 0
      const moving = own + (others - fixed)
      const used = own + others
      uses.push({
        part: p.id, kind: 'servers', what: `${scale.unit}s running${others > 0.01 ? ', shared with other parts' : ''}`, unit: '', used, limit: l.now, first: l.first, raised: l.raised, share: used / l.now, rejects: false, soft,
        breaksAt: moving > 0 ? Math.max(0, l.now - fixed) / moving * load : Infinity, basis: scale.basis, ...(scale.source ? { source: scale.source } : {}), ...(l.next.length ? { raise: l.next } : {}),
        how: `${fmt(p.vars.peak!)} a second × ${fmt(p.holdMs / 1000)} seconds each ÷ ${p.slots} at once = ${fmt(own)} ${scale.unit}${own === 1 ? '' : 's'}${others > 0.01 ? `, plus ${fmt(others)} used by other parts` : ''}`,
      })
    }
    p.caps = (p.product.caps ?? []).map((c) => {
      const used = evaluate(c.use, p.vars)
      let l: Ladder
      if (p.kind === 'approval') {
        // Your team is sized for today, with some slack.
        const people = Math.max(1, Math.ceil(used / load / SHIFT * (work.reviewRate > 0.1 ? 1.5 : 2.2)))
        const sizes = [1, 1.5, 2, 3, 5].map((x) => Math.ceil(people * x) * SHIFT)
        const at = Math.min(k.capStep, sizes.length - 1)
        l = { first: sizes[0]!, now: sizes[at]!, next: sizes.slice(at + 1, at + 3), raised: false }
      } else l = ladder(design.area === 'eu' ? c.eu ?? c.limit : c.limit, c.raise, used / load, k.capStep)
      add({ kind: 'cap', what: c.what, unit: c.unit, used, basis: c.basis, ...(c.source ? { source: c.source } : {}), rejects: !!c.rejects, how: explain(c.use, p.vars, WORDS) }, l)
      return l
    })
  }
  const ranked = [...uses].sort((a, b) => b.share - a.share)
  const over = ranked.filter((u) => u.share > 1 && !u.soft)
  const hard = ranked.filter((u) => !u.soft)
  const first = [...hard].sort((a, b) => a.breaksAt - b.breaksAt)[0]
  const review = ranked.find((u) => u.soft)

  /* ------------------------------- Cost -------------------------------- */
  const bill: Bill[] = []
  for (const p of parts.values()) {
    for (const { product, share } of p.destinations ?? [{ product: p.product, share: 1 }]) {
      const vars = share === 1 ? p.vars : { ...p.vars, calls: p.vars.calls! * share }
      const routed = share !== 1 || product.id !== p.product.id
      for (const l of product.price) {
        let qty = Math.max(0, evaluate(l.qty, vars) - (l.free ?? 0))
        let price = design.area === 'eu' ? l.price.eu ?? l.price.us : l.price.us
        let note = ''
        const model = product.model
        if (model && !model.selfHosted) {
          const kind = l.qty.includes('cached') ? 'cached' : l.qty.includes('out') ? 'out' : 'in'
          const row = modelRows[product.id]!
          const reg = design.area === 'eu' ? row.regionalEu ?? row.regional : row.regional
          price = k.regional && reg ? reg[kind] : row[kind]
          if (routed) note = ', ' + pct(share) + ' routed to ' + product.name
          if (k.batchShare > 0) { price *= 1 - 0.5 * k.batchShare; note += `, ${pct(k.batchShare)} at the half-price batch rate` }
        } else if (/units|hours/.test(l.qty)) {
          if (k.arm && /^(vCPU|Memory)$/.test(l.what)) { price *= 0.8; note += ', on ARM processors' }
          if (k.commit > 0 && p.kind !== 'approval') { price *= 1 - 0.28 * k.commit; note += `, ${pct(k.commit)} on a one-year commitment` }
        }
        if (k.standby.includes(p.id) && /units|hours|gb/.test(l.qty)) { qty *= 2; note += ', twice, for a second live copy' }
        const usd = qty * price
        if (!Number.isFinite(usd)) qty = 0
        const what = routed ? l.what + ' · ' + product.name : l.what
        bill.push({ part: p.id, what, usd: Number.isFinite(usd) ? usd : 0, price, unit: l.price.per, basis: l.price.basis, ...(l.price.source ? { source: l.price.source } : {}), usOnly: design.area === 'eu' && l.price.eu === undefined && l.price.basis === 'vendor' && !model,
          how: `${explain(l.qty, vars, WORDS)}${l.free ? `, less ${fmt(l.free)} free` : ''}${note}` })
      }
    }
  }
  const byPart = new Map<string, number>()
  for (const b of bill) byPart.set(b.part, (byPart.get(b.part) ?? 0) + b.usd)
  const total = [...byPart.values()].reduce((a, b) => a + b, 0)
  const desk = [...parts.values()].find((p) => p.kind === 'approval')
  const people = desk ? byPart.get(desk.id) ?? 0 : 0
  const tech = total - people
  const modelCost = [...parts.values()].filter((p) => p.kind === 'model').reduce((a, p) => a + (byPart.get(p.id) ?? 0), 0)

  return {
    design, scenario, pattern, work, parts, requests, peakRps, uses: ranked, over, worst: hard[0], breaksAt: first?.breaksAt ?? Infinity, firstToBreak: first?.part,
    latency: over.some((u) => !u.rejects && u.kind === 'servers') ? { mean: Infinity, p95: Infinity, steady: false } : { mean: t.mean / 1000, p95: (t.mean + 1.75 * Math.sqrt(t.var)) / 1000, steady: over.length === 0 },
    ...(review ? { desk: { part: review.part, need: review.used, have: review.limit, breaksAt: review.breaksAt, backlog: Math.max(0, review.used - review.limit) } } : {}),
    bill, byPart, tech, people, reviewers: desk?.caps[0] ? Math.round(desk.caps[0].now / SHIFT) : 0, total, each: requests > 0 ? tech / requests : 0, modelShare: tech > 0 ? modelCost / tech : 0,
  }
}

export const fmt = (x: number) => {
  if (!Number.isFinite(x)) return 'no limit'
  const a = Math.abs(x)
  if (a >= 1e9) return `${+(x / 1e9).toPrecision(3)} billion`
  if (a >= 1e6) return `${+(x / 1e6).toPrecision(3)} million`
  if (a >= 1000) return Math.round(x).toLocaleString('en-US')
  if (a >= 100) return String(Math.round(x))
  return String(+x.toPrecision(3))
}
export const pct = (x: number) => `${Math.round(x * 100)}%`
export const usd = (x: number) => {
  const a = Math.abs(x), s = x < 0 ? '−' : ''
  if (a >= 1e6) return `${s}$${(a / 1e6).toFixed(a >= 1e7 ? 1 : 2)}M`
  if (a >= 100) return `${s}$${Math.round(a).toLocaleString('en-US')}`
  if (a >= 1) return `${s}$${a.toFixed(2)}`
  if (a === 0) return '$0'
  return a >= 0.1 ? `${s}$${a.toFixed(2)}` : a >= 0.01 ? `${s}$${a.toFixed(3)}` : `${s}$${+a.toPrecision(2)}`
}
export const secs = (x: number) => (!Number.isFinite(x) ? 'never' : x < 1 ? `${Math.round(x * 1000)} ms` : x < 90 ? `${+x.toFixed(x < 10 ? 1 : 0)} s` : x < 5400 ? `${Math.round(x / 60)} min` : `${+(x / 3600).toFixed(1)} h`)
/** The same, with more figures when that is the only way to see which side of the goal it falls on. */
export const near = (x: number, goal: number) => {
  if (!(x > goal) || secs(x) !== secs(goal)) return secs(x)
  const [per, unit] = x < 1 ? [0.001, 'ms'] : x < 90 ? [1, 's'] : x < 5400 ? [60, 'min'] : [3600, 'h']
  for (const d of [1, 2, 3]) if ((x / per).toFixed(d) !== (goal / per).toFixed(d)) return `${(x / per).toFixed(d)} ${unit}`
  return `just over ${secs(goal)}`
}
export { productById }

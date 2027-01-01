import type { Design, Fault, Pattern, Scenario, Shape, Target } from './types.ts'
import type { Terms } from './finance.ts'
import { defaultKnobs, productsFor } from './model.ts'
import { LINE_OF, patternFrom, type Drawing } from './canvas.ts'
import { CONTROL_LIST } from './governance.ts'
import { TOPICS, type Ask, type Topic } from './intake.ts'
import { kindWords } from '../library/kinds.ts'
import { scenarioById } from '../library/scenarios.ts'
import { patternById } from '../library/patterns.ts'

/** The UI, JSON, share codes and command line agree on one set of replay inputs.
 * requests is the requested sample size. The actual count is stochastic. */
export const ENGINE = 'rush-hour-2'
export const MAX_FILE = 256_000
export const defaults = { seed: 7, requests: 900, evalSeed: 1, evalScale: 1, evalRuns: 0 }
export interface Replay {
  design: Design
  shape: Shape
  seed: number
  requests: number
  declared: string[]
  evalSeed: number
  evalScale: number
  evalRuns: number
  terms: Partial<Terms>
}
export interface Definition {
  scenario: Scenario
  pattern: Pattern
  drawing?: Drawing
  /** The document or code it was made from, and what that document asked for. */
  from?: string
  asks?: Ask[]
}
export interface Opened extends Definition {
  replay: Replay
  warning: string
}
/** Products that were split or renamed after people had saved designs with them. */
const MOVED: Record<string, Partial<Record<Target, string>>> = {
  'own-medium-gcp': { neutral: 'own-medium-open' },
}
export const legacyWarning =
  'Older design. Missing replay settings use defaults, including seed 7 and sample size 900. Results can differ from the original.'
export function snapshot({
  design,
  shape,
  seed,
  requests,
  declared,
  evalSeed,
  evalScale,
  evalRuns,
  terms,
}: Replay): Replay {
  return { design, shape, seed, requests, declared, evalSeed, evalScale, evalRuns, terms }
}
export function designFile(replay: Replay, custom?: Definition) {
  // Never serialize source code or accept client-defined pricing formulas or execution plans.
  return {
    format: 'rush-hour-design',
    version: 2,
    engine: ENGINE,
    ...snapshot(replay),
    ...(custom
      ? {
          custom: {
            scenario: custom.scenario,
            ...(custom.drawing ? { drawing: custom.drawing } : {}),
            ...(custom.from ? { from: custom.from } : {}),
            ...(custom.asks?.length ? { asks: custom.asks } : {}),
          },
        }
      : {}),
  }
}
function check(condition: unknown, field: string): asserts condition {
  if (!condition) throw new Error('Invalid or unsupported ' + field + '.')
}
function record(x: unknown): Record<string, unknown> {
  check(x && typeof x === 'object' && !Array.isArray(x), 'design object')
  return x as Record<string, unknown>
}
function text(x: unknown, max = 100): string {
  check(typeof x === 'string' && x.length <= max && !/[\u0000-\u001f\u007f]/.test(x), 'text')
  return x
}
function num(x: unknown, lo: number, hi: number, integer = false): number {
  check(
    typeof x === 'number' && Number.isFinite(x) && x >= lo && x <= hi && (!integer || Number.isInteger(x)),
    'number',
  )
  return x
}
function flag(x: unknown): boolean {
  check(typeof x === 'boolean', 'switch')
  return x
}
function one<T extends string>(x: unknown, choices: readonly T[]): T {
  check(typeof x === 'string' && choices.includes(x as T), 'option')
  return x as T
}
function array<T>(x: unknown, max: number, read: (item: unknown) => T): T[] {
  check(Array.isArray(x) && x.length <= max, 'list')
  return x.map(read)
}
function bounded<T>(x: unknown, limits: Partial<Record<keyof T, [number, number, boolean?]>>): Partial<T> {
  return Object.fromEntries(
    Object.entries(record(x)).map(([key, value]) => {
      check(Object.hasOwn(limits, key), 'setting')
      const [min, max, integer] = limits[key as keyof T]!
      return [key, num(value, min, max, integer)]
    }),
  ) as Partial<T>
}
function id(x: unknown): string {
  const key = text(x, 48)
  check(/^[a-zA-Z][a-zA-Z0-9_-]*$/.test(key) && !Object.hasOwn(Object.prototype, key), 'component ID')
  return key
}

/** What a brief asked for. The words came from someone's document, so they are only ever shown as text. */
function origin(c: Record<string, unknown>): Pick<Definition, 'from' | 'asks'> {
  const words = (x: unknown, max: number) =>
    text(typeof x === 'string' ? x.replace(/[\u0000-\u001f\u007f]+/g, ' ') : x, max)
  return {
    ...(c.from === undefined ? {} : { from: words(c.from, 300) }),
    ...(c.asks === undefined
      ? {}
      : {
          asks: array(c.asks, 400, (item) => {
            const a = record(item)
            return {
              id: words(a.id, 40),
              text: words(a.text, 1000),
              page: num(a.page, 0, 1e5, true),
              topic: one(a.topic, Object.keys(TOPICS) as Topic[]),
              must: flag(a.must),
            }
          }),
        }),
  }
}

/** Reconstruct only the subset produced by Describe, Read my code and Draw it. */
export function definition(value: unknown): Definition {
  const c = record(value),
    s = record(c.scenario),
    slo = record(s.slo),
    v = record(s.value)
  const key = id(s.id)
  check(/^mine-[a-z0-9]+$/.test(key), 'custom system ID')
  const scenario: Scenario = {
    id: key,
    title: text(s.title),
    line: typeof s.line === 'string' ? text(s.line.replace(/[\r\n\t]+/g, ' '), 600) : text(s.line),
    group: 'industry',
    sector: text(s.sector),
    pattern: id(s.pattern),
    who: text(s.who),
    audience: one(s.audience, ['staff', 'customers', 'partners', 'machines']),
    load: bounded<Scenario['load']>(s.load, {
      perDay: [1, 1e9],
      users: [0, 1e9],
      steps: [1, 15, true],
      pages: [0, 1e6],
    }),
    systems: array(s.systems, 64, (x) => text(x)),
    data: array(s.data, 8, (x) =>
      one(x, ['public', 'internal', 'personal', 'health', 'payment', 'secret', 'children', 'biometric']),
    ),
    rule3: one(s.rule3, [
      'biometrics',
      'infrastructure',
      'education',
      'employment',
      'essential-services',
      'law',
      'migration',
      'justice',
      'product-safety',
      'none',
    ]),
    autonomy: num(s.autonomy, 0, 4, true) as Scenario['autonomy'],
    slo: { p95: num(slo.p95, 0.001, 36000), ok: num(slo.ok, 0, 100) },
    value: {
      kind: one(v.kind, ['minutes', 'dollars']),
      each: num(v.each, 0, 1e8),
      share: num(v.share, 0, 1),
      ...(v.rate !== undefined ? { rate: num(v.rate, 0, 1e8) } : {}),
    },
    first: text(s.first),
    worst: text(s.worst, 300),
    evals: array(s.evals, 10, (item) => {
      const e = record(item)
      return {
        what: text(e.what, 120),
        target: num(e.target, 0, 100),
        now: num(e.now, 0, 100),
        cases: num(e.cases, 1, 10000, true),
        by: one(e.by, ['code', 'model', 'people']),
      }
    }),
    rules: array(s.rules, 20, (x) => text(x)),
    tags: array(s.tags, 20, (x) => text(x)),
  }
  check(scenario.evals.length, 'evaluation list')
  if (scenario.pattern !== 'mine') {
    const pattern = patternById.get(scenario.pattern)
    check(pattern && c.drawing === undefined, 'system pattern')
    return { scenario, pattern, ...origin(c) }
  }
  const drawing = readDrawing(c.drawing)
  check(scenario.load.steps === drawing.steps, 'drawing step count')
  return {
    scenario,
    drawing,
    pattern: { ...patternFrom(drawing, kindWords, scenario.title), id: key },
    ...origin(c),
  }
}
export function readDrawing(value: unknown): Drawing {
  const d = record(value),
    ids = new Set<string>()
  const nodes: Drawing['nodes'] = array(d.nodes, 64, (item) => {
    const n = record(item),
      key = id(n.id)
    check(!ids.has(key) && Array.isArray(n.at) && n.at.length === 2, 'drawing node')
    ids.add(key)
    return {
      id: key,
      name: text(n.name),
      kind: one(n.kind, Object.keys(LINE_OF) as (keyof typeof LINE_OF)[]),
      line: one(n.line, ['request', 'knowledge', 'action', 'background', 'control']),
      at: [num(n.at[0], 0, 200), num(n.at[1], 0, 200)],
      ...(n.model !== undefined ? { model: one(n.model, ['main', 'helper'] as const) } : {}),
    }
  })
  const steps = num(d.steps, 1, 15, true),
    starts = nodes.filter((x) => x.kind === 'channel'),
    seen = new Set<string>()
  check(starts.length === 1, 'drawing starting point')
  const edges: Drawing['edges'] = array(d.edges, 128, (item) => {
    const e = record(item),
      from = id(e.from),
      to = id(e.to),
      pair = from + '>' + to
    check(ids.has(from) && ids.has(to) && !seen.has(pair) && to !== starts[0]!.id, 'drawing connection')
    seen.add(pair)
    return {
      from,
      to,
      label: text(e.label, 180),
      n: num(e.n, 1, 40),
      p: num(e.p, 0, 1),
      later: flag(e.later),
      effect: flag(e.effect),
    }
  })
  // Bound branching before patternFrom expands shared downstream paths into calls.
  const busy = new Set<string>(),
    sizes = new Map<string, number>()
  function size(key: string): number {
    check(!busy.has(key), 'drawing cycle')
    if (sizes.has(key)) return sizes.get(key)!
    busy.add(key)
    let count = 1
    for (const edge of edges)
      if (edge.from === key) {
        count += Math.ceil(edge.n) * size(edge.to)
        check(count <= 512, 'drawing complexity')
      }
    busy.delete(key)
    sizes.set(key, count)
    return count
  }
  for (const key of ids) size(key)
  return { nodes, edges, steps }
}

export function readReplay(
  value: unknown,
  { scenario: s, pattern: p }: Definition,
  legacy = false,
): Replay {
  const x = record(value),
    d = record(x.design),
    k = record(d.knobs)
  check(d.scenario === s.id, 'scenario')
  const target = one(d.target, ['aws', 'azure', 'gcp', 'hybrid', 'neutral'] as const),
    base = one(d.base, ['aws', 'azure', 'gcp'] as const)
  const part = (v: unknown) => one(v, Object.keys(p.parts))
  const knobs = defaultKnobs(s, p)
  const limits: Record<string, [number, number, boolean?]> = {
    routes: [1, 2, true],
    quotaStep: [0, 3, true],
    serverStep: [0, 3, true],
    capStep: [0, 10, true],
    cacheHit: [0, 1],
    promptCache: [0, 1],
    batchShare: [0, 1],
    smallShare: [0, 1],
    trim: [0, 0.95],
    stepCap: [0, 64],
    outputCap: [0, 1e6],
    retries: [0, 6, true],
    timeoutS: [0.001, 120000],
    giveUp: [1, 20],
    clientRetries: [0, 5, true],
    warm: [0, 10],
    commit: [0, 1],
    tuning: [0, 9, true],
    reviewShare: [0, 1],
    reserve: [0, 1.2],
  }
  // Settings that came after the first version 2 files. A file without them means the usual setting.
  const added = ['reserve', 'spill', 'links', 'checkFirst']
  for (const key of Object.keys(k)) check(Object.hasOwn(knobs, key), 'knob')
  for (const key of Object.keys(knobs) as (keyof typeof knobs)[]) {
    if ((legacy || added.includes(key)) && !Object.hasOwn(k, key)) continue
    const v = k[key]
    if (key === 'tier' || key === 'helperTier') knobs[key] = one(v, ['small', 'medium', 'large'])
    else if (key === 'standby') knobs.standby = array(v, 64, part)
    else if (typeof knobs[key] === 'boolean') Object.assign(knobs, { [key]: flag(v) })
    else Object.assign(knobs, { [key]: num(v, ...limits[key]!) })
  }
  const products = Object.fromEntries(
    Object.entries(record(d.products)).flatMap(([key, v]) => {
      const name = part(key),
        now = typeof v === 'string' ? (MOVED[v]?.[target] ?? v) : ''
      const offered = productsFor(p.parts[name]!.kind, target, base).some((y) => y.id === now)
      // In saved work, a product that is no longer offered gives way to the usual choice.
      // It must not lock everything else away.
      if (!offered && legacy) return []
      check(offered, 'product')
      return [[name, now]]
    }),
  )
  const removed = array(d.removed, 64, part)
  check(
    removed.every((key) => !p.parts[key]!.core),
    'removed core component',
  )
  const faults = array<Fault>(d.faults, 64, (item) => {
    const f = record(item),
      from = num(f.from, 0, 1),
      to = num(f.to, 0, 1)
    const kind = one(f.kind, ['down', 'slow', 'errors', 'limit'] as const)
    check(to > from, 'fault timing')
    return {
      part: part(f.part),
      kind,
      from,
      to,
      ...(f.by === undefined ? {} : { by: kind === 'errors' ? num(f.by, 0, 1) : num(f.by, 1, 100) }),
    }
  })
  const design: Design = {
    scenario: s.id,
    target,
    base,
    area: one(d.area, ['us', 'eu']),
    load: num(d.load, 0.01, 1000),
    knobs,
    removed,
    products,
    faults,
  }
  return {
    design,
    shape: one(x.shape, ['steady', 'spike', 'ramp', 'day', 'bursty']),
    seed: num(x.seed, 0, 1e9, true),
    requests: num(x.requests, 50, 100000, true),
    declared: array(x.declared, 64, (item) =>
      one(
        item,
        CONTROL_LIST.map((c) => c.id),
      ),
    ),
    evalSeed: num(x.evalSeed, 0, 1e9, true),
    evalScale: num(x.evalScale, 0.25, 6),
    evalRuns: num(x.evalRuns, 0, 1e9, true),
    terms: bounded<Terms>(x.terms, {
      adoption: [0.05, 1],
      ramp: [1, 30],
      realised: [0.05, 1],
      buildWeeks: [1, 300],
      weekCost: [1000, 1e6],
      supportPeople: [0, 100],
      discount: [0, 0.25],
      growth: [-0.2, 1],
      costOfMistake: [0, 1e7],
    }),
  }
}

export function parseDesign(raw: string): Opened {
  check(raw.length <= MAX_FILE, 'file size')
  const data = record(JSON.parse(raw))
  check(data.format === 'rush-hour-design' && (data.version === 1 || data.version === 2), 'design format')
  const legacy = data.version === 1
  check(legacy || data.engine === ENGINE, 'simulation engine version')
  const key = id(record(data.design).scenario)
  const scenario = scenarioById.get(key)
  check(!scenario || data.custom === undefined, 'custom definition')
  const def = scenario ? { scenario, pattern: patternById.get(scenario.pattern)! } : definition(data.custom)
  const replay = readReplay(
    legacy ? { ...defaults, shape: 'steady', declared: [], terms: {}, ...data } : data,
    def,
    legacy,
  )
  return { ...def, replay, warning: legacy ? legacyWarning : '' }
}

/** Catalog links contain settings only. Custom text and drawings travel in a design file. */
export function encodeCode(replay: Replay): string {
  check(scenarioById.has(replay.design.scenario), 'shared scenario')
  return Array.from(new TextEncoder().encode(JSON.stringify(designFile(replay))), (b) =>
    b.toString(16).padStart(2, '0'),
  ).join('')
}
export function decodeCode(code: string): Opened {
  check(code.length <= 2 * MAX_FILE && /^(?:[a-f0-9]{2})+$/i.test(code), 'design code')
  const raw = new TextDecoder('utf-8', { fatal: true }).decode(
    Uint8Array.from(code.match(/../g)!, (x) => parseInt(x, 16)),
  )
  const x = record(JSON.parse(raw))
  if (x.format) {
    check(!x.custom, 'custom link')
    return parseDesign(raw)
  }
  // Legacy compact hex-encoded link, expanded before validation.
  const design = {
    scenario: x.s,
    target: x.t ?? 'aws',
    base: x.b ?? 'aws',
    area: x.a ?? 'us',
    load: x.l ?? 1,
    knobs: x.k ?? {},
    removed: x.r ?? [],
    products: x.p ?? {},
    faults: x.f ?? [],
  }
  return parseDesign(
    JSON.stringify({
      format: 'rush-hour-design',
      version: 1,
      design,
      shape: x.h ?? 'steady',
      declared: x.c ?? [],
    }),
  )
}

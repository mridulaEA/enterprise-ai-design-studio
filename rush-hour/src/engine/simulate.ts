import { assess, num, resolve, near, secs, tokensPerCall, type Destination, type Part } from './model.ts'
import { evaluate } from './formula.ts'
import { rank, Random, sorted } from './stats.ts'
import type { Call, Design, Fault, Kind, Pattern, Scenario, Shape } from './types.ts'

/**
 * Request-by-request simulation. Every request walks the same route as on the map: it waits for a free slot,
 * uses it, may be turned away by a limit, may fail, may be tried again, and may be abandoned by someone who
 * stopped waiting. Nothing here is drawn from a curve. Same design and seed, same run.
 */
export type Outcome = 'ok' | 'late' | 'failed' | 'limited'
export interface Span { part: string; label: string; at: number; wait: number; took: number; ok: boolean; note?: string; product?: string; standby?: boolean; cacheResult?: 'hit' | 'miss' | 'error' }
export interface Trace { id: number; at: number; took: number; outcome: Outcome; spans: Span[] }
export interface PartStats { calls: number; attempts: number; failed: number; turnedAway: number; waitMean: number; waitMax: number; busy: number; queueMax: number; units: number }
export interface Moment { t: number; offered: number; ok: number; bad: number; p95: number; busy: Record<string, number>; queue: Record<string, number> }
export interface Run {
  /** Sampling target supplied by the caller. Actual arrivals vary. */
  requested: number
  seconds: number; seed: number; shape: Shape; faults: Fault[]
  /** How many real requests each one followed stands for. One, except in very busy systems. */
  each: number
  requests: number; ok: number; late: number; failed: number; limited: number; okRate: number
  p50: number; p95: number; p99: number; mean: number
  offered: number; goodput: number
  duplicates: number; deferred: number; wasted: number; attemptsPerCall: number
  moments: Moment[]; parts: Record<string, PartStats>; traces: Trace[]
  story: string[]
}
export interface RunOptions { seed?: number; shape?: Shape; requests?: number; faults?: Fault[]; seconds?: number }

/**
 * A busy system sees thousands of requests a second. Past this many, each request followed stands for several,
 * and every part keeps the same share of its room, so lines form at the same load. It keeps a run well under a second.
 */
const MOST = 12_000

const SOFT = new Set<Kind>(['cache', 'rerank', 'monitor', 'trace', 'evals'])
const RETRIED = new Set<Kind>(['browser', 'image', 'video', 'model', 'tools', 'external', 'embed', 'vector', 'guard', 'db', 'ocr', 'stt', 'tts', 'warehouse', 'graph', 'scorer', 'features', 'files', 'sandbox', 'queue', 'workflow', 'policy', 'modelgw', 'rerank'])
const BASE_ERRORS: Partial<Record<Kind, number>> = { channel: 0, edge: 0.00002, app: 0.00005, worker: 0.0005, modelgw: 0.00005, model: 0.003, external: 0.004, tools: 0.001, sandbox: 0.004, stt: 0.002, ocr: 0.002, browser: 0.005, image: 0.003, video: 0.004 }

export class Clock {
  now = 0
  private heap: { t: number; n: number; go: () => void }[] = []
  private n = 0
  at(t: number, go: () => void) {
    const h = this.heap, e = { t, n: this.n++, go }
    h.push(e)
    let i = h.length - 1
    while (i > 0) { const p = (i - 1) >> 1; if (less(h[p]!, e)) break; h[i] = h[p]!; i = p }
    h[i] = e
  }
  in(ms: number, go: () => void) { this.at(this.now + Math.max(0, ms), go) }
  step(): boolean {
    const h = this.heap
    const top = h[0]
    if (!top) return false
    const last = h.pop()!
    if (h.length) {
      let i = 0
      for (;;) {
        let c = 2 * i + 1
        if (c >= h.length) break
        if (c + 1 < h.length && less(h[c + 1]!, h[c]!)) c++
        if (less(last, h[c]!)) break
        h[i] = h[c]!; i = c
      }
      h[i] = last
    }
    this.now = top.t
    top.go()
    return true
  }
}
const less = (a: { t: number; n: number }, b: { t: number; n: number }) => a.t < b.t || (a.t === b.t && a.n < b.n)

/** A part with a fixed number of slots and a line of waiting work. */
export class Station {
  busy = 0; units: number; coming = 0
  private line: ((wait: number) => void)[] = []; private since: number[] = []; private head = 0
  waitSum = 0; waitMax = 0; waits = 0; queueMax = 0; busyArea = 0; slotArea = 0; private last = 0; quiet = 0; private markBusy = 0; private markAt = 0
  private clock: Clock; readonly per: number; private deep: number
  constructor(clock: Clock, units: number, per: number, deep: number) { this.clock = clock; this.units = units; this.per = per; this.deep = deep }
  get slots() { return Math.max(1, Math.round(this.units * this.per)) }
  get waitingNow() { return this.line.length - this.head }
  private tally() { const dt = this.clock.now - this.last; this.busyArea += dt * this.busy; this.slotArea += dt * this.slots; this.last = this.clock.now }
  recentBusy() { this.tally(); const v = (this.busyArea - this.markBusy) / Math.max(1, this.clock.now - this.markAt); this.markBusy = this.busyArea; this.markAt = this.clock.now; return v }
  enter(resume: (wait: number) => void) {
    this.tally()
    if (this.busy < this.slots) { this.busy++; this.waits++; resume(0); return }
    if (this.waitingNow >= Math.max(this.deep, this.slots * 25)) { resume(-1); return }
    this.line.push(resume); this.since.push(this.clock.now)
    this.queueMax = Math.max(this.queueMax, this.waitingNow)
  }
  leave() { this.tally(); this.busy--; this.pull() }
  grow(units: number) { this.tally(); this.units = units; this.pull() }
  private pull() {
    while (this.busy < this.slots && this.head < this.line.length) {
      const resume = this.line[this.head]!, wait = this.clock.now - this.since[this.head]!
      this.head++
      if (this.head > 2000 && this.head * 2 > this.line.length) { this.line = this.line.slice(this.head); this.since = this.since.slice(this.head); this.head = 0 }
      this.busy++; this.waits++; this.waitSum += wait; this.waitMax = Math.max(this.waitMax, wait)
      resume(wait)
    }
  }
}
/** A rate limit: a bucket that refills at a steady pace. */
class Bucket {
  private level: number; private last = 0; readonly weight: number; private rate: number; private burst: number
  constructor(perSecond: number, burstSeconds: number, weight: number) { this.rate = perSecond / 1000; this.burst = Math.max(perSecond * burstSeconds, weight); this.level = this.burst; this.weight = weight }
  take(now: number, share = 1, weight = this.weight): boolean {
    this.level = Math.min(this.burst, this.level + (now - this.last) * this.rate); this.last = now
    if (this.level < weight * share) return false
    this.level -= weight * share
    return true
  }
}
interface Live { part: Part; station?: Station; buckets: Bucket[]; booked?: Bucket; second?: Bucket; calls: number; attempts: number; failed: number; away: number; recent: number[]; openUntil: number }
interface Req {
  id: number; at: number; gone: boolean; spans: Span[] | null; tries: number; why: 'failed' | 'limited'
  /** Actions that happened although the answer was lost, and actions done in this try of a job. */
  extra: number; done: number
  /** Jobs run by a durable workflow pick up at the step that failed. */
  durable: boolean
  /** Work nobody is waiting for, such as a review. It may take as long as it needs. */
  aside: boolean
}
type Wait = number | ((resume: (v: number) => void) => void)
type Work = Generator<Wait, boolean, number>

export const shapeAt = (shape: Shape, x: number): number =>
  shape === 'spike' ? (x > 0.35 && x < 0.55 ? 3 : 0.8) : shape === 'ramp' ? 0.2 + 1.6 * x : shape === 'day' ? 0.25 + 1.1 * Math.sin(Math.PI * Math.min(1, x * 1.05)) ** 1.5 : shape === 'bursty' ? (Math.floor(x * 14) % 2 ? 1.9 : 0.35) : 1
const TOP: Record<Shape, number> = { steady: 1, spike: 3, ramp: 1.8, day: 1.35, bursty: 1.9 }

export function simulate(scenario: Scenario, pattern: Pattern, design: Design, options: RunOptions = {}): Run {
  const { seed = 7, shape = 'steady', faults = design.faults, requests: want = 4000 } = options
  const r = resolve(scenario, pattern, design)
  const sized = assess(scenario, pattern, design)
  const k = design.knobs
  const real = Math.max(0, r.peakRps)
  const seconds = Math.max(0, options.seconds ?? (want > 0 && real > 0 ? Math.min(4 * 3600, Math.max(real * 60 > 30000 ? Math.max(8, 30000 / real) : 60, want / real)) : 0))
  const each = Math.max(1, Math.ceil(real * seconds / MOST)), rate = real / each
  const end = seconds * 1000
  const rand = new Random(seed)
  const clock = new Clock()
  const flow = r.flow
  const patience = k.timeoutS * 1000
  /** The first pause before trying again. Quick for a payment check, slow for a long job. */
  const pause = Math.min(2000, Math.max(8, patience * 0.015))

  /* ------------------------------ Set up ------------------------------- */
  const live = new Map<string, Live>()
  // One shared bucket per product, charged at the size of the individual caller.
  const tokenPools = new Map<string, { main: Bucket; spare?: Bucket }>()
  const start = shapeAt(shape, 0)
  for (const part of r.parts.values()) {
    const s = sized.parts.get(part.id)!
    const l: Live = { part: s, buckets: [], calls: 0, attempts: 0, failed: 0, away: 0, recent: [], openUntil: 0 }
    if (part.product.scale) l.station = new Station(clock, Math.max(s.minUnits, Math.min(s.maxUnits, Math.ceil(s.peakUnits * Math.min(1, start + 0.1)))), part.slots / each, Math.ceil(400 / each))
    const one = { ...part.vars, peak: 1 }
    for (const { product, allowance } of s.destinations ?? []) {
      if (!allowance) continue
      const weight = tokensPerCall(part, k)
      if ((tokenPools.get(product.id)?.main.weight ?? 0) >= weight) continue
      const rate = allowance.now / 60 / each
      tokenPools.set(product.id, {
        main: new Bucket(rate, 20, weight),
        ...(k.spare ? { spare: new Bucket(rate / k.routes, 20, weight) } : {}),
      })
    }
    // Room of its own, counted in calls that go to this product. It is sold by the minute, so a minute of it can go at once.
    const own = s.destinations?.find(d => d.product.id === s.product.id)
    if (s.booked) l.booked = new Bucket(s.booked.calls * (own?.share ?? 1) / 60 / each, 60, 1)
    // With overflow off, the first route has nothing but that room. Only the second one still has an allowance.
    if (s.booked && !k.spill && !k.spare && k.routes > 1 && own?.allowance) l.second = new Bucket(own.allowance.now * (1 - 1 / k.routes) / 60 / each, 20, tokensPerCall(part, k))
    ;(part.product.caps ?? []).forEach((c, i) => {
      if (!c.rejects) return
      const weight = evaluate(c.use, one)
      if (weight > 0) l.buckets.push(new Bucket(s.caps[i]!.now / each, 5, weight))
    })
    live.set(part.id, l)
  }
  const hit = (part: string, kind: Fault['kind']) => faults.find((f) => f.part === part && f.kind === kind && clock.now >= f.from * end && clock.now < f.to * end)

  /* ------------------------------ Results ------------------------------ */
  const N = 60
  const box = Array.from({ length: N }, () => ({ offered: 0, ok: 0, bad: 0, took: [] as number[] }))
  const boxOf = (t: number) => box[Math.min(N - 1, Math.max(0, Math.floor((t / end) * N)))]!
  const took: number[] = []
  const traces: Trace[] = []
  const count = { ok: 0, late: 0, failed: 0, limited: 0 }
  let requests = 0, duplicates = 0, deferred = 0, modelCalls = 0, modelWaste = 0
  const keepEvery = Math.max(1, Math.round((rate * seconds) / 160))

  const close = (q: Req, outcome: Outcome) => {
    const t = clock.now - q.at
    count[outcome]++
    // Counted where the request began, so a moment shows what became of the people who arrived in it.
    const b = boxOf(q.at)
    if (outcome === 'ok') { b.ok++; b.took.push(t); took.push(t) } else b.bad++
    if (q.spans) traces.push({ id: q.id, at: q.at / 1000, took: t / 1000, outcome, spans: q.spans })
  }

  /* ------------------------------ Calling ------------------------------ */
  const go = (w: Work, done?: (ok: boolean) => void) => {
    const next = (v: number) => {
      const s = w.next(v)
      if (s.done) { done?.(s.value); return }
      if (typeof s.value === 'number') clock.in(s.value, () => next(0)); else s.value(next)
    }
    next(0)
  }

  function* attempt(c: Call, l: Live, q: Req, useSpare: boolean, destination?: Destination): Work {
    const p = l.part
    const ms = destination?.ms ?? p.ms
    l.attempts++
    const began = clock.now
    const note = (ok: boolean, wait: number, why?: string) => {
      if (q.spans && q.spans.length < 60) q.spans.push({
        part: p.id, label: c.label, at: (began - q.at) / 1000, wait: wait / 1000, took: (clock.now - began) / 1000, ok,
        ...(destination ? { product: destination.product.id } : {}), ...(useSpare ? { standby: true } : {}),
        ...(c.hit && !ok ? { cacheResult: 'error' as const } : {}), ...(why ? { note: why } : {}),
      })
    }
    if (k.breaker && clock.now < l.openUntil && !useSpare) { note(false, 0, 'not tried: the breaker is open'); return false }
    if (!useSpare && hit(p.id, 'down')) { yield Math.min(60, p.ms * 3 + 2) * (1 + rand.next()); note(false, 0, 'no answer: the part is down'); return false }
    const squeeze = hit(p.id, 'limit'), slow = hit(p.id, 'slow')
    // A system that has slowed down can also carry less.
    const weight = (squeeze ? squeeze.by ?? 4 : 1) * (slow && !useSpare ? slow.by ?? 5 : 1)
    const pool = destination && tokenPools.get(destination.product.id)
    const bucket = (useSpare ? pool?.spare ?? l.second : undefined) ?? pool?.main
    const standby = useSpare && k.standby.includes(p.id)
    // Reserved capacity is used first. It is yours, so a cut to the shared allowance does not touch it.
    const room = !useSpare && destination?.product.id === p.product.id ? l.booked : undefined
    const booked = !!room?.take(clock.now, slow ? slow.by ?? 5 : 1)
    if (room && !booked && !k.spill) { l.away++; q.why = 'limited'; yield 25; note(false, 0, 'turned away: the reserved capacity was full'); return false }
    if ((!booked && bucket && !bucket.take(clock.now, weight, tokensPerCall(p, k))) ||
        (!standby && l.buckets.some(b => !b.take(clock.now, weight)))) {
      l.away++; q.why = 'limited'; yield 25; note(false, 0, 'turned away: over its limit'); return false
    }
    let wait = 0
    if (l.station) {
      const st = l.station
      wait = yield (resume) => st.enter(resume)
      if (wait < 0) { l.away++; note(false, 0, 'turned away: the queue was full'); return false }
    }
    if (p.kind === 'model') { modelCalls++; if (q.gone) modelWaste++ }
    const own = rand.gamma(ms, destination?.product.cv ?? p.product.cv ?? 0.3) * (slow && !useSpare ? slow.by ?? 5 : 1)
    // Models may take most of the time allowed. Everything else is given up on sooner.
    const limit = p.kind === 'approval' ? Infinity : q.aside ? Math.max(5000, ms * k.giveUp) : p.kind === 'model' ? patience * 0.7 : Math.min(patience * 0.7, Math.max(pause * 2, ms * k.giveUp))
    let ok = true, why: string | undefined
    if (!c.inside && own > limit) { yield limit; ok = false; why = 'took too long'; if (c.effect && rand.chance(0.7)) q.extra++; const st = l.station; if (st) clock.in(own - limit, () => st.leave()) }
    else {
      yield own
      if (c.inside) ok = yield* inner(c, q)
      const errors = hit(p.id, 'errors')
      const bad = (errors && !useSpare ? errors.by ?? 0.3 : 0) + (BASE_ERRORS[p.kind] ?? 0.0001)
      if (ok && rand.chance(bad)) { ok = false; why = 'returned an error'; if (c.effect && rand.chance(0.5)) q.extra++ }
      l.station?.leave()
    }
    if (!ok && !q.gone && q.why !== 'limited') q.why = 'failed'
    note(ok, wait, why)
    return ok
  }

  function* inner(c: Call, q: Req): Work {
    const mean = num(c.repeat, flow, 1)
    let rounds = 1
    if (c.repeat !== undefined && mean > 1) {
      rounds = 1 + rand.poisson(mean - 1)
      if (k.stepCap > 0) rounds = Math.min(rounds, k.stepCap)
      else if (!pattern.steady && rand.chance(0.012)) rounds = Math.round(mean * 5) // without a cap, a few requests go round and round
    }
    for (let i = 0; i < rounds; i++) if (!(yield* route(c.inside!, q))) return false
    return true
  }
  const has = (kind: Kind) => [...live.values()].some((l) => l.part.kind === kind)
  const queued = has('queue'), durable = has('workflow')

  function* one(c: Call, q: Req): Work {
    const l = live.get(c.to)
    if (!l) return c.inside ? yield* inner(c, q) : !pattern.parts[c.to]?.core
    l.calls++
    const kind = l.part.kind
    // A failed job goes back on the queue. A durable workflow goes on from the step that failed. With neither, it is lost.
    const job = kind === 'worker' && !!c.inside
    const tries = job ? (queued && !durable ? 2 + k.retries : 1) : RETRIED.has(kind) && (!c.inside || kind === 'tools') ? 1 + k.retries : 1
    if (job) q.durable = durable
    const copy = k.standby.includes(c.to)
    // Select once per logical call. A retry stays with its original destination.
    const routes = l.part.destinations
    const destination = routes && routes.length > 1 && !rand.chance(routes[0]!.share) ? routes[1] : routes?.[0]
    for (let i = 0; i < tries; i++) {
      if (i > 0) yield (job ? Math.max(1500, pause) : pause) * 2 ** i * (0.5 + rand.next())
      if (job) { q.extra += q.done; q.done = 0 }
      if ((i > 0 || q.extra > 0) && c.effect && k.checkFirst && !(k.breaker && clock.now < l.openUntil)) {
        // No answer does not mean no. So look first, and while even that gets no answer, change nothing.
        const { effect: _, inside: __, ...look } = c
        if (!(yield* attempt({ ...look, label: 'did it happen?' }, l, q, false))) { l.failed++; continue }
        if (q.extra > 0) { q.extra--; q.done++; return true }
      }
      const resting = k.breaker && clock.now < l.openUntil
      let ok = yield* attempt(c, l, q, false, destination)
      if (!c.inside && !resting) {
        l.recent.push(ok ? 0 : 1)
        if (l.recent.length > 20) l.recent.shift()
        if (k.breaker && !ok && l.recent.length >= 10 && l.recent.filter(Boolean).length >= 10) { l.openUntil = clock.now + 10000; l.recent = [] }
      }
      if (!ok) {
        l.failed++
        if ((kind === 'model' && (k.spare || k.routes > 1)) || copy) {
          ok = yield* attempt(c, l, q, true, destination)
          if (!ok) l.failed++
        }
      }
      if (ok) {
        if (c.effect) { if (q.extra > 0) { if (!k.idempotent) duplicates++; q.extra-- } q.done++ }
        return true
      }
    }
    if (kind === 'external' && k.defer) { deferred++; return true }
    return false
  }

  function* route(calls: Call[], q: Req): Work {
    let skip = false
    let choices: Map<string, Call> | undefined
    for (const c of calls) {
      if (c.unless && live.has(c.unless)) continue
      if (skip && !c.later) continue
      if (c.choice) {
        choices ??= new Map()
        if (!choices.has(c.choice)) {
          const options = calls.filter(x => x.choice === c.choice && live.has(x.to) && num(x.p, flow, 1) > 0)
          if (!options.length) return false
          let draw = rand.next()
          choices.set(c.choice, options.find(x => (draw -= num(x.p, flow, 1)) < 0) ?? options.at(-1)!)
        }
        if (choices.get(c.choice) !== c) continue
      }
      const expected = num(c.n, flow, 1)
      const times = (c.choice || rand.chance(num(c.p, flow, 1)) ? 1 : 0) * (Math.floor(expected) + (rand.chance(expected % 1) ? 1 : 0))
      if (c.later) { for (let i = 0; i < times; i++) go(one(c, { ...q, spans: null, extra: 0, done: 0, durable: false, aside: true })); continue }
      for (let i = 0; i < times; i++) {
        let ok = yield* one(c, q)
        // A tolerated failure lets the rest of the request proceed. It cannot be a cache hit.
        if (!ok && live.has(c.to) && SOFT.has(live.get(c.to)!.part.kind)) continue
        for (let again = 0; !ok && q.durable && again < 1 + k.retries; again++) { yield 1500 * 2 ** again * (0.5 + rand.next()); ok = yield* one(c, q) }
        if (!ok) return false
        if (c.hit && live.has(c.to)) {
          skip = rand.chance(num(c.hit, flow, 0))
          const span = q.spans?.at(-1)
          if (span?.part === c.to && span.ok) span.cacheResult = skip ? 'hit' : 'miss'
          if (skip) break
        }
      }
    }
    return true
  }

  const arrive = (tries: number) => {
    const id = requests++
    const q: Req = { id, at: clock.now, gone: false, spans: id % keepEvery === 0 ? [] : null, tries, why: 'failed', extra: 0, done: 0, durable: false, aside: false }
    boxOf(clock.now).offered++
    let ended = false
    clock.in(patience, () => {
      if (ended) return
      q.gone = true; ended = true
      close(q, 'late')
      if (tries < k.clientRetries && clock.now < end) clock.in(400 + rand.next() * 600, () => arrive(tries + 1))
    })
    go(route(r.plan, q), (ok) => {
      if (ended) return
      ended = true
      close(q, ok ? 'ok' : q.why)
      if (!ok && tries < k.clientRetries && clock.now < end) clock.in(400 + rand.next() * 600, () => arrive(tries + 1))
    })
  }
  const nextArrival = () => {
    clock.in(rand.exponential(1000 / (rate * TOP[shape])), () => {
      if (clock.now >= end) return
      if (rand.chance(shapeAt(shape, clock.now / end) / TOP[shape])) arrive(0)
      nextArrival()
    })
  }
  if (rate > 0 && end > 0) nextArrival()

  /* ------------------------------ Growing ------------------------------ */
  const moments: Moment[] = []
  const every = Math.max(1500, Math.min(15000, end / 40))
  const scaleUp = () => {
    for (const l of live.values()) {
      const st = l.station, scale = l.part.product.scale
      if (!st || !scale || scale.delayS <= 0) continue
      const need = Math.ceil((st.recentBusy() / 0.68 + st.waitingNow * 0.5) / st.per)
      let room = l.part.maxUnits
      if (l.part.pool) for (const o of live.values()) if (o !== l && o.part.pool === l.part.pool && o.station) room -= o.station.units + o.station.coming
      const want = Math.max(l.part.minUnits, Math.min(need, Math.max(st.units, room)))
      if (want > st.units + st.coming) {
        const add = want - st.units - st.coming
        st.coming += add; st.quiet = 0
        clock.in(Math.min(scale.delayS * 1000, end * 0.25), () => { st.coming -= add; st.grow(st.units + add) })
      } else if (want < st.units * 0.75) { if (++st.quiet > 6) { st.quiet = 0; st.grow(Math.max(want, l.part.minUnits)) } } else st.quiet = 0
    }
    if (clock.now < end) clock.in(every, scaleUp)
  }
  clock.in(every, scaleUp)
  const look = (i: number) => clock.at(((i + 1) * end) / N - 0.001, () => {
    const busy: Record<string, number> = {}, queue: Record<string, number> = {}
    for (const [id, l] of live) if (l.station) { busy[id] = l.station.busy / l.station.slots; queue[id] = l.station.waitingNow }
    moments.push({ t: ((i + 1) * seconds) / N, offered: 0, ok: 0, bad: 0, p95: 0, busy, queue })
    if (i + 1 < N) look(i + 1)
  })
  look(0)

  const hardStop = end + patience * 1.5 + 1000
  let guard = 0
  while (clock.now < hardStop && guard++ < 6_000_000 && clock.step());

  /* ------------------------------ Summary ------------------------------ */
  box.forEach((b, i) => { const m = moments[i]; if (m) { m.offered = b.offered; m.ok = b.ok; m.bad = b.bad; m.p95 = rank(sorted(b.took), 0.95) / 1000 } })
  const all = sorted(took)
  const parts: Record<string, PartStats> = {}
  let attempts = 0, calls = 0
  for (const [id, l] of live) {
    const s = l.station
    if (!l.part.spec.core || l.part.kind !== 'app') { attempts += l.attempts; calls += l.calls }
    parts[id] = { calls: l.calls, attempts: l.attempts, failed: l.failed, turnedAway: l.away, waitMean: s && s.waits ? s.waitSum / s.waits / 1000 : 0, waitMax: s ? s.waitMax / 1000 : 0, busy: s ? s.busyArea / Math.max(1, s.slotArea) : 0, queueMax: s?.queueMax ?? 0, units: s?.units ?? 0 }
  }
  const finished = count.ok + count.late + count.failed + count.limited
  const run: Run = {
    seconds, seed, shape, faults, each, requested: want, requests: finished, ...count, okRate: finished ? count.ok / finished : 0,
    p50: rank(all, 0.5) / 1000, p95: rank(all, 0.95) / 1000, p99: rank(all, 0.99) / 1000, mean: all.length ? all.reduce((a, b) => a + b, 0) / all.length / 1000 : 0,
    offered: seconds ? requests * each / seconds : 0, goodput: seconds ? count.ok * each / seconds : 0, duplicates: duplicates * each, deferred: deferred * each, wasted: modelCalls ? modelWaste / modelCalls : 0, attemptsPerCall: calls ? attempts / calls : 0,
    moments, parts, traces: traces.sort((a, b) => a.at - b.at), story: [],
  }
  run.story = tell(run, scenario, r.parts, k.timeoutS)
  return run
}

/** What happened, in time order and plain words. Every sentence comes from the run's own numbers. */
function tell(run: Run, scenario: Scenario, parts: Map<string, Part>, patience: number): string[] {
  if (!run.requests) return ['Untested. No requests finished. Increase the duration or traffic and run again.']
  const name = (id: string) => parts.get(id)?.name ?? id
  const clockTime = (t: number) => (run.seconds > 5400 ? `${(t / 3600).toFixed(1)} h` : run.seconds > 300 ? `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}` : `${t.toFixed(run.seconds < 20 ? 1 : 0)} s`)
  const out: { t: number; s: string }[] = []
  const words: Record<Fault['kind'], string> = { down: 'stopped answering', slow: 'slowed down', errors: 'began returning errors', limit: 'had its allowance cut' }
  for (const f of run.faults) { out.push({ t: f.from * run.seconds, s: `${name(f.part)} ${words[f.kind]}.` }); if (f.to < 1) out.push({ t: f.to * run.seconds, s: `${name(f.part)} came back to normal.` }) }
  for (const id of Object.keys(run.parts)) {
    const first = run.moments.find((m) => (m.queue[id] ?? 0) > 5 && (m.busy[id] ?? 0) > 0.95)
    if (first) out.push({ t: first.t, s: `Every slot at ${name(id)} was taken and work began to queue, ${Math.round(first.queue[id]!)} deep at that moment.` })
  }
  const bad = run.okRate > 0.997 ? undefined : run.moments.find((m) => m.bad >= 2 && m.bad / (m.ok + m.bad) > 0.04)
  if (bad) {
    const worst = Object.entries(run.parts).filter(([, s]) => s.turnedAway + s.failed > 0).sort((a, b) => b[1].turnedAway + b[1].failed - a[1].turnedAway - a[1].failed)[0]
    const why = run.late > run.failed + run.limited ? `people gave up after ${secs(patience)}` : worst ? (worst[1].turnedAway > worst[1].failed / 2 ? `${name(worst[0])} turned work away at its limit` : `calls to ${name(worst[0])} failed`) : 'calls failed'
    out.push({ t: bad.t, s: `Requests began to fail because ${why}.` })
    const lastFault = Math.max(0, ...run.faults.filter((f) => f.to < 1).map((f) => f.to * run.seconds))
    const well = run.moments.find((m) => m.t > Math.max(bad.t, lastFault) && m.ok > 3 && m.bad / (m.ok + m.bad) < 0.01)
    if (well && lastFault > 0) out.push({ t: well.t + 0.001, s: `Service was healthy again, ${secs(Math.max(0, well.t - lastFault))} after the fault cleared.` })
    else if (!well && lastFault > 0) out.push({ t: run.seconds, s: 'The fault cleared, but the service had not recovered by the end of the run.' })
  }
  const lines = out.sort((a, b) => a.t - b.t).map((x) => `At ${clockTime(x.t)}: ${x.s}`)
  if (run.attemptsPerCall > 1.15) lines.push(`Retries turned every 10 calls into ${(run.attemptsPerCall * 10).toFixed(0)}, which added load at the worst time.`)
  if (run.wasted > 0.03) lines.push(`${Math.round(run.wasted * 100)}% of model calls were for people who had already given up.`)
  if (run.duplicates > 0) lines.push(`${run.duplicates} action${run.duplicates === 1 ? ' was' : 's were'} carried out twice, because a retry followed an answer that got lost.`)
  if (run.deferred > 0) lines.push(`${run.deferred} request${run.deferred === 1 ? '' : 's'} used the last known copy, or left a change waiting in line until the system came back.`)
  const goal = scenario.slo
  const met = meets(run, scenario)
  lines.push(`${(run.okRate * 100).toFixed(run.okRate > 0.999 ? 2 : 1)}% of requests worked, and 95 in 100 finished within ${near(run.p95, goal.p95)}. ${met ? 'That meets the target.' : `The target is ${goal.ok}% within ${secs(goal.p95)}, so this falls short.`}`)
  return lines
}
/** A short run cannot prove 99.95%. This allows for the luck of the draw, so one failure in a thousand does not sink a good design. */
export const failuresAllowed = (requests: number, ok: number) => { const f = requests * (1 - ok / 100); return f + 1.64 * Math.sqrt(Math.max(f, 0.3)) }
export const meets = (run: Run, s: Scenario) => run.requests > 0 && run.ok > 0 && run.requests - run.ok <= failuresAllowed(run.requests, s.slo.ok) && run.p95 <= s.slo.p95

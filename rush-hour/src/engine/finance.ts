import { mistakes, countsMistakes } from './evals.ts'
import { assess, type Assessment } from './model.ts'
import { rank, Random, sorted } from './stats.ts'
import type { Design, Pattern, Scenario } from './types.ts'

/* ------------------------------ Business case ------------------------------ */
/** Everything here is an assumption you can change. None of it is vendor data. The starting values are cautious on purpose. */
export interface Terms {
  months: number; discount: number
  /** Share of the possible work that really moves over, and how many months it takes to get there. */
  adoption: number; ramp: number
  /** How much of the time saved turns into money. Ten minutes here and there is rarely a saved salary. */
  realised: number
  buildWeeks: number; weekCost: number; supportPeople: number; personMonth: number
  /** Cost of showing each member of staff how to use it. */
  training: number
  growth: number; priceDrop: number
  /** Dollars to put one mistake right, and the share of mistakes that come back to you. */
  costOfMistake: number; noticed: number
}
const SIZE: Record<string, number> = { rag: 12, agent: 18, crew: 20, docs: 14, voice: 20, sql: 12, gateway: 14, score: 20, batch: 14, edge: 24, private: 20, graph: 20, author: 14, code: 14, recs: 20, stream: 20, evalops: 8, chat: 12, notes: 12, browser: 14, creative: 16, tuned: 16 }
export function terms(s: Scenario, p: Pattern, d: Design): Terms {
  const listed = s.rule3 !== 'none', time = s.value.kind === 'minutes'
  const each = time ? (s.value.each / 60) * (s.value.rate ?? 40) : s.value.each
  return {
    months: 36, discount: 0.1, adoption: 0.5, ramp: 12, realised: time ? 0.25 : 0.4,
    buildWeeks: Math.round((SIZE[p.id] ?? 14) * (listed ? 1.35 : 1) * (1 + s.systems.length * 0.08)) + d.knobs.tuning, weekCost: 38000, supportPeople: s.autonomy >= 2 || listed ? 3 : 2, personMonth: 12500,
    training: s.audience === 'staff' ? 150 : 0, growth: 0, priceDrop: 0, costOfMistake: Math.max(time ? 5 : 0.01, +(each * (listed ? 8 : 3)).toPrecision(2)), noticed: 0.1,
  }
}
/** When the people who save the time are also the ones who review, their reading comes off the saving. */
export const sameHands = (a: Assessment) => a.scenario.value.kind === 'minutes' && a.scenario.audience === 'staff' && a.design.knobs.reviewShare >= 0.5 && a.people > 0
/** What one result is worth when it works, in dollars. */
export const worth = (s: Scenario) => (s.value.kind === 'minutes' ? (s.value.each / 60) * (s.value.rate ?? 40) : s.value.each) * s.value.share

export interface Case {
  terms: Terms; build: number; training: number; monthlyValue: number; monthlyCost: number; flows: number[]; running: number[]
  npv: number; irr: number | null; payback: number | null; total: number; yearOne: number
  parts: { value: number; tech: number; people: number; support: number; errors: number }
}
export const npv = (rate: number, flows: number[]) => flows.reduce((sum, f, i) => sum + f / (1 + rate) ** (i / 12), 0)
/** Yearly return that brings the value to nothing, found by halving the gap. */
export function irr(flows: number[]): number | null {
  if (!flows.some((f) => f < 0) || !flows.some((f) => f > 0)) return null
  let low = -0.95, high = 1
  while (npv(high, flows) > 0 && high < 1e6) high *= 4
  if (npv(low, flows) < 0 || npv(high, flows) > 0) return null
  for (let i = 0; i < 90; i++) { const mid = (low + high) / 2; if (npv(mid, flows) > 0) low = mid; else high = mid }
  return (low + high) / 2
}
const through = new WeakMap<Assessment, number>()
type Change = { value?: number; tech?: number; build?: number }

/** Reprice at actual demand. The bill includes minimum replicas, storage,
 * commitments, free tiers and stepwise capacity that survive low adoption. */
function technologyAt(a: Assessment, share: number) {
  if (share === 1) return a.tech
  return assess(a.scenario, a.pattern, { ...a.design, load: a.design.load * share }).tech
}

export function businessCase(a: Assessment, t: Terms, change: Change = {}): Case {
  const prices = new Map<number, number>()
  return cashFlows(a, t, change, share => {
    if (!prices.has(share)) prices.set(share, technologyAt(a, share))
    return prices.get(share)!
  })
}

function cashFlows(a: Assessment, t: Terms, change: Change, priceAt: (share: number) => number): Case {
  const s = a.scenario
  let wrong = through.get(a)
  if (wrong === undefined) through.set(a, (wrong = countsMistakes(a.pattern) ? mistakes(s, a.pattern, a).through : 0))
  const own = sameHands(a), rate = s.value.kind === 'minutes' ? s.value.rate ?? 40 : 0
  const each = worth(s) - (own ? (a.work.reviewMin / 60) * a.design.knobs.reviewShare * rate : 0)
  const value = a.requests * each * t.realised * (change.value ?? 1)
  const tech = (share: number) => priceAt(share) * (change.tech ?? 1)
  const monthlyTech = tech(t.adoption), people = own ? 0 : a.people, support = t.supportPeople * t.personMonth, errors = wrong * t.costOfMistake * t.noticed
  const build = t.buildWeeks * t.weekCost * (change.build ?? 1), training = t.training * (s.audience === 'staff' ? a.work.users : 0)
  const flows = [-build]
  for (let m = 1; m <= t.months; m++) {
    const ramp = Math.min(1, m / Math.max(1, t.ramp)), before = Math.min(1, (m - 1) / Math.max(1, t.ramp))
    const share = t.adoption * ramp * (1 + t.growth) ** (m / 12)
    flows.push((value - people - errors) * share - tech(share) * (1 - t.priceDrop) ** (m / 12) - support - training * t.adoption * (ramp - before))
  }
  const running: number[] = []
  flows.reduce((sum, f) => { running.push(sum + f); return sum + f }, 0)
  const back = running.findIndex((x, i) => i > 0 && x >= 0)
  return {
    terms: t, build, training: training * t.adoption, monthlyValue: value * t.adoption, monthlyCost: monthlyTech + (people + errors) * t.adoption + support, flows, running, npv: npv(t.discount, flows), irr: irr(flows), payback: back < 0 ? null : back,
    total: running[running.length - 1]!, yearOne: running[Math.min(12, t.months)]!,
    parts: { value: value * t.adoption, tech: monthlyTech, people: people * t.adoption, support, errors: errors * t.adoption },
  }
}

export interface Range { p10: number; p50: number; p90: number; loss: number; bins: { from: number; to: number; n: number }[]; payback50: number | null }
/** Runs the case thousands of times with every guess allowed to be wrong, low or high, and shows the spread. */
export function spread(a: Assessment, t: Terms, { runs = 2000, seed = 5 } = {}): Range {
  const r = new Random(seed)
  const out: number[] = [], back: number[] = []
  // Only the Monte Carlo range uses interpolation. Price the deployment at
  // 101 points, including zero adoption, instead of re-sizing it 72,000 times.
  const stepSize = Math.max(1, (1 + t.growth) ** (t.months / 12)) / 100
  const prices = Array.from({ length: 101 }, (_, i) => technologyAt(a, stepSize * i))
  const estimate = (share: number) => {
    const at = Math.max(0, Math.min(100, share / stepSize))
    const lo = Math.min(99, Math.floor(at))
    return prices[lo]! + (at - lo) * (prices[lo + 1]! - prices[lo]!)
  }
  for (let i = 0; i < runs; i++) {
    const c = cashFlows(a, { ...t, adoption: Math.min(1, r.triangular(t.adoption * 0.35, t.adoption, t.adoption * 1.25)), ramp: r.triangular(t.ramp * 0.7, t.ramp, t.ramp * 2.2), supportPeople: t.supportPeople * r.triangular(0.8, 1, 1.8), realised: t.realised * r.triangular(0.3, 1, 1.3) }, { value: r.triangular(0.5, 1, 1.2), tech: r.triangular(0.7, 1, 2.2), build: r.triangular(0.85, 1, 2) }, estimate)
    out.push(c.npv); back.push(c.payback ?? 999)
  }
  const v = sorted(out), lo = rank(v, 0.01), hi = rank(v, 0.99), N = 28, step = (hi - lo) / N || 1
  const bins = Array.from({ length: N }, (_, i) => ({ from: lo + i * step, to: lo + (i + 1) * step, n: 0 }))
  for (const x of v) { const b = bins[Math.min(N - 1, Math.max(0, Math.floor((x - lo) / step)))]!; b.n++ }
  const mid = rank(sorted(back), 0.5)
  return { p10: rank(v, 0.1), p50: rank(v, 0.5), p90: rank(v, 0.9), loss: v.filter((x) => x < 0).length / v.length, bins, payback50: mid > 900 ? null : mid }
}
export interface Swing { what: string; low: number; high: number; from: string; to: string }
/** Which guess matters most. Each one moves alone, by the same kind of step, and the rest stay put. */
export function swings(a: Assessment, t: Terms): Swing[] {
  const n = (x: Partial<Terms>, c: Parameters<typeof businessCase>[2] = {}) => businessCase(a, { ...t, ...x }, c).npv
  const p = (x: number) => `${Math.round(x * 100)}%`
  return [
    { what: 'How many people use it', low: n({ adoption: t.adoption * 0.5 }), high: n({ adoption: Math.min(1, t.adoption * 1.3) }), from: p(t.adoption * 0.5), to: p(Math.min(1, t.adoption * 1.3)) },
    { what: 'How much saved time becomes money', low: n({ realised: t.realised * 0.5 }), high: n({ realised: Math.min(1, t.realised * 1.5) }), from: p(t.realised * 0.5), to: p(Math.min(1, t.realised * 1.5)) },
    { what: 'Value of each result', low: n({}, { value: 0.6 }), high: n({}, { value: 1.25 }), from: '−40%', to: '+25%' },
    { what: 'Running cost', low: n({}, { tech: 2 }), high: n({}, { tech: 0.6 }), from: 'double', to: '−40%' },
    { what: 'Time to build', low: n({}, { build: 1.8 }), high: n({}, { build: 0.8 }), from: '+80%', to: '−20%' },
    { what: 'Months until people use it', low: n({ ramp: t.ramp * 2 }), high: n({ ramp: Math.max(1, t.ramp * 0.5) }), from: `${Math.round(t.ramp * 2)}`, to: `${Math.max(1, Math.round(t.ramp * 0.5))}` },
    { what: 'People to support it', low: n({ supportPeople: t.supportPeople * 2 }), high: n({ supportPeople: t.supportPeople * 0.5 }), from: `${t.supportPeople * 2}`, to: `${t.supportPeople * 0.5}` },
  ].sort((x, y) => Math.abs(y.high - y.low) - Math.abs(x.high - x.low))
}

/* --------------------------------- FinOps --------------------------------- */
export interface Forecast { month: number; tech: number; people: number; load: number; over: boolean }
/** The bill over the next months, as the load grows and prices fall. It re-runs the whole model each month, so steps and limits show up. */
export function forecast(s: Scenario, p: Pattern, d: Design, { months = 18, growth = 0.05, priceDrop = 0.02 } = {}): Forecast[] {
  return Array.from({ length: months }, (_, i) => {
    const load = d.load * (1 + growth) ** i
    const a = assess(s, p, { ...d, load })
    return { month: i + 1, tech: a.tech * (1 - priceDrop) ** i, people: a.people, load, over: a.over.length > 0 }
  })
}
/** How full something must be before a yearly commitment is cheaper than paying as you go. */
export const breakEven = (discount: number) => 1 - discount
export interface RentOrOwn { perMillion: number; rent: number; own: number; servers: number; tokens: number; cross: number }
/** Paying per token, or paying for GPUs. Own servers cost the same busy or idle, so volume decides. */
export function rentOrOwn({ tokensPerDay, price, serverHour, serverTokensPerSecond, peak = 2.5, spare = 1, target = 0.6 }: { tokensPerDay: number; price: number; serverHour: number; serverTokensPerSecond: number; peak?: number; spare?: number; target?: number }): RentOrOwn {
  const need = (t: number) => Math.max(1, Math.ceil(((t / 86400) * peak) / (serverTokensPerSecond * target))) + spare
  const servers = need(tokensPerDay), own = servers * serverHour * 730, rent = (tokensPerDay * 30 * price) / 1e6
  let cross = Infinity
  for (let t = 1e6; t < 1e12; t *= 1.03) if ((t * 30 * price) / 1e6 >= need(t) * serverHour * 730) { cross = t; break }
  return { perMillion: own / ((tokensPerDay * 30) / 1e6), rent, own, servers, tokens: tokensPerDay * 30, cross }
}
export interface Day { day: number; usd: number; expected: number; odd: boolean; why?: string }
/** A month of daily spend with weekly rhythm, and the days that do not belong. Uses the median, so one bad day cannot hide another. */
export function daily(a: Assessment, { seed = 3, shock }: { seed?: number; shock?: { day: number; times: number; why: string } } = {}): Day[] {
  const r = new Random(seed * 101 + 7), base = a.tech / 30
  const week = a.scenario.audience === 'staff' ? [1.25, 1.3, 1.28, 1.2, 1.1, 0.4, 0.35] : [1, 1, 1, 1, 1.05, 1.02, 0.93]
  const days = Array.from({ length: 30 }, (_, i) => ({ day: i + 1, usd: base * week[i % 7]! * r.gamma(1, 0.05) * (shock && i + 1 >= shock.day && i + 1 < shock.day + 2 ? shock.times : 1), expected: base * week[i % 7]! }))
  const ratio = days.map((d) => d.usd / d.expected), mid = rank(sorted(ratio), 0.5), dev = rank(sorted(ratio.map((x) => Math.abs(x - mid))), 0.5) * 1.4826 || 0.01
  return days.map((d, i) => ({ ...d, odd: Math.abs(ratio[i]! - mid) / dev > 4.5, ...(shock && d.day === shock.day ? { why: shock.why } : {}) }))
}
/** Splits a shared bill. Direct use is charged where it happened. What is shared follows use, unless you choose otherwise. */
export function chargeback(units: { name: string; direct: number; people: number }[], shared: number, by: 'use' | 'people' | 'equal' = 'use'): { name: string; direct: number; shared: number; total: number; share: number }[] {
  const key = (u: { direct: number; people: number }) => (by === 'use' ? u.direct : by === 'people' ? u.people : 1)
  const sum = units.reduce((n, u) => n + key(u), 0), all = units.reduce((n, u) => n + u.direct, 0) + shared
  return units.map((u) => { const part = sum > 0 ? shared * (key(u) / sum) : shared / units.length; return { name: u.name, direct: u.direct, shared: part, total: u.direct + part, share: all > 0 ? (u.direct + part) / all : 0 } })
}

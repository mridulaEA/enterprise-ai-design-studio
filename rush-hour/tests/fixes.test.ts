import { describe, expect, it } from 'vitest'
import { runEvals } from '../src/engine/evals.ts'
import { candidates, findLimit, findPlan, findSavings, finish, judge, qualityPlan, weakPoints } from '../src/engine/fixes.ts'
import { assess, newDesign } from '../src/engine/model.ts'
import { challengesFor, type State } from '../src/engine/challenges.ts'
import { meets } from '../src/engine/simulate.ts'
import { broken, outcome } from '../src/engine/oncall.ts'
import { drills } from '../src/library/drills.ts'
import { scenarios } from '../src/library/scenarios.ts'
import { evidence, of, plain, run } from './helpers.ts'

describe('finding a way back', () => {
  it('repairs launch day, and the repaired design really holds', () => {
    const { s, p } = of('rel-launch'), d = newDesign(s, p), plan = finish(findPlan(s, p, d, { shape: s.opening!.shape ?? 'steady', requests: 900 }))
    expect(plan.ok).toBe(true); expect(plan.steps.length).toBeGreaterThan(0)
    expect(meets(run('rel-launch', plan.design, { shape: s.opening!.shape ?? 'steady' }), s)).toBe(true)
  })
  it('never drops a safeguard to get there', () => {
    for (const id of ['rel-launch', 'bank-dispute']) { const { s, p } = of(id), d = newDesign(s, p), plan = finish(findPlan(s, p, d, { requests: 500 })), before = judge(s, p, d, { requests: 300 }).safeguards, after = judge(s, p, plan.design, { requests: 300 }).safeguards; for (const g of before) expect(after.has(g), `${id}: ${g}`).toBe(true) }
  })
  it('says what each change costs as well as what it gives', () => { const { s, p } = of('corp-assistant'), d = plain('corp-assistant'); for (const f of candidates(s, p, d, assess(s, p, d))) { expect(f.does.length, f.id).toBeGreaterThan(5); expect(f.price.length, f.id).toBeGreaterThan(5) } })
  it('only keeps savings that hurt nothing', () => {
    const { s, p } = of('fin-halve'), d = plain('fin-halve'), r = finish(findSavings(s, p, d, { requests: 500 }))
    expect(r.taken.length).toBeGreaterThan(0); expect(r.after.cost).toBeLessThan(r.before.cost); expect(r.after.ok).toBe(true)
    for (const x of r.left) expect(x.reason.length).toBeGreaterThan(5)
  })
  it('finds the load where the service stops holding', () => { const { s, p } = of('soft-support'), l = finish(findLimit(s, p, plain('soft-support'), { requests: 400 })); expect(l.load).toBeGreaterThan(1); expect(l.tried.some((t) => t.ok)).toBe(true); expect(l.tried.some((t) => !t.ok)).toBe(true) })
  it('finds the parts that can stop everything', () => { const { s, p } = of('soft-support'), w = finish(weakPoints(s, p, plain('soft-support'), { requests: 250 })); expect(w.length).toBeGreaterThan(8); expect(w[0]!.lost).toBeGreaterThanOrEqual(w.at(-1)!.lost); expect(w.some((x) => x.matters === 'stops')).toBe(true) })
  it('works out the least work that opens the release gate', () => { for (const id of ['bank-dispute', 'corp-hr', 'ins-claims']) { if (!scenarios.some((s) => s.id === id)) continue; const { s, p } = of(id), q = qualityPlan(s, p, plain(id)); expect(q.ok, id).toBe(true); expect(runEvals(s, p, assess(s, p, q.design), { seed: 3, scale: 4 }).failing, id).toBeLessThanOrEqual(1) } })
})
describe('challenges', () => {
  const sample = scenarios.filter((_, i) => i % 9 === 4)
  it.each(sample.map((s) => [s.id] as const))('%s: every one starts unsolved, and the busy ones can be solved', (id) => {
    const { s, p } = of(id), list = challengesFor(s, p, plain(id)); expect(list.length).toBeGreaterThanOrEqual(3); expect(new Set(list.map((c) => c.id)).size).toBe(list.length)
    const state = (d: State['design'], shape: State['run'] extends infer R ? R extends { shape: infer S } ? S : never : never): State => ({ design: d, ...evidence(id, d, new Set(), { shape }) })
    for (const c of list) expect(c.check(state(c.opens?.design ?? plain(id), c.opens?.shape ?? 'steady')).done, c.id).toBe(false)
    const keep = Object.keys(p.parts).filter((k) => ['vector', 'external', 'db', 'stream'].includes(p.parts[k]!.kind)), ways = [{ quotaStep: 2, serverStep: 1, capStep: 2, spare: true, breaker: true, idempotent: true }, { quotaStep: 3, serverStep: 2, capStep: 3, spare: true, idempotent: true, cacheHit: 0.3, trim: 0.25, routes: 2, warm: 1.5, retries: 3 }, { quotaStep: 3, serverStep: 2, capStep: 3, spare: true, breaker: true, idempotent: true, cacheHit: 0.3, trim: 0.25, routes: 2, warm: 1.5, outputCap: 250, standby: keep }]
    // A limit that cannot be raised is left by choosing another product, as the Fix page offers.
    const roomy = (d: State['design']) => candidates(s, p, d, assess(s, p, d)).filter((f) => f.id.startsWith('room-')).reduce((x, f) => f.apply(x), d)
    for (const c of list.filter((x) => x.id === 'rush' || x.id === 'brief')) expect(ways.some((w) => { const d = { ...c.opens!.design, removed: [], knobs: { ...c.opens!.design.knobs, ...w } }; return c.check(state(d, 'steady')).done || c.check(state(roomy(d), 'steady')).done }), c.id).toBe(true)
  })
})
describe('on call', () => {
  it.each(drills.map((d) => [d.id, d] as const))('%s is broken when the phone rings, and only some changes help', (_, d) => {
    const { s, p } = of(d.scenario), set = broken(d), before = run(s.id, set, { shape: d.set.shape ?? 'steady', requests: 1500 }), list = candidates(s, p, set, assess(s, p, set), before), fixes = d.fixes.map((id) => { const f = list.find((x) => x.id === id); expect(f, id).toBeDefined(); return f! })
    expect(outcome(d, set, before.duplicates).fixed, 'nothing done').toBe(false)
    expect(outcome(d, fixes[0]!.apply(set), before.duplicates).fixed, fixes[0]!.title).toBe(true)
    const others = fixes.slice(1).map((f) => outcome(d, f.apply(set), before.duplicates).fixed); expect(others.filter((x) => !x).length, others.join()).toBeGreaterThanOrEqual(2)
    expect(d.causes.filter((c) => c.right)).toHaveLength(1)
  })
})

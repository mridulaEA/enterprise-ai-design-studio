import { describe, expect, it } from 'vitest'
import { concepts, tradeOffs } from '../src/library/cards.ts'
import { drills } from '../src/library/drills.ts'
import { KNOWS, plan, WANTS, WHO } from '../src/library/paths.ts'
import { patternById } from '../src/library/patterns.ts'
import { scenarioById, scenarios } from '../src/library/scenarios.ts'
import { storyFor } from '../src/library/story.ts'
import { chain, consent, fairShare, handover, hops, jobs, kept, PROMISES, share, STEPS, allowance, alarms } from '../src/engine/ideas.ts'
import { TARGETS } from './helpers.ts'

const story = (id: string, t: (typeof TARGETS)[number] = 'aws') => { const s = scenarioById.get(id)!; return storyFor(s, patternById.get(s.pattern)!, t, 'us', 'aws').steps }
describe('a walkthrough for every system', () => {
  it('has enough steps, all in words, and only shows parts that exist', () => {
    for (const s of scenarios) { const p = patternById.get(s.pattern)!, steps = story(s.id); expect(steps.length, s.id).toBeGreaterThanOrEqual(12); for (const x of steps) { const where = `${s.id}: ${x.title}`; expect(x.title.length, where).toBeGreaterThan(3); expect(x.body.length, where).toBeGreaterThanOrEqual(25); expect(x.title + x.body, where).not.toMatch(/[{}]|undefined|NaN|Infinity|\bnull\b/); for (const id of [...(x.show ?? []), ...(x.focus ?? []), ...(x.hurt ?? [])]) expect(id in p.parts, `${where} ${id}`).toBe(true) } }
  })
  it('works on every platform', () => { for (const t of TARGETS) for (const s of scenarios.filter((_, i) => i % 11 === 3)) expect(story(s.id, t).length, `${s.id} on ${t}`).toBeGreaterThanOrEqual(12) })
  it('is never the same for two systems', () => {
    const seen = new Map<string, string>()
    for (const s of scenarios) { const text = story(s.id).map((x) => x.body).join('\n'); expect(seen.get(text), s.id).toBeUndefined(); seen.set(text, s.id) }
    // Two systems of the same kind share the order of events. Much of what they say has to be their own.
    for (const pattern of new Set(scenarios.map((s) => s.pattern))) { const [a, b] = scenarios.filter((s) => s.pattern === pattern); if (!a || !b) continue; const one = new Set(story(a.id).map((x) => x.body)), same = story(b.id).filter((x) => one.has(x.body)).length; expect(same / story(b.id).length, `${a.id} and ${b.id}`).toBeLessThan(0.5) }
  })
  it('names its own worst case', () => { for (const s of scenarios) expect(story(s.id).some((x) => x.body.includes(s.worst.slice(0, 30)) || x.body.includes(s.worst.slice(1, 30))), s.id).toBe(true) })
})
describe('paths and cards lead somewhere', () => {
  it('sends nobody to a page that is not there', () => {
    for (const w of WHO) for (const k of KNOWS) for (const t of WANTS) for (const x of plan(w.id, k.id, t.id)) { const at = `${w.id} ${k.id} ${t.id}: ${x.kind} ${x.id}`; if (['story', 'lab', 'scenario'].includes(x.kind)) expect(scenarioById.has(x.id), at).toBe(true); if (x.kind === 'drill') expect(drills.some((d) => d.id === x.id), at).toBe(true); if (x.kind === 'studio') expect(['describe', 'code', 'draw', 'estimate'], at).toContain(x.id) }
    for (const c of concepts) if (c.scenario) expect(scenarioById.has(c.scenario), c.id).toBe(true); for (const t of tradeOffs) expect(scenarioById.has(t.scenario), t.id).toBe(true)
    expect(new Set(concepts.map((c) => c.id)).size).toBe(concepts.length)
  })
})
describe('the sums behind the ideas', () => {
  it('a chain passes what its narrowest place passes', () => { expect(chain([900, 420, 300, 120, 260], 500)).toEqual({ passes: 120, narrow: 3, next: 260 }); expect(chain([900, 420], 100)).toEqual({ passes: 100, narrow: -1, next: 100 }) })
  it('whole stories grow with every hand-over, and tickets do not', () => { const a = handover({ hands: 5, adds: 1000, needs: 2 }), b = handover({ hands: 10, adds: 1000, needs: 2 }); expect(a.whole).toBe(15000); expect(b.whole / a.whole).toBeGreaterThan(3.5); expect(b.by / a.by).toBeLessThan(2.2) })
  it('fair shares use the whole limit, and nobody small goes without', () => {
    expect(fairShare([10, 20, 1000], 90)).toEqual([10, 20, 60]); expect(fairShare([5, 5], 90)).toEqual([5, 5])
    for (const how of ['first', 'equal', 'fair'] as const) { const asks = [40, 90, 30, 600], got = share(asks, 300, how); expect(got.reduce((n, x) => n + x, 0), how).toBeLessThanOrEqual(300.001); got.forEach((g, i) => expect(g, how).toBeLessThanOrEqual(asks[i]! + 1e-9)) }
  })
  it('rights can be dropped on the way, and never picked up again', () => { const h = hops(['a', 'b', 'c'], [{ needs: ['a', 'b'], cut: true }, { needs: ['a', 'c'], cut: true }, { needs: ['c'], cut: false }]); expect(h).toEqual([['a', 'b'], ['a'], ['a']]) })
  it('asking is best somewhere in the middle, and better when it is about what is new', () => { const c = (bundle: number, fresh = false) => consent({ actions: 120, wrong: 0.03, bundle, fresh }).caught; expect(c(8)).toBeGreaterThan(c(1)); expect(c(8)).toBeGreaterThan(c(120)); expect(c(20, true)).toBeGreaterThan(c(8)) })
  it('an allowance is the part of a month that may fail', () => { const a = (minutes: number, promise = 0.999) => allowance({ promise, perWeek: 5, bad: 0.08, minutes, hold: false }); expect(a(45).all).toBeCloseTo(43.2, 5); expect(a(5).broke).toBeLessThan(a(45).broke); expect(a(45, 0.99).broke).toBeLessThan(a(45).broke) })
  it('stopping when it is used up keeps a bad month from getting worse', () => { const o = { promise: 0.999, perWeek: 12, bad: 0.15, minutes: 45 }; expect(allowance({ ...o, hold: true }).over).toBeLessThan(allowance({ ...o, hold: false }).over) })
  it('fewer alarms are read more closely', () => { const a = { parts: 40, signals: 12, odd: 0.01 }; expect(alarms({ ...a, when: 'felt' }).read).toBeGreaterThan(alarms({ ...a, when: 'odd' }).read) })
  it('no single number of days keeps every promise, and two numbers do', () => { for (let d = 1; d < 4000; d++) expect(PROMISES.every((p) => p.holds({ words: d, facts: d, aside: false }))).toBe(false); const k = { words: 30, facts: 1095, aside: true }; expect(PROMISES.every((p) => p.holds(k))).toBe(true); expect(kept(k, 18000).facts).toBeLessThan(kept({ words: 1095, facts: 1095, aside: false }, 18000).words) })
  it('the right worker for each step beats one kind for all', () => { const all = (d: 'model' | 'person') => jobs(Object.fromEntries(STEPS.map((s) => [s.id, d]))), best = jobs({}); expect(best.right).toBeGreaterThan(all('model').right); expect(best.cost).toBeLessThan(all('person').cost); expect(new Set(STEPS.map((s) => s.best)).size).toBe(3) })
})

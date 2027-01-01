import { describe, expect, it } from 'vitest'
import { casesToCompare, casesWithNoFailures, trueRate, wilson } from '../src/engine/evals.ts'
import { breakEven, chargeback, irr, npv, rentOrOwn } from '../src/engine/finance.ts'
import { evaluate, explain } from '../src/engine/formula.ts'
import { chanceOfWaiting, waiting } from '../src/engine/queueing.ts'
import { Clock, Station } from '../src/engine/simulate.ts'
import { mean, Random, rank, sorted } from '../src/engine/stats.ts'

describe('waiting in line', () => {
  it.each([[1, 0.5, 0.5], [2, 1, 1 / 3], [5, 4, 0.5541], [10, 8, 0.4092], [100, 90, 0.2169]])('matches the published Erlang C value for %i servers and a load of %d', (slots, load, chance) => {
    expect(chanceOfWaiting(slots, load)).toBeCloseTo(chance, 3)
  })
  it('never settles when there is more work than room', () => { expect(waiting(4, 4, 1).mean).toBe(Infinity); expect(chanceOfWaiting(4, 9)).toBe(1) })
  it.each([[4, 0.7], [10, 0.85], [2, 0.5]])('the queue inside the simulator agrees with the formula: %i slots, %d busy', (slots, busy) => {
    // Random arrivals and random service times, through the same clock and the same queue the simulator uses.
    const clock = new Clock(), rand = new Random(3), station = new Station(clock, 1, slots, 1e9), waits: number[] = [], service = 1000, n = 60_000, gap = service / (slots * busy)
    let t = 0
    for (let i = 0; i < n; i++) { t += rand.exponential(gap); clock.at(t, () => station.enter((wait) => { waits.push(wait); clock.in(rand.exponential(service), () => station.leave()) })) }
    while (clock.step());
    const expected = waiting(slots, slots * busy, service).mean
    expect(waits).toHaveLength(n)
    expect(Math.abs(mean(waits) - expected) / expected).toBeLessThan(0.12)
  })
})
describe('statistics for tests', () => {
  it('gives the textbook Wilson interval', () => { const w = wilson(8, 10); expect(w.low).toBeCloseTo(0.4902, 3); expect(w.high).toBeCloseTo(0.9433, 3) })
  it('knows that ten out of ten is not proof', () => expect(wilson(10, 10).low).toBeCloseTo(0.7225, 3))
  it('asks for enough cases to tell two versions apart', () => { expect(casesToCompare(0.9, 0.95)).toBe(435); expect(casesToCompare(0.9, 0.9)).toBe(Infinity) })
  it('follows the rule of three when nothing fails', () => expect(casesWithNoFailures(0.01)).toBe(299))
  it('corrects a score for a judge that makes mistakes', () => { expect(trueRate(0.83, 0.95, 0.85)).toBeCloseTo(0.85, 6); expect(trueRate(0.5, 0.5, 0.5)).toBeNaN() })
  it('repeats itself for the same seed, and only then', () => { const a = new Random(5), b = new Random(5), c = new Random(6), draw = (r: Random) => Array.from({ length: 5 }, () => r.next()); const first = draw(a); expect(draw(b)).toEqual(first); expect(draw(c)).not.toEqual(first) })
  it('draws service times with the mean and spread it was asked for', () => { const r = new Random(9), x = Array.from({ length: 40_000 }, () => r.gamma(200, 0.5)), m = mean(x), sd = Math.sqrt(mean(x.map((v) => (v - m) ** 2))); expect(m).toBeCloseTo(200, -1); expect(sd / m).toBeCloseTo(0.5, 1); expect(Math.min(...x)).toBeGreaterThan(0) })
  it('takes the nearest rank', () => { expect(rank(sorted([5, 1, 3, 2, 4]), 0.95)).toBe(5); expect(rank([], 0.5)).toBe(0) })
})
describe('money', () => {
  it('discounts by the month', () => expect(npv(0.1, [-1000, ...Array(11).fill(0), 1100])).toBeCloseTo(0, 6))
  it('finds the return that brings the value to nothing', () => { expect(irr([-1000, ...Array(11).fill(0), 1210])).toBeCloseTo(0.21, 6); expect(irr([100, 100])).toBeNull() })
  it('says how busy something must be before a promise pays', () => expect(breakEven(0.28)).toBeCloseTo(0.72, 10))
  it('shares a bill out to the last cent, whichever way it is split', () => { for (const by of ['use', 'people', 'equal'] as const) { const rows = chargeback([{ name: 'a', direct: 700, people: 10 }, { name: 'b', direct: 300, people: 30 }], 200, by); expect(rows.reduce((n, r) => n + r.total, 0)).toBeCloseTo(1200, 9) } })
  it('finds where owning becomes cheaper than renting', () => { const at = (tokensPerDay: number) => rentOrOwn({ tokensPerDay, price: 1, serverHour: 10, serverTokensPerSecond: 20_000 }); const x = at(1e6); expect(x.rent).toBeLessThan(x.own); const y = at(5e9); expect(y.own).toBeLessThan(y.rent) })
})
describe('formulas', () => {
  it('works out prices the way they are written', () => { expect(evaluate('calls*kb/1000', { calls: 2000, kb: 3 })).toBe(6); expect(evaluate('2+3*(4-1)', {})).toBe(11) })
  it('refuses a word it does not know', () => expect(() => evaluate('calls*surprise', { calls: 1 })).toThrow())
  it('can show its working', () => expect(explain('calls*out', { calls: 1000, out: 250 }, { calls: 'calls', out: 'output tokens' })).toMatch(/1,000 calls × 250 output tokens/))
})

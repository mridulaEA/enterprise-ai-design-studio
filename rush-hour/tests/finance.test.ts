import { describe, expect, it } from 'vitest'
import { businessCase, daily, forecast, spread, swings, terms, worth } from '../src/engine/finance.ts'
import { assess } from '../src/engine/model.ts'
import { scenarios } from '../src/library/scenarios.ts'
import { patternById } from '../src/library/patterns.ts'
import { of, plain } from './helpers.ts'

const setup = (id = 'bank-dispute') => { const { s, p } = of(id), d = plain(id), a = assess(s, p, d), t = terms(s, p, d); return { s, p, d, a, t, c: businessCase(a, t) } }
describe('the bill', () => {
  it('is the sum of its lines, and each line shows its working', () => { const { a } = setup(); expect(a.bill.reduce((n, b) => n + b.usd, 0)).toBeCloseTo(a.total, 6); for (const b of a.bill) expect(b.how.length).toBeGreaterThan(0) })
  it('grows with the load, and falls when less is sent to the model', () => { const { s, p, a } = setup(); expect(assess(s, p, plain('bank-dispute', 'aws', {}, { load: 3 })).tech).toBeGreaterThan(a.tech * 1.5); expect(assess(s, p, plain('bank-dispute', 'aws', { trim: 0.25, promptCache: 0.9 })).tech).toBeLessThan(a.tech) })
  it('does not charge for a sign-in the company already has', () => { const { s, p, a } = setup('shop-assistant'); expect(a.byPart.get('identity')).toBe(0); expect(assess(s, p, plain('shop-assistant', 'aws', {}, { products: { identity: 'id-cognito' } })).byPart.get('identity')).toBeCloseTo((1_400_000 - 10_000) * 0.015, 0) })
  it('costs more to use a stronger model', () => { const { s, p } = setup(), at = (tier: 'small' | 'medium' | 'large') => assess(s, p, plain('bank-dispute', 'aws', { tier })).tech; expect(at('medium')).toBeGreaterThan(at('small')); expect(at('large')).toBeGreaterThan(at('medium')) })
})
describe('the business case', () => {
  it('starts cautious', () => { const { t } = setup(); expect(t.realised).toBeLessThanOrEqual(0.4); expect(t.adoption).toBeLessThanOrEqual(0.5); expect(t.ramp).toBeGreaterThanOrEqual(12) })
  it('pays for building before it earns anything', () => { const { c } = setup(); expect(c.flows[0]).toBeLessThan(0); expect(c.running.at(-1)).toBeCloseTo(c.flows.reduce((a, b) => a + b, 0), 2) })
  it('is worth less when guesses go the wrong way', () => { const { a, t } = setup(), base = businessCase(a, t).npv; for (const s of swings(a, t)) { expect(Math.min(s.low, s.high), s.what).toBeLessThanOrEqual(base + 1); expect(Math.max(s.low, s.high), s.what).toBeGreaterThanOrEqual(base - 1) } })
  it('shows a range, not one number', () => { const { a, t } = setup(), r = spread(a, t, { runs: 800 }); expect(r.p10).toBeLessThan(r.p50); expect(r.p50).toBeLessThan(r.p90); expect(r.loss).toBeGreaterThanOrEqual(0); expect(r.loss).toBeLessThanOrEqual(1); expect(r.bins.reduce((n, b) => n + b.n, 0)).toBe(800) })
  it('says no to some ideas', () => { let no = 0; for (const s of scenarios) { const p = patternById.get(s.pattern)!, d = plain(s.id), c = businessCase(assess(s, p, d), terms(s, p, d)); if (c.payback === null) no++; expect(worth(s), s.id).toBeGreaterThan(0) } expect(no).toBeGreaterThan(5); expect(no).toBeLessThan(scenarios.length / 2) })
})
describe('watching spend', () => {
  it('warns in the month that a limit is reached', () => { const { s, p } = setup('ins-fnol'), f = forecast(s, p, plain('ins-fnol'), { growth: 0.2 }); const first = f.find((m) => m.over)!; expect(first).toBeDefined(); expect(f.filter((m) => m.month >= first.month).every((m) => m.over)).toBe(true) })
  it('spots a day that does not belong, and stays quiet on a normal month', () => { const { a } = setup(); expect(daily(a).filter((d) => d.odd)).toHaveLength(0); const odd = daily(a, { shock: { day: 19, times: 2.6, why: 'A loop' } }).filter((d) => d.odd).map((d) => d.day); expect(odd).toContain(19) })
})

import { describe, expect, it } from 'vitest'
import { assess, near, newDesign } from '../src/engine/model.ts'
import { meets, simulate } from '../src/engine/simulate.ts'
import { challengesFor } from '../src/engine/challenges.ts'
import { patternById } from '../src/library/patterns.ts'
import { scenarios } from '../src/library/scenarios.ts'
import { TARGETS } from './helpers.ts'

/** One share of the library, so that the work spreads over several test workers. */
export function goals(part: number, of: number) {
  const mine = scenarios.filter((_, i) => i % of === part - 1)
  describe(`every scenario on every platform, part ${part} of ${of}`, () => {
    it.each(mine.map((s) => [s.id, s] as const))('%s meets its goal on an ordinary day', (_, s) => {
      const p = patternById.get(s.pattern)!
      for (const t of TARGETS) { const r = simulate(s, p, newDesign(s, p, t, 'us', 'aws', true), { requests: 1000 }); expect(meets(r, s), `${t}: ${(r.okRate * 100).toFixed(2)}% of ${s.slo.ok}%, ${near(r.p95, s.slo.p95)} of ${s.slo.p95} s`).toBe(true) }
    })
    it('opens in trouble where it says it does', () => {
      for (const s of mine.filter((x) => x.opening)) {
        const p = patternById.get(s.pattern)!, d = newDesign(s, p), c = challengesFor(s, p, d).find((x) => x.id === 'opening')!
        expect(c, s.id).toBeDefined(); expect(assess(s, p, d).tech, s.id).toBeGreaterThan(0)
      }
    })
  })
}

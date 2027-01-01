import { runEvals } from '../src/engine/evals.ts'
import { businessCase, terms } from '../src/engine/finance.ts'
import { attack, controls, riskTier } from '../src/engine/governance.ts'
import { grades, review, type Evidence } from '../src/engine/board.ts'
import { assess, newDesign } from '../src/engine/model.ts'
import { simulate, type RunOptions } from '../src/engine/simulate.ts'
import type { Design, Target } from '../src/engine/types.ts'
import { patternById } from '../src/library/patterns.ts'
import { scenarioById } from '../src/library/scenarios.ts'

export const TARGETS: Target[] = ['aws', 'azure', 'gcp', 'hybrid', 'neutral']
export const of = (id: string) => { const s = scenarioById.get(id)!; return { s, p: patternById.get(s.pattern)! } }
/** The scenario as it runs on a good day, with any changes laid over it. */
export const plain = (id: string, target: Target = 'aws', knobs: Partial<Design['knobs']> = {}, rest: Partial<Design> = {}): Design => {
  const { s, p } = of(id), d = newDesign(s, p, target, 'us', 'aws', true)
  return { ...d, ...rest, knobs: { ...d.knobs, ...knobs } }
}
export const run = (id: string, d: Design, o: RunOptions = {}) => { const { s, p } = of(id); return simulate(s, p, d, { requests: 900, ...o }) }
/** Everything the review board reads about a design. */
export function evidence(id: string, d: Design, declared: ReadonlySet<string> = new Set(), o: RunOptions = {}) {
  const { s, p } = of(id), a = assess(s, p, d)
  const e: Evidence = { a, run: run(id, d, o), evals: runEvals(s, p, a), controls: controls(a, declared), attacks: attack(a, declared), tier: riskTier(s, p), case: businessCase(a, terms(s, p, d)) }
  return { ...e, board: review(e), grades: grades(e) }
}

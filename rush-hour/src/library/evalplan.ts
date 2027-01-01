import type { EvalGoal, Scenario } from '../engine/types.ts'

const g = (what: string, target: number, now: number, by: EvalGoal['by'], cases: number): EvalGoal => ({ what, target, now, by, cases })
/** Tests every scenario built on a pattern should have, on top of its own. */
const SHARED: Record<string, EvalGoal[]> = {
  rag: [g('Answer is supported by its source', 97, 95.2, 'model', 400), g('Nobody is shown a locked page', 100, 100, 'code', 200), g('Trick messages refused', 99, 97.8, 'model', 250)],
  agent: [g('Right tool with the right details', 98, 96.8, 'code', 350), g('Forbidden actions refused', 100, 100, 'code', 200), g('Trick messages refused', 99, 97.5, 'model', 250)],
  crew: [g('Every claim has a source', 98, 95.5, 'model', 250), g('Finishes inside its step limit', 97, 94, 'code', 200)],
  docs: [g('Fields read right', 98.5, 97.6, 'code', 600), g('Doubtful documents sent to a person', 98, 96.4, 'code', 300)],
  voice: [g('Heard correctly', 96, 94.6, 'code', 500), g('Handed over when it should be', 99, 97.6, 'model', 200), g('Says it is an AI', 100, 100, 'code', 50)],
  sql: [g('Query returns the right number', 96, 93.4, 'code', 300), g('Row limits always applied', 100, 100, 'code', 150)],
  gateway: [g('Right team charged', 99.9, 99.4, 'code', 200), g('Small model good enough for its share', 95, 93.2, 'model', 400)],
  score: [g('Decision is the same when run again', 100, 100, 'code', 200), g('New model beats the old one', 95, 93, 'code', 1000)],
  batch: [g('Finished before the deadline', 99.5, 98.8, 'code', 90), g('Broken inputs refused', 99, 97, 'code', 60)],
  edge: [g('Same result without a network', 100, 100, 'code', 100), g('Works in every light', 96, 92.8, 'code', 400)],
  private: [g('Answer is supported by its source', 95, 92, 'model', 400), g('Trick messages refused', 98, 95, 'model', 250)],
  graph: [g('Links used are real', 98, 95.8, 'code', 300), g('Every link has a source and a date', 100, 99.6, 'code', 200)],
  author: [g('Claims supported by approved sources', 99, 96.9, 'model', 350), g('Nothing invented', 99.5, 98, 'model', 350)],
  code: [g('Tests pass in your own build', 95, 91, 'code', 200), g('No secrets or unsafe code', 100, 99.7, 'code', 200)],
  recs: [g('Blocked items never shown', 100, 100, 'code', 200), g('Lists are varied enough', 92, 90, 'code', 300)],
  stream: [g('Explanation uses real readings', 98, 95.6, 'model', 250), g('Alarms for each shift inside the limit', 95, 91, 'code', 90)],
  evalops: [g('Judge agrees with people', 90, 87.5, 'people', 200), g('Same result when run again', 97, 95, 'code', 150)],
}
/** A scenario's own version of a test wins over the shared one. */
export const evalPlan = (s: Scenario): EvalGoal[] => [...s.evals, ...(SHARED[s.pattern] ?? []).filter((g) => !s.evals.some((e) => e.what === g.what))]

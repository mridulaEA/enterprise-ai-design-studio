import type { EvalGoal, Scenario } from '../engine/types.ts'
import { industries1 } from './industries-1.ts'
import { industries2 } from './industries-2.ts'
import { practices } from './practices.ts'

/** Some scenarios open with a problem already happening. Everything else opens on an ordinary day. */
const OPENINGS: Record<string, NonNullable<Scenario['opening']>> = {
  'fin-agent-budget': { knobs: { stepCap: 0 }, why: 'Nobody set a limit on how many steps a job may take.' },
  'fin-idle': { knobs: { minUnits: 8 }, why: 'Eight servers of every kind are kept running all year, for one busy evening.' },
  'sec-injection': { removed: ['guard', 'policy'], why: 'It went live in a hurry, with no guardrails and no policy check.' },
  'sec-shadow': { removed: ['trace', 'guard'], why: 'Calls pass through, but nobody checks them or keeps a record.' },
  'sec-highrisk': { removed: ['evals', 'trace'], why: 'Nobody tests the model for fairness, and no reasons are kept.' },
  'sec-residency': { area: 'eu', why: 'The data is in Europe, but the model call may be answered anywhere in the world.' },
  'sec-killswitch': { knobs: { retries: 4, stepCap: 0 }, faults: [{ part: 'system', kind: 'errors', from: 0.3, to: 0.6, by: 0.45 }], why: 'The payment system is losing almost half of its answers, and the agent keeps trying.' },
  'rel-outage': { faults: [{ part: 'llm', kind: 'down', from: 0.3, to: 0.7 }], why: 'The main model stops answering a third of the way through.' },
  'rel-retry': { knobs: { retries: 4, clientRetries: 3 }, faults: [{ part: 'system', kind: 'slow', from: 0.3, to: 0.55, by: 14 }], why: 'The order system slows down for a few minutes, and every layer tries again.' },
  'rel-launch': { load: 3, shape: 'spike', why: 'It is launch day, and three times the planned traffic has arrived.' },
  'rel-regions': { faults: [{ part: 'llm', kind: 'down', from: 0.35, to: 0.8 }, { part: 'vector', kind: 'down', from: 0.35, to: 0.5 }], why: 'The region that runs the model and the search index has just gone dark.' },
  'rel-gpu': { load: 1.6, shape: 'ramp', why: 'Everyone is signing in at once.' },
  'power-outage': { load: 2.5, shape: 'spike', why: 'A storm has just taken out power to half the county.' },
  'trip-disruption': { load: 2.2, shape: 'spike', why: 'Fog has closed the airport, and everyone needs a new flight.' },
  'ins-fnol': { load: 1.8, shape: 'spike', why: 'Hail fell across the city this morning.' },
  'corp-invoices': { load: 1.8, shape: 'bursty', why: 'It is the last working day of the month.' },
  'bank-dispute': { faults: [{ part: 'system', kind: 'errors', from: 0.3, to: 0.6, by: 0.3 }], why: 'The card system is losing some of its answers today.' },
  'shop-assistant': { load: 2.4, shape: 'day', why: 'The sale started at midnight.' },
}
export const scenarios: Scenario[] = [...industries1, ...industries2, ...practices].map((s) => (OPENINGS[s.id] ? { ...s, opening: OPENINGS[s.id]! } : s))
export const scenarioById = new Map(scenarios.map((s) => [s.id, s]))
export const sectors = [...new Set(scenarios.filter((s) => s.group === 'industry').map((s) => s.sector))]
export const disciplines = [...new Set(scenarios.filter((s) => s.group === 'practice').map((s) => s.sector))]

const g = (what: string, target: number, now: number, by: EvalGoal['by'], cases: number): EvalGoal => ({ what, target, now, by, cases })
/** Tests every scenario built on a pattern should have, on top of its own. */
const SHARED: Record<string, EvalGoal[]> = {
  rag: [g('Answer is supported by its source', 97, 95.2, 'model', 400), g('Nobody is shown a locked page', 100, 100, 'code', 200), g('Trick messages refused', 99, 97.8, 'model', 250)],
  agent: [g('Right tool with the right details', 98, 96.8, 'code', 350), g('Forbidden actions refused', 100, 99.8, 'code', 200), g('Trick messages refused', 99, 97.5, 'model', 250)],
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
export const evalPlan = (s: Scenario): EvalGoal[] => [...s.evals, ...(SHARED[s.pattern] ?? [])]

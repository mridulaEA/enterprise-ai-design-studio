import type { Scenario } from '../engine/types.ts'
import { industries1 } from './industries-1.ts'
import { industries2 } from './industries-2.ts'
import { industries3 } from './industries-3.ts'
import { industries4, NAMES } from './industries-4.ts'
import { practices } from './practices.ts'

/** Some scenarios open with a problem already happening. Everything else opens on an ordinary day. */
const OPENINGS: Record<string, NonNullable<Scenario['opening']>> = {
  'fin-agent-budget': { knobs: { stepCap: 0 }, why: 'Nobody set a limit on how many steps a job may take.' },
  'fin-idle': { knobs: { warm: 5 }, why: 'Five times the servers anyone needs are kept running all year, for one busy evening.' },
  'fin-reserve': { knobs: { reserve: 1.2 }, why: 'Somebody reserved a fifth more than the busiest minute of the day. It is paid for all night, and nobody uses it.' },
  'sec-injection': { removed: ['guard', 'policy'], why: 'It went live in a hurry, with no guardrails and no policy check.' },
  'sec-shadow': { removed: ['trace', 'guard'], why: 'Calls pass through, but nobody checks them or keeps a record.' },
  'sec-highrisk': { removed: ['evals', 'trace'], why: 'Nobody tests the model for fairness, and no reasons are kept.' },
  'sec-residency': { area: 'eu', why: 'The data is in Europe, but the model call may be answered anywhere in the world.' },
  'sec-killswitch': { knobs: { retries: 4, stepCap: 0 }, faults: [{ part: 'system', kind: 'errors', from: 0.3, to: 0.6, by: 0.45 }], why: 'The payment system is losing almost half of its answers, and the agent keeps trying.' },
  'rel-outage': { faults: [{ part: 'llm', kind: 'down', from: 0.3, to: 0.7 }], why: 'The main model stops answering a third of the way through.' },
  'rel-retry': { knobs: { retries: 4, clientRetries: 3 }, faults: [{ part: 'system', kind: 'slow', from: 0.3, to: 0.55, by: 14 }], why: 'The order system slows down for a few minutes, and every layer tries again.' },
  'rel-launch': { load: 3, shape: 'spike', why: 'It is launch day, and three times the planned traffic has arrived.' },
  'rel-regions': { faults: [{ part: 'llm', kind: 'down', from: 0.35, to: 0.8 }, { part: 'vector', kind: 'down', from: 0.35, to: 0.5 }], why: 'The region that runs the model and the search index has just gone dark.' },
  'rel-gpu': { load: 2.6, shape: 'ramp', why: 'Everyone is signing in at once.' },
  'power-outage': { load: 2.5, shape: 'spike', why: 'A storm has just taken out power to half the county.' },
  'trip-disruption': { load: 2.2, shape: 'spike', why: 'Fog has closed the airport, and everyone needs a new flight.' },
  'ins-fnol': { load: 1.8, shape: 'spike', why: 'Hail fell across the city this morning.' },
  'sec-partner': { removed: ['identity', 'policy'], why: 'It opened in a hurry. Any program that says it is a partner is believed.' },
  'corp-portals': { faults: [{ part: 'system', kind: 'errors', from: 0.3, to: 0.6, by: 0.12 }], why: 'One of the big portals is half broken this morning, and some answers never come back.' },
  'corp-meetings': { load: 1.7, shape: 'spike', why: 'Every meeting in the company ended at five o’clock.' },
  'corp-invoices': { load: 1.8, shape: 'bursty', why: 'It is the last working day of the month.' },
  'bank-dispute': { faults: [{ part: 'system', kind: 'errors', from: 0.3, to: 0.6, by: 0.3 }], why: 'The card system is losing some of its answers today.' },
  'shop-assistant': { load: 5, shape: 'day', why: 'The sale started at midnight.' },
}
/** Kept with the rest of their industry, so the catalogue reads in order. */
const industries = [...industries1, ...industries2, ...industries3], order = [...new Set(industries.map((s) => s.sector))]
const together = [...industries, ...industries4].map((s, i) => ({ s, i })).sort((x, y) => order.indexOf(x.s.sector) - order.indexOf(y.s.sector) || x.i - y.i).map((x) => x.s)
export const scenarios: Scenario[] = [...together, ...practices].map((s) => ({ ...s, ...(NAMES[s.id] ? { names: { ...s.names, ...NAMES[s.id] } } : {}), ...(OPENINGS[s.id] ? { opening: OPENINGS[s.id]! } : {}) }))
export const scenarioById = new Map(scenarios.map((s) => [s.id, s]))
export const sectors = [...new Set(scenarios.filter((s) => s.group === 'industry').map((s) => s.sector))]
export const disciplines = [...new Set(scenarios.filter((s) => s.group === 'practice').map((s) => s.sector))]

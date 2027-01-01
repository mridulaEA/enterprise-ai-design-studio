import type { Area3, DataClass, EvalGoal, Scenario, Tier, Workload } from '../engine/types.ts'

type Aud = Scenario['audience']
type E = [what: string, target: number, now: number, by?: EvalGoal['by']]
/** Value of one request that works: minutes of someone's time, or dollars. `share` is how many requests earn it. */
export const mins = (each: number, rate: number, share: number): Scenario['value'] => ({ kind: 'minutes', each, rate, share })
export const cash = (each: number, share: number): Scenario['value'] => ({ kind: 'dollars', each, share })

export const maker = (group: Scenario['group'], sector: string) => (
  id: string, pattern: string, title: string, line: string, who: string, audience: Aud, load: Partial<Workload>, systems: string[], data: DataClass[],
  [autonomy, rule3]: [Scenario['autonomy'], Area3], [p95, ok]: [number, number], value: Scenario['value'], first: string, worst: string, evals: E[], rules: string[], tags: string[] = [], tier?: Tier,
): Scenario => ({
  id, group, sector, pattern, title, line, who, audience, load, systems, data, autonomy, rule3, slo: { p95, ok }, value, first, worst,
  evals: evals.map(([what, target, now, by = 'model']) => ({ what, target, now, by, cases: 300 })), rules, tags, ...(tier ? { tier } : {}),
})

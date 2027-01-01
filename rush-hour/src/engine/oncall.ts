import type { Drill } from '../library/drills.ts'
import { patternById } from '../library/patterns.ts'
import { scenarioById } from '../library/scenarios.ts'
import { judge } from './fixes.ts'
import { attack } from './governance.ts'
import { assess, fmt, near, newDesign, pct } from './model.ts'
import { meets, simulate } from './simulate.ts'
import type { Design } from './types.ts'

/** The same system on an ordinary day, before anyone changed it. */
const usual = (d: Drill) => { const s = scenarioById.get(d.scenario)!, p = patternById.get(s.pattern)!; return { s, p, design: newDesign(s, p, d.target, 'us', 'aws', true) } }
/** The people who review were hired for the ordinary day. A new rule does not hire more. */
export const teamOf = (d: Drill) => { const u = usual(d); return assess(u.s, u.p, u.design).desk?.have ?? 0 }
/** Did the change really help? The run decides, except where the drill is about something a run cannot see. */
export function outcome(d: Drill, design: Design, before: number) {
  const s = scenarioById.get(d.scenario)!, p = patternById.get(s.pattern)!, run = simulate(s, p, design, { shape: d.set.shape ?? 'steady', requests: 1500 }), a = assess(s, p, design)
  if (d.also === 'duplicates') return { run, fixed: run.duplicates === 0, says: run.duplicates ? `${run.duplicates} actions still happened twice.` : `No action happened twice. Before, ${before} did.` }
  if (d.also === 'loops') return { run, fixed: design.knobs.stepCap > 0 && design.knobs.stepCap < 60, says: design.knobs.stepCap > 0 && design.knobs.stepCap < 60 ? `No job can take more than ${design.knobs.stepCap} steps now.` : 'Jobs can still go on for ever.' }
  if (d.also === 'safeguard') { const t = attack(a).find((x) => x.id === 'hidden'); return { run, fixed: t?.outcome === 'stopped', says: t?.outcome === 'stopped' ? `A hidden order now gets through ${pct(t.gets)} of the time, and cannot do much when it does.` : `The same email would work again tomorrow. A hidden order still gets through ${pct(t?.gets ?? 1)} of the time.` } }
  if (d.also === 'desk') { const need = a.desk?.need ?? 0, have = teamOf(d); return { run, fixed: need <= have, says: need <= have ? `${fmt(need)} hours of reading a day, for a team that has ${fmt(have)}. The pile is gone by tomorrow.` : `Still ${fmt(need)} hours of reading a day, for a team that has ${fmt(have)}.` } }
  if (d.also === 'tests') { const u = usual(d), now = judge(s, p, design, { requests: 200 }).miss, was = judge(u.s, u.p, u.design, { requests: 200 }).miss; return { run, fixed: now <= was * 1.02, says: now <= was * 1.02 ? `${now.toFixed(1)} answers in 100 are wrong again, as they were on Monday.` : `Still ${now.toFixed(1)} wrong answers in 100. On Monday it was ${was.toFixed(1)}.` } }
  return { run, fixed: meets(run, s), says: `${(run.okRate * 100).toFixed(1)}% worked, and 95 in 100 within ${near(run.p95, s.slo.p95)}.` }
}
/** The design as it is when the phone rings. */
export const broken = (d: Drill): Design => { const b = usual(d).design; return { ...b, load: d.set.load ?? 1, knobs: { ...b.knobs, ...d.set.knobs }, faults: d.set.faults ?? [], removed: d.set.removed ?? [] } }

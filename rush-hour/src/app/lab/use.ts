import { useEffect, useMemo, useRef, useState } from 'react'
import { assess, newDesign } from '../../engine/model.ts'
import { challengesFor, type Challenge } from '../../engine/challenges.ts'
import { simulate, type Run } from '../../engine/simulate.ts'
import { runEvals } from '../../engine/evals.ts'
import { attack, controls, riskTier } from '../../engine/governance.ts'
import { businessCase, terms } from '../../engine/finance.ts'
import { grades, review, type Evidence } from '../../engine/board.ts'
import type { Area, Cloud, Design, Pattern, Scenario, Shape, Target } from '../../engine/types.ts'
import { patternOf, scenarioOf, setDesign, slotOf, useStore, type Slot } from '../store.ts'

const runs = new Map<string, Run>()
const keyOf = (d: Design, shape: Shape, seed: number, n: number) => JSON.stringify([d, shape, seed, n])
/** The last few runs are kept, so switching tabs never waits. */
export function quickRun(s: Scenario, p: Pattern, d: Design, shape: Shape, seed: number, n = 900): Run {
  const key = keyOf(d, shape, seed, n)
  let r = runs.get(key)
  if (!r) { r = simulate(s, p, d, { shape, seed, requests: n }); runs.set(key, r); if (runs.size > 40) runs.delete(runs.keys().next().value!) }
  return r
}
export const known = (d: Design, shape: Shape, seed: number, n = 900) => runs.has(keyOf(d, shape, seed, n))

const sets = new Map<string, Challenge[]>()
/** The challenges need a few test runs of their own, so they are worked out just after the page is on screen. */
export function useChallenges(s: Scenario, p: Pattern, target: Target, area: Area, base: Cloud): Challenge[] | undefined {
  const key = [s.id, target, area, target === 'hybrid' ? base : ''].join('|'), [, tick] = useState(0)
  useEffect(() => {
    if (sets.has(key)) return
    const t = setTimeout(() => { sets.set(key, challengesFor(s, p, newDesign(s, p, target, area, base, true))); tick((n) => n + 1) }, 120)
    return () => clearTimeout(t)
  }, [key]) // eslint-disable-line
  return sets.get(key)
}

export interface Lab extends Evidence { id: string; s: Scenario; p: Pattern; slot: Slot; design: Design; declared: ReadonlySet<string>; board: ReturnType<typeof review>; grades: ReturnType<typeof grades>; stale: boolean; runKey: string; change: (f: (d: Design) => Design, key?: string) => void; knob: (k: Partial<Design['knobs']>, key?: string) => void }
/** Everything known about one design, worked out again whenever it changes. The run follows a moment later, because it is the slow part. */
export function useLab(id: string): Lab {
  const s = scenarioOf(id)!, p = patternOf(s)
  const slot = useStore(() => slotOf(id)), { design, shape, seed, requests } = slot
  const a = useMemo(() => assess(s, p, design), [s, p, design])
  const [run, setRun] = useState<Run>(() => quickRun(s, p, design, shape, seed, requests))
  const [at, setAt] = useState(() => keyOf(design, shape, seed, requests))
  const key = keyOf(design, shape, seed, requests), last = useRef(id)
  useEffect(() => {
    if (key === at) return
    const go = () => { setRun(quickRun(s, p, design, shape, seed, requests)); setAt(key) }
    if (known(design, shape, seed, requests) || last.current !== id) { last.current = id; go(); return }
    const t = setTimeout(go, 220)
    return () => clearTimeout(t)
  }, [key, at, s, p, design, shape, seed, requests, id])
  const declared = useMemo(() => new Set(slot.declared), [slot.declared])
  const evals = useMemo(() => runEvals(s, p, a, { seed: slot.evalSeed, scale: slot.evalScale }), [s, p, a, slot.evalSeed, slot.evalScale])
  const rest = useMemo(() => {
    const e: Evidence = { a, run, evals, controls: controls(a, declared, run), attacks: attack(a, declared), tier: riskTier(s, p), case: businessCase(a, { ...terms(s, p, design), ...slot.terms }) }
    return { ...e, board: review(e), grades: grades(e) }
  }, [a, run, evals, declared, s, p, design, slot.terms])
  const change: Lab['change'] = (f, k) => setDesign(id, f, k)
  return { ...rest, id, s, p, slot, design, declared, stale: key !== at, runKey:key, change, knob: (k, name) => change((d) => ({ ...d, knobs: { ...d.knobs, ...k } }), name) }
}

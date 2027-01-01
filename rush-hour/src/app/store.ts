import { useSyncExternalStore } from 'react'
import { defaultKnobs, newDesign } from '../engine/model.ts'
import type { Terms } from '../engine/finance.ts'
import type { Drawing } from '../engine/canvas.ts'
import type { Area, Cloud, Design, Pattern, Scenario, Shape, Target } from '../engine/types.ts'
import { patternById } from '../library/patterns.ts'
import { scenarioById } from '../library/scenarios.ts'

export interface Facts { okRate: number; p95: number; tech: number; score: number; breaksAt: number }
export interface Saved { id: string; name: string; design: Design; shape: Shape; declared: string[]; facts: Facts }
/** Everything a person has done with one scenario. */
export interface Slot {
  design: Design; shape: Shape; seed: number; declared: string[]; saved: Saved[]
  evalSeed: number; evalScale: number; evalRuns: number; terms: Partial<Terms>; done: string[]
}
export interface Mine { scenario: Scenario; pattern: Pattern; drawing?: Drawing }
export interface Unit { id: string; name: string; budget: number; people: number; scenarios: { id: string; load: number }[] }
export interface State {
  v: 1; target: Target; area: Area; base: Cloud
  slots: Record<string, Slot>; mine: Record<string, Mine>
  path: { who: string; knows: string; wants: string; done: string[] } | null
  drills: Record<string, number>; seen: string[]; units: Unit[]; list: boolean
}
const KEY = 'rush-hour:1'
const FIRST: State = {
  v: 1, target: 'aws', area: 'us', base: 'aws', slots: {}, mine: {}, path: null, drills: {}, seen: [], list: false,
  units: [
    { id: 'retail', name: 'Retail bank', budget: 90000, people: 9000, scenarios: [{ id: 'bank-dispute', load: 1 }, { id: 'bank-kyc', load: 1 }, { id: 'bank-collections', load: 1 }] },
    { id: 'markets', name: 'Corporate bank', budget: 40000, people: 2400, scenarios: [{ id: 'bank-credit-memo', load: 1 }, { id: 'bank-rm-copilot', load: 1 }] },
    { id: 'risk', name: 'Risk and compliance', budget: 20000, people: 900, scenarios: [{ id: 'bank-fraud', load: 1 }, { id: 'bank-aml', load: 1 }] },
    { id: 'group', name: 'Group functions', budget: 45000, people: 3100, scenarios: [{ id: 'corp-assistant', load: 1 }, { id: 'corp-hr', load: 0.6 }] },
  ],
}
function read(): State {
  try {
    const text = localStorage.getItem(KEY)
    if (text) { const s = JSON.parse(text) as Partial<State>; if (s.v === 1) return repair({ ...FIRST, ...s }) }
  } catch { /* private windows have no storage */ }
  return FIRST
}
/** Saved work from an older version may lack newer settings. Fill those in, and drop what no longer exists. */
function repair(s: State): State {
  const slots: State['slots'] = {}
  for (const [id, slot] of Object.entries(s.slots ?? {})) {
    const sc = scenarioById.get(id) ?? s.mine?.[id]?.scenario, p = sc && (s.mine?.[id]?.pattern ?? patternById.get(sc.pattern))
    if (!sc || !p || !slot?.design) continue
    const fix = (d: Design): Design => ({ ...d, scenario: id, knobs: { ...defaultKnobs(sc, p), ...d.knobs }, removed: (d.removed ?? []).filter((x) => x in p.parts), faults: (d.faults ?? []).filter((f) => f.part in p.parts), products: d.products ?? {} })
    slots[id] = { ...fresh(sc, p, s.target, s.area, s.base), ...slot, design: fix(slot.design), saved: (slot.saved ?? []).map((x) => ({ ...x, design: fix(x.design) })) }
  }
  return { ...s, slots }
}
const fresh = (s: Scenario, p: Pattern, target: Target, area: Area, base: Cloud): Slot =>
  ({ design: newDesign(s, p, target, area, base), shape: s.opening?.shape ?? 'steady', seed: 7, declared: [], saved: [], evalSeed: 1, evalScale: 1, evalRuns: 0, terms: {}, done: [] })

let state: State = read()
const listeners = new Set<() => void>()
let timer: ReturnType<typeof setTimeout> | undefined
function save() { try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* full or blocked: the page still works */ } }
export const store = {
  get: () => state,
  set(change: Partial<State> | ((s: State) => Partial<State>)) {
    state = { ...state, ...(typeof change === 'function' ? change(state) : change) }
    for (const l of listeners) l()
    clearTimeout(timer); timer = setTimeout(save, 250)
  },
  /** Puts back what someone was doing when the page was updated under them. */
  restore(s: unknown) { if (s && typeof s === 'object' && (s as State).v === 1) { state = repair({ ...FIRST, ...(s as State) }); for (const l of listeners) l() } },
  clear() { state = FIRST; past.clear(); try { localStorage.removeItem(KEY) } catch { /* nothing to clear */ } for (const l of listeners) l() },
}
addEventListener('pagehide', save)
export const useStore = <T,>(pick: (s: State) => T): T => useSyncExternalStore((l) => { listeners.add(l); return () => { listeners.delete(l) } }, () => pick(state))

export const scenarioOf = (id: string): Scenario | undefined => scenarioById.get(id) ?? state.mine[id]?.scenario
export const patternOf = (s: Scenario): Pattern => state.mine[s.id]?.pattern ?? patternById.get(s.pattern)!
export function slotOf(id: string): Slot {
  const s = scenarioOf(id)!
  return state.slots[id] ?? cached(id, s)
}
// A slot nobody has touched is not saved, but must keep the same identity between renders.
const untouched = new Map<string, Slot>()
function cached(id: string, s: Scenario): Slot {
  const key = `${id}|${state.target}|${state.area}|${state.base}`
  let slot = untouched.get(key)
  if (!slot) { slot = fresh(s, patternOf(s), state.target, state.area, state.base); untouched.set(key, slot) }
  return slot
}
const past = new Map<string, Design[]>()
export const canUndo = (id: string) => (past.get(id)?.length ?? 0) > 0
export function setSlot(id: string, change: Partial<Slot> | ((s: Slot) => Partial<Slot>)) {
  const now = slotOf(id), next = typeof change === 'function' ? change(now) : change
  store.set((s) => ({ slots: { ...s.slots, [id]: { ...now, ...next } } }))
}
let lastKey = '', lastAt = 0
/** Changes a design and remembers the one before. A drag on one slider counts as one change. */
export function setDesign(id: string, change: (d: Design) => Design, key = '') {
  const now = slotOf(id).design, t = Date.now()
  if (!key || key !== lastKey || t - lastAt > 900) { const list = past.get(id) ?? []; past.set(id, [...list, now].slice(-60)) }
  lastKey = key; lastAt = t
  setSlot(id, { design: change(now) })
}
export function undo(id: string) { const list = past.get(id); const d = list?.pop(); if (d) { lastKey = ''; setSlot(id, { design: d }) } }
export function startAgain(id: string, plain = false) {
  const s = scenarioOf(id)!, now = slotOf(id).design
  setDesign(id, () => newDesign(s, patternOf(s), now.target, now.area, now.base, plain))
  setSlot(id, { shape: plain ? 'steady' : s.opening?.shape ?? 'steady', seed: 7 })
}
export const choosePlatform = (target: Target, area: Area = state.area, base: Cloud = state.base) => store.set({ target, area, base })

/* ------------------------------- Sharing -------------------------------- */
const hex = (s: string) => Array.from(new TextEncoder().encode(s), (b) => b.toString(16).padStart(2, '0')).join('')
const unhex = (h: string) => new TextDecoder().decode(new Uint8Array(h.match(/../g)?.map((x) => parseInt(x, 16)) ?? []))
/** Only what differs from the starting design, so the code stays short. */
export function designCode(id: string): string {
  const s = scenarioOf(id)!, p = patternOf(s), { design: d, shape, declared } = slotOf(id), base = defaultKnobs(s, p)
  const k = Object.fromEntries(Object.entries(d.knobs).filter(([key, v]) => JSON.stringify(v) !== JSON.stringify(base[key as keyof typeof base])))
  return hex(JSON.stringify({ s: id, t: d.target, ...(d.target === 'hybrid' ? { b: d.base } : {}), ...(d.area === 'eu' ? { a: 'eu' } : {}), ...(d.load !== 1 ? { l: +d.load.toPrecision(4) } : {}), ...(Object.keys(k).length ? { k } : {}), ...(d.removed.length ? { r: d.removed } : {}), ...(Object.keys(d.products).length ? { p: d.products } : {}), ...(d.faults.length ? { f: d.faults } : {}), ...(shape !== 'steady' ? { h: shape } : {}), ...(declared.length ? { c: declared } : {}) }))
}
const TARGETS: Target[] = ['aws', 'azure', 'gcp', 'hybrid', 'neutral'], SHAPES: Shape[] = ['steady', 'spike', 'ramp', 'day', 'bursty']
/** Opens a shared design. Everything in it is checked, because it came from outside. */
export function openCode(code: string): string | null {
  try {
    const x = JSON.parse(unhex(code)) as Record<string, unknown>
    const id = String(x.s), s = scenarioById.get(id)
    if (!s) return null
    const p = patternById.get(s.pattern)!, target = TARGETS.find((t) => t === x.t) ?? 'aws', area: Area = x.a === 'eu' ? 'eu' : 'us', base = (['aws', 'azure', 'gcp'] as const).find((b) => b === x.b) ?? 'aws'
    const d = newDesign(s, p, target, area, base, true), limit = (v: unknown, lo: number, hi: number, other: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : other)
    const list = (v: unknown) => (Array.isArray(v) ? v.filter((i): i is string => typeof i === 'string') : [])
    const knobs = { ...d.knobs } as Record<string, unknown>
    for (const [key, v] of Object.entries((x.k ?? {}) as Record<string, unknown>)) {
      const was = (d.knobs as unknown as Record<string, unknown>)[key]
      if (was === undefined) continue
      if (typeof was === 'number') knobs[key] = limit(v, 0, 100000, was)
      else if (typeof was === 'boolean') knobs[key] = v === true
      else if (Array.isArray(was)) knobs[key] = list(v).filter((i) => i in p.parts)
      else if (v === 'small' || v === 'medium' || v === 'large') knobs[key] = v
    }
    const faults = (Array.isArray(x.f) ? x.f : []).filter((f: Design['faults'][number]) => f && f.part in p.parts && ['down', 'slow', 'errors', 'limit'].includes(f.kind)).slice(0, 6).map((f: Design['faults'][number]) => ({ part: f.part, kind: f.kind, from: limit(f.from, 0, 1, 0.3), to: limit(f.to, 0, 1, 0.5), ...(f.by !== undefined ? { by: limit(f.by, 0, 100, 3) } : {}) }))
    const products = Object.fromEntries(Object.entries((x.p ?? {}) as Record<string, unknown>).filter(([part, v]) => part in p.parts && typeof v === 'string')) as Record<string, string>
    setDesign(id, () => ({ ...d, load: limit(x.l, 0.1, 100, 1), knobs: knobs as unknown as Design['knobs'], removed: list(x.r).filter((i) => i in p.parts), products, faults }))
    setSlot(id, { shape: SHAPES.find((h) => h === x.h) ?? 'steady', declared: list(x.c) })
    store.set({ target, area, base })
    return id
  } catch { return null }
}

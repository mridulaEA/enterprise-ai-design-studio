import { useSyncExternalStore } from 'react'
import { newDesign } from '../engine/model.ts'
import {
  defaults,
  decodeCode,
  definition,
  encodeCode,
  parseDesign,
  readReplay,
  snapshot,
  type Definition,
  type Replay,
} from '../engine/replay.ts'
import type { Area, Cloud, Design, Pattern, Scenario, Target } from '../engine/types.ts'
import { patternById } from '../library/patterns.ts'
import { scenarioById } from '../library/scenarios.ts'

export interface Facts {
  okRate: number
  p95: number
  tech: number
  score: number
  breaksAt: number
}
export interface Saved extends Replay {
  id: string
  name: string
  facts: Facts
}
export interface Slot extends Replay {
  saved: Saved[]
  done: string[]
}
export type Mine = Definition
export interface Unit {
  id: string
  name: string
  budget: number
  people: number
  scenarios: { id: string; load: number }[]
}
export interface State {
  v: 1
  target: Target
  area: Area
  base: Cloud
  slots: Record<string, Slot>
  mine: Record<string, Mine>
  path: { who: string; knows: string; wants: string; done: string[] } | null
  drills: Record<string, number>
  seen: string[]
  units: Unit[]
  list: boolean
}
const KEY = 'rush-hour:1'
const FIRST: State = {
  v: 1,
  target: 'aws',
  area: 'us',
  base: 'aws',
  slots: {},
  mine: {},
  path: null,
  drills: {},
  seen: [],
  list: false,
  units: [
    {
      id: 'retail',
      name: 'Retail bank',
      budget: 90000,
      people: 9000,
      scenarios: [
        { id: 'bank-dispute', load: 1 },
        { id: 'bank-kyc', load: 1 },
        { id: 'bank-collections', load: 1 },
      ],
    },
    {
      id: 'markets',
      name: 'Corporate bank',
      budget: 40000,
      people: 2400,
      scenarios: [
        { id: 'bank-credit-memo', load: 1 },
        { id: 'bank-rm-copilot', load: 1 },
      ],
    },
    {
      id: 'risk',
      name: 'Risk and compliance',
      budget: 20000,
      people: 900,
      scenarios: [
        { id: 'bank-fraud', load: 1 },
        { id: 'bank-aml', load: 1 },
      ],
    },
    {
      id: 'group',
      name: 'Group functions',
      budget: 45000,
      people: 3100,
      scenarios: [
        { id: 'corp-assistant', load: 1 },
        { id: 'corp-hr', load: 0.6 },
      ],
    },
  ],
}
const fresh = (s: Scenario, p: Pattern, target: Target, area: Area, base: Cloud): Slot => ({
  design: newDesign(s, p, target, area, base),
  shape: s.opening?.shape ?? 'steady',
  ...defaults,
  declared: [],
  saved: [],
  terms: {},
  done: [],
})

/** Repair older records independently. One bad record must never erase the rest. */
function repair(value: unknown): State {
  const raw = value as Partial<State>
  if (raw?.v !== 1) throw Error('Unsupported saved workspace')
  const s = { ...FIRST, ...raw },
    slots: State['slots'] = {},
    mine: State['mine'] = {}
  if (
    !['aws', 'azure', 'gcp', 'hybrid', 'neutral'].includes(s.target) ||
    !['aws', 'azure', 'gcp'].includes(s.base) ||
    !['us', 'eu'].includes(s.area)
  )
    throw Error('Invalid platform')
  for (const [id, m] of Object.entries(s.mine ?? {})) {
    try {
      const clean = definition(m)
      if (clean.scenario.id !== id) throw Error()
      mine[id] = clean
    } catch {
      damaged = true
    }
  }
  for (const [id, slot] of Object.entries(s.slots ?? {})) {
    try {
      const sc = scenarioById.get(id) ?? mine[id]?.scenario
      const p = mine[id]?.pattern ?? (sc && patternById.get(sc.pattern))
      if (!sc || !p || !slot.design) throw Error()
      const def = { scenario: sc, pattern: p }
      const restore = (x: Partial<Replay>) =>
        readReplay({ ...defaults, terms: {}, declared: [], shape: 'steady', ...x }, def, true)
      const saved: Saved[] = []
      for (const v of slot.saved ?? []) {
        try {
          if (
            typeof v.name !== 'string' ||
            typeof v.id !== 'string' ||
            !v.facts ||
            ![v.facts.okRate, v.facts.p95, v.facts.tech, v.facts.score].every(Number.isFinite)
          )
            throw Error()
          saved.push({
            ...restore(v),
            name: v.name,
            id: v.id,
            facts: { ...v.facts, breaksAt: v.facts.breaksAt ?? Infinity },
          })
        } catch {
          damaged = true
        }
      }
      slots[id] = {
        ...restore(slot),
        saved,
        done: Array.isArray(slot.done) ? slot.done.filter((x) => typeof x === 'string') : [],
      }
    } catch {
      damaged = true
    }
  }
  return { ...s, mine, slots }
}

let damaged = false
let problem = '',
  notice = ''
function read(): State {
  try {
    const raw = localStorage.getItem(KEY)
    const result = raw ? repair(JSON.parse(raw)) : FIRST
    if (damaged)
      problem =
        'Some saved records could not be read. Export working designs before clearing saved work. Automatic saving is paused.'
    return result
  } catch {
    damaged = true
    problem =
      'Stored work is unavailable or unreadable. Automatic saving is paused. Export designs before leaving.'
    return FIRST
  }
}
let state = read(),
  baseState = state
const listeners = new Set<() => void>()
const notify = () => {
  for (const l of listeners) l()
}
function equal(a: unknown, b: unknown): boolean {
  if (a === b) return true
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b))
    return false
  const x = a as Record<string, unknown>,
    y = b as Record<string, unknown>
  return (
    Object.keys(x).length === Object.keys(y).length &&
    Object.keys(x).every((k) => Object.hasOwn(y, k) && equal(x[k], y[k]))
  )
}
const conflict =
  'This design changed in another tab. Your changes are only in this tab. Export your design before reloading.'
/** Three-way merge: write only records this tab has changed since its last save.
 * A concurrently edited record stays intact on disk until the user resolves it. */
export function mergeState(before: State, local: State, disk: State): State {
  const merged = { ...disk }
  for (const key of ['slots', 'mine', 'drills'] as const) {
    const next = { ...disk[key] } as Record<string, unknown>
    for (const id of new Set([...Object.keys(before[key]), ...Object.keys(local[key])])) {
      const old = before[key][id],
        current = local[key][id],
        other = disk[key][id]
      if (equal(old, current)) continue
      if (key === 'drills') next[id] = Math.max(Number(current ?? 0), Number(other ?? 0))
      else if (!equal(old, other) && !equal(current, other)) throw Error(conflict)
      else if (current === undefined) delete next[id]
      else next[id] = current
    }
    Object.assign(merged, { [key]: next })
  }
  for (const key of ['path', 'units', 'list', 'base', 'area', 'target'] as const) {
    if (equal(before[key], local[key])) continue
    if (
      (key === 'path' || key === 'units') &&
      !equal(before[key], disk[key]) &&
      !equal(disk[key], local[key])
    )
      throw Error(conflict)
    Object.assign(merged, { [key]: local[key] })
  }
  if (!equal(before.seen, local.seen)) merged.seen = [...new Set([...disk.seen, ...local.seen])]
  // Do not resurrect a deleted custom scenario by writing its slot alone.
  for (const id of Object.keys(merged.slots))
    if (id.startsWith('mine-') && !merged.mine[id]) throw Error(conflict)
  return merged
}
let timer: ReturnType<typeof setTimeout> | undefined
function save() {
  if (damaged || baseState === state) return
  const was = problem
  try {
    const text = localStorage.getItem(KEY)
    const disk: State = text ? repair(JSON.parse(text)) : FIRST
    if (damaged) throw Error('Unsupported workspace')
    const next = mergeState(baseState, state, disk)
    localStorage.setItem(KEY, JSON.stringify(next))
    baseState = state
    problem = ''
  } catch (error) {
    problem =
      error instanceof Error && error.message === conflict
        ? conflict
        : 'Could not save to browser storage. Export your design before leaving. Check available space and storage permissions.'
  }
  if (was !== problem) notify()
}
export const store = {
  get: () => state,
  set(change: Partial<State> | ((s: State) => Partial<State>)) {
    state = { ...state, ...(typeof change === 'function' ? change(state) : change) }
    notify()
    clearTimeout(timer)
    // Use a cross-tab lock where available for the read/merge/write sequence.
    timer = setTimeout(() => {
      if (typeof window !== 'undefined' && navigator.locks) {
        void navigator.locks.request(KEY, save).catch(save)
      } else save()
    }, 250)
  },
  restore(value: unknown) {
    try {
      state = repair(value)
      notify()
    } catch {
      problem = 'The previous session could not be restored.'
      notify()
    }
  },
  clear() {
    clearTimeout(timer)
    try {
      localStorage.removeItem(KEY)
      problem = ''
      damaged = false
    } catch {
      problem = 'Browser storage could not be cleared.'
    }
    notice = ''
    baseState = state = FIRST
    past.clear()
    untouched.clear()
    notify()
  },
  retry: save,
  dismiss() {
    notice = ''
    notify()
  },
}
if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', save)
}
export const useStore = <T>(pick: (s: State) => T): T =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => {
        listeners.delete(l)
      }
    },
    () => pick(state),
  )
export const useStorageProblem = () => useStore(() => problem)
export const useImportNotice = () => useStore(() => notice)

export const scenarioOf = (id: string): Scenario | undefined =>
  scenarioById.get(id) ?? state.mine[id]?.scenario
export const patternOf = (s: Scenario): Pattern => state.mine[s.id]?.pattern ?? patternById.get(s.pattern)!
const untouched = new Map<string, Slot>()
export function slotOf(id: string): Slot {
  if (state.slots[id]) return state.slots[id]!
  const key = [id, state.target, state.area, state.base].join('|')
  let slot = untouched.get(key)
  if (!slot) {
    const s = scenarioOf(id)!
    slot = fresh(s, patternOf(s), state.target, state.area, state.base)
    untouched.set(key, slot)
  }
  return slot
}
const past = new Map<string, Replay[]>()
let lastKey = '',
  lastAt = 0
export const canUndo = (id: string) => (past.get(id)?.length ?? 0) > 0
/** History holds replay inputs only. Restoring a design never removes named versions or completed challenges. */
export function setSlot(id: string, change: Partial<Slot> | ((s: Slot) => Partial<Slot>), key = '') {
  const now = slotOf(id),
    next = typeof change === 'function' ? change(now) : change
  if (Object.keys(next).some((k) => k !== 'saved' && k !== 'done')) {
    const t = Date.now(),
      group = id + '|' + key
    if (!key || group !== lastKey || t - lastAt > 900)
      past.set(id, [...(past.get(id) ?? []), snapshot(now)].slice(-60))
    lastKey = group
    lastAt = t
  }
  store.set((s) => ({ slots: { ...s.slots, [id]: { ...now, ...next } } }))
}
export function setDesign(id: string, change: (d: Design) => Design, key = '') {
  setSlot(id, { design: change(slotOf(id).design) }, key)
}
export function restoreVersion(id: string, v: Replay) {
  setSlot(id, snapshot(v))
  choosePlatform(v.design.target, v.design.area, v.design.base)
}
export function undo(id: string) {
  const v = past.get(id)?.pop()
  if (!v) return
  lastKey = ''
  const { target, area, base } = v.design
  store.set((s) => ({ target, area, base, slots: { ...s.slots, [id]: { ...slotOf(id), ...v } } }))
}
export function startAgain(id: string, plain = false) {
  const s = scenarioOf(id)!,
    now = slotOf(id).design
  const v = fresh(s, patternOf(s), now.target, now.area, now.base)
  setSlot(id, {
    ...snapshot(v),
    ...(plain
      ? { shape: 'steady', design: newDesign(s, patternOf(s), now.target, now.area, now.base, true) }
      : {}),
  })
}
export const choosePlatform = (target: Target, area: Area = state.area, base: Cloud = state.base) =>
  store.set({ target, area, base })
export const designCode = (id: string) => encodeCode(slotOf(id))
export function openCode(code: string): string | null {
  try {
    const t = code.trim()
    const { scenario, pattern, drawing, replay, warning } = t.startsWith('{')
      ? parseDesign(t)
      : decodeCode(t.replace(/^.*#?open--/, ''))
    let id = scenario.id
    if (!scenarioById.has(id)) {
      // Import as a copy when the same ID already exists, never overwrite the saved drawing.
      if (state.mine[id])
        do {
          id =
            'mine-' + Array.from(crypto.getRandomValues(new Uint32Array(3)), (v) => v.toString(36)).join('')
        } while (state.mine[id])
      const custom = {
        scenario: { ...scenario, id },
        pattern: drawing ? { ...pattern, id } : pattern,
        ...(drawing ? { drawing } : {}),
      }
      store.set((s) => ({ mine: { ...s.mine, [id]: custom } }))
    }
    notice = warning
    restoreVersion(id, { ...replay, design: { ...replay.design, scenario: id } })
    return id
  } catch {
    notice = 'That is not a design this studio can open. Check the file version and inputs.'
    notify()
    return null
  }
}

import { useSyncExternalStore } from 'react'
import { newDesign } from '../engine/model.ts'
import {
  defaults,
  decodeCode,
  definition,
  encodeCode,
  parseDesign,
  snapshot,
  type Definition,
  type Replay,
} from '../engine/replay.ts'
import type { Area, Cloud, Design, Pattern, Scenario, Target } from '../engine/types.ts'
import { patternById } from '../library/patterns.ts'
import { scenarioById } from '../library/scenarios.ts'
import { join, newest, readMine, readSlot, split, stamp, type Work } from './carry.ts'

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
/** Everything a person has done with one scenario, and when they last touched it. */
export interface Slot extends Replay {
  at?: number
  saved: Saved[]
  done: string[]
  /** Kept versions that were deleted, so that an older copy from another device does not bring them back. */
  cut?: string[]
}
/** A system someone made, and when. */
export interface Mine extends Definition {
  at?: number
}
export type Theme = 'auto' | 'light' | 'dark'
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
  path: { who: string; knows: string; wants: string; done: string[]; at?: number } | null
  drills: Record<string, number>
  seen: string[]
  units: Unit[]
  list: boolean
  theme: Theme
  /** When the portfolio last changed, what was deleted when, and when everything was cleared.
   * They are needed to put two devices together. */
  at: number
  gone: Record<string, number>
  cleared: number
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
  theme: 'auto',
  at: 0,
  gone: {},
  cleared: 0,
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
  const bad = () => {
    damaged = true
  }
  for (const [id, m] of Object.entries(s.mine ?? {})) {
    const clean = readMine(m, id)
    if (clean) mine[id] = clean
    else bad()
  }
  for (const [id, slot] of Object.entries(s.slots ?? {})) {
    const sc = scenarioById.get(id) ?? mine[id]?.scenario
    const p = mine[id]?.pattern ?? (sc && patternById.get(sc.pattern))
    const clean = sc && p && readSlot(slot, { scenario: sc, pattern: p }, bad)
    if (clean) slots[id] = clean
    else bad()
  }
  const time = (x: unknown) => (typeof x === 'number' && x > 0 ? x : 0)
  return {
    ...s,
    mine,
    slots,
    theme: s.theme === 'light' || s.theme === 'dark' ? s.theme : 'auto',
    at: time(s.at),
    cleared: time(s.cleared),
    gone: Object.fromEntries(Object.entries(s.gone ?? {}).filter(([, at]) => time(at))),
  }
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
  for (const key of ['path', 'units', 'list', 'base', 'area', 'target', 'theme'] as const) {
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
  merged.at = Math.max(disk.at, local.at)
  merged.cleared = Math.max(disk.cleared, local.cleared)
  merged.gone = { ...disk.gone }
  for (const id of new Set([...Object.keys(before.gone), ...Object.keys(local.gone)])) {
    if (before.gone[id] === local.gone[id]) continue
    // The later of two deletions counts. One that was undone here goes, unless another tab deleted it again.
    const theirs = disk.gone[id] === before.gone[id] ? 0 : (disk.gone[id] ?? 0)
    const at = Math.max(local.gone[id] ?? 0, theirs)
    if (at) merged.gone[id] = at
    else delete merged.gone[id]
  }
  // Do not resurrect a deleted custom scenario by writing its slot alone.
  for (const id of Object.keys(merged.slots))
    if (id.startsWith('mine-') && !merged.mine[id]) throw Error(conflict)
  return merged
}
/** What came in from a file or another device since the last save, as it came in. */
const taken = new Map<string, unknown>()
/** Work from elsewhere was already put in order by its time, so it is not a clash between two tabs.
 * Where the saved copy is as new or newer, this tab takes that one. */
function settle(disk: State) {
  for (const key of ['slots', 'mine'] as const)
    for (const id of new Set([...taken.keys()].flatMap((k) => (k.startsWith(key + '/') ? [k.slice(key.length + 1)] : [])))) {
      const now = state[key][id],
        other = disk[key][id]
      // Changed by hand since it came in. Then the usual rules apply.
      if (now !== taken.get(key + '/' + id)) continue
      const put = (s: State, v: unknown) => {
        const { [id]: _, ...rest } = s[key]
        return { ...s, [key]: v === undefined ? rest : { ...rest, [id]: v } } as State
      }
      const since = now?.at ?? state.gone[id] ?? state.cleared
      if (other && (other.at ?? 0) >= since && !equal(now, other)) state = put(state, other)
      baseState = put(baseState, other)
    }
  const newer = { path: (disk.path?.at ?? 0) >= (state.path?.at ?? 0), units: disk.at >= state.at }
  for (const key of ['path', 'units'] as const) {
    if (!taken.has(key) || taken.get(key) !== state[key]) continue
    if (newer[key] && !equal(state[key], disk[key])) state = { ...state, [key]: disk[key] }
    baseState = { ...baseState, [key]: disk[key] }
  }
  taken.clear()
}
let timer: ReturnType<typeof setTimeout> | undefined
function save() {
  if (damaged || baseState === state) return
  const was = problem
  try {
    const text = localStorage.getItem(KEY)
    const disk: State = text ? repair(JSON.parse(text)) : FIRST
    if (damaged) throw Error('Unsupported workspace')
    const before = state
    settle(disk)
    if (before !== state) notify()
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
function soon() {
  clearTimeout(timer)
  // Use a cross-tab lock where available for the read/merge/write sequence.
  timer = setTimeout(() => {
    if (typeof window !== 'undefined' && navigator.locks) {
      void navigator.locks.request(KEY, save).catch(save)
    } else save()
  }, 250)
}
export const store = {
  get: () => state,
  set(change: Partial<State> | ((s: State) => Partial<State>)) {
    const c = typeof change === 'function' ? change(state) : change
    const folio = 'units' in c ? { at: stamp(state.at, state.cleared) } : {},
      path = c.path ? { path: { ...c.path, at: stamp(state.path?.at, state.cleared) } } : {}
    state = { ...state, ...c, ...folio, ...path }
    notify()
    soon()
  },
  /** What this browser holds, as entries that can travel. */
  work: () => split(state),
  /** Brings in work from a file or another device. The newer copy of each system stays. */
  take(w: Work) {
    const was = state
    state = join(state, newest(split(state), w))
    for (const key of ['slots', 'mine'] as const)
      for (const id of new Set([...Object.keys(was[key]), ...Object.keys(state[key])]))
        if (equal(was[key][id], state[key][id])) Object.assign(state[key], was[key][id] ? { [id]: was[key][id] } : {})
        else taken.set(key + '/' + id, state[key][id])
    for (const key of ['path', 'units'] as const)
      if (equal(was[key], state[key])) Object.assign(state, { [key]: was[key] })
      else taken.set(key, state[key])
    for (const id of [...past.keys()]) if (was.slots[id] !== state.slots[id]) past.delete(id)
    notify()
    soon()
  },
  watch(f: () => void) {
    listeners.add(f)
    return () => {
      listeners.delete(f)
    }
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
  /** Starts from nothing. When work is kept in step with another place, that place has to hear what was removed. */
  clear(linked = false) {
    clearTimeout(timer)
    const now = stamp(...Object.values(split(state)).map((e) => e.at))
    const next: State = { ...FIRST, theme: state.theme, ...(linked ? { at: now, cleared: now } : {}) }
    try {
      if (linked || next.theme !== 'auto') localStorage.setItem(KEY, JSON.stringify(next))
      else localStorage.removeItem(KEY)
      problem = ''
      damaged = false
    } catch {
      problem = 'Browser storage could not be cleared.'
    }
    notice = ''
    baseState = state = next
    past.clear()
    taken.clear()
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
const changed = (id: string) =>
  stamp(state.slots[id]?.at, state.mine[id]?.at, state.gone[id], state.cleared)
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
  const kept = new Set(next.saved?.map((v) => v.id)),
    dropped = next.saved ? now.saved.filter((v) => !kept.has(v.id)).map((v) => v.id) : []
  const cut = dropped.length ? { cut: [...(now.cut ?? []), ...dropped].slice(-200) } : {},
    at = changed(id)
  store.set((s) => ({ slots: { ...s.slots, [id]: { ...now, ...next, ...cut, at } } }))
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
  const { target, area, base } = v.design,
    at = changed(id)
  store.set((s) => ({
    target,
    area,
    base,
    slots: { ...s.slots, [id]: { ...slotOf(id), ...v, at } },
  }))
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

/** Keeps a system someone made, under a name of its own. It is checked like one that came from outside. */
export function addMine(
  scenario: Scenario,
  more: Pick<Definition, 'drawing' | 'from' | 'asks'> = {},
  removed: string[] = [],
): string | null {
  let n = Date.now()
  while (state.mine['mine-' + n.toString(36)] || state.gone['mine-' + n.toString(36)]) n++
  const id = 'mine-' + n.toString(36),
    words = (x: string) => x.replace(/[\u0000-\u001f\u007f]+/g, ' ').trim()
  try {
    const mine = definition({
      ...more,
      scenario: { ...scenario, id, title: words(scenario.title), line: words(scenario.line) },
    })
    store.set((s) => ({ mine: { ...s.mine, [id]: { ...mine, at: changed(id) } } }))
  } catch {
    notice = 'Check the drawing, request volume, timing and text. This system exceeds the supported limits.'
    notify()
    return null
  }
  if (removed.length) setSlot(id, { design: { ...slotOf(id).design, removed } })
  return id
}
export const dropMine = (id: string) =>
  store.set((s) => {
    const { [id]: _, ...mine } = s.mine,
      { [id]: __, ...slots } = s.slots
    return { mine, slots, gone: { ...s.gone, [id]: changed(id) } }
  })
export function openCode(code: string): string | null {
  try {
    const t = code.trim()
    const { replay, warning, ...opened } = t.startsWith('{')
      ? parseDesign(t)
      : decodeCode(t.replace(/^.*#?open--/, ''))
    const { scenario, pattern, drawing } = opened
    let id = scenario.id
    if (!scenarioById.has(id)) {
      // Import as a copy when the same ID already exists, never overwrite the saved drawing.
      if (state.mine[id])
        do {
          id =
            'mine-' + Array.from(crypto.getRandomValues(new Uint32Array(3)), (v) => v.toString(36)).join('')
        } while (state.mine[id])
      const custom: Mine = {
        ...opened,
        at: changed(id),
        scenario: { ...scenario, id },
        pattern: drawing ? { ...pattern, id } : pattern,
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

/** Light or dark follows the device, unless the person has chosen. */
export function dress() {
  const root = document.documentElement
  if (state.theme !== 'auto') {
    root.dataset.theme = state.theme
    root.dataset.own = '1'
  } else if (root.dataset.own) {
    delete root.dataset.theme
    delete root.dataset.own
  }
}
if (typeof document !== 'undefined') dress()

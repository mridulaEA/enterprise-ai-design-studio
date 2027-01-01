import { defaults, definition, readReplay, type Definition, type Replay } from '../engine/replay.ts'
import { patternById } from '../library/patterns.ts'
import { scenarioById } from '../library/scenarios.ts'
import type { Mine, Saved, Slot, State } from './store.ts'

/**
 * Work that can travel. Everything a person has done is a set of small entries, one for each system and one about the
 * person, and each entry knows when it last changed. Putting two sets together keeps the newer copy of every entry,
 * so it does not matter which device was used last or in which order they meet again.
 */
export interface Entry { at: number; slot?: Slot; mine?: Mine; gone?: boolean; me?: Me }
export type Me = Pick<State, 'path' | 'units' | 'drills' | 'seen' | 'cleared'>
export type Work = Record<string, Entry>
const ME = 'me', OLD = 1

/* ------------------------------ One record ------------------------------- */
const isMap = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x), words = (x: unknown) => (Array.isArray(x) ? x.filter((i): i is string => typeof i === 'string') : [])
const stamp = (x: unknown) => (isMap(x) && typeof x.at === 'number' && x.at > 0 && Number.isFinite(x.at) ? { at: x.at } : {})
/** A system someone made. It has to hold together before it is let in. */
export function readMine(value: unknown, id: string): Mine | undefined {
  try { const m = definition(value); return m.scenario.id === id ? { ...m, ...stamp(value) } : undefined } catch { return undefined }
}
/** What someone did with one system. `bad` hears of every kept version that could not be read. */
export function readSlot(value: unknown, def: Definition, bad: () => void): Slot | undefined {
  const restore = (x: Record<string, unknown>): Replay => readReplay({ ...defaults, terms: {}, declared: [], shape: 'steady', ...x }, def, true)
  try {
    if (!isMap(value)) return undefined
    const saved: Saved[] = []
    for (const v of Array.isArray(value.saved) ? (value.saved as unknown[]) : []) {
      try {
        const f = isMap(v) && isMap(v.facts) ? v.facts : {}, ok = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x)
        if (!isMap(v) || typeof v.name !== 'string' || typeof v.id !== 'string' || !ok(f.okRate) || !ok(f.p95) || !ok(f.tech) || !ok(f.score)) throw new Error('not a version')
        // Nothing runs out for ever, and a file has no word for that.
        saved.push({ ...restore(v), name: v.name, id: v.id, facts: { okRate: f.okRate, p95: f.p95, tech: f.tech, score: f.score, breaksAt: ok(f.breaksAt) ? f.breaksAt : Infinity } })
      } catch { bad() }
    }
    return { ...restore(value), ...stamp(value), saved, done: words(value.done) }
  } catch { return undefined }
}

/* ------------------------------ Two sets --------------------------------- */
export function split(s: State): Work {
  const out: Work = { [ME]: { at: s.at || OLD, me: meOf(s as unknown as Record<string, unknown>) } }
  for (const id of new Set([...Object.keys(s.slots), ...Object.keys(s.mine)])) {
    const slot = s.slots[id], mine = s.mine[id]
    out[id] = { at: Math.max(slot?.at ?? OLD, mine?.at ?? OLD), ...(slot ? { slot } : {}), ...(mine ? { mine } : {}) }
  }
  for (const [id, at] of Object.entries(s.gone)) if (!out[id]) out[id] = { at, gone: true }
  return out
}
/** The newer copy of each entry. When both are as old, the first one stays. */
export function newest(a: Work, b: Work): Work {
  const out: Work = { ...a }
  for (const [id, theirs] of Object.entries(b)) {
    const ours = out[id]
    if (!ours) { out[id] = theirs; continue }
    if (id === ME && ours.me && theirs.me) {
      // Someone who cleared everything meant it for both places, so what is older than that does not come back.
      if (ours.me.cleared >= theirs.at) continue
      if (theirs.me.cleared >= ours.at) { out[id] = theirs; continue }
      const cleared = Math.max(ours.me.cleared, theirs.me.cleared)
      // Answers and things seen only ever add up. The path and the portfolio come from whoever changed them last.
      const late = theirs.at > ours.at ? theirs.me : ours.me, drills = { ...ours.me.drills }
      for (const [d, n] of Object.entries(theirs.me.drills)) drills[d] = Math.max(drills[d] ?? 0, n)
      const both = ours.me.path && theirs.me.path && late.path ? { ...late.path, done: [...new Set([...ours.me.path.done, ...theirs.me.path.done])] } : late.path
      out[id] = { at: Math.max(ours.at, theirs.at), me: { ...late, path: both, drills, seen: [...new Set([...ours.me.seen, ...theirs.me.seen])], cleared } }
    } else if (theirs.at > ours.at) out[id] = theirs
  }
  return out
}
export function join(s: State, w: Work): State {
  const slots: State['slots'] = {}, mine: State['mine'] = {}, gone: State['gone'] = {}
  for (const [id, e] of Object.entries(w)) {
    if (id === ME) continue
    if (e.gone) { gone[id] = e.at; continue }
    if (e.mine) mine[id] = e.mine
    if (e.slot) slots[id] = e.slot
  }
  const me = w[ME]
  return { ...s, ...(me?.me ?? {}), at: me?.at ?? s.at, slots, mine, gone }
}
/** The same words whatever order the fields come in, because some places hand them back sorted. */
const plain = (x: unknown) => JSON.stringify(x, (_, v: unknown) => (isMap(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v))
export const same = (a: Work, b: Work) => { const k = Object.keys(a); return k.length === Object.keys(b).length && k.every((id) => b[id] && a[id]!.at === b[id]!.at && !!a[id]!.gone === !!b[id]!.gone && (id !== ME || plain(a[id]!.me) === plain(b[id]!.me))) }

/* -------------------------------- As a file ------------------------------- */
const FORMAT = 'rush-hour-work'
/** `rest` is what the file held that this page cannot read, such as a system from a newer version. It stays, unless ours is newer. */
export function pack(w: Work, rest: Record<string, unknown> = {}, now = new Date()): string {
  const work: Record<string, unknown> = { ...w }
  for (const [id, e] of Object.entries(rest)) if (!w[id] || later(e, w[id]!)) work[id] = e
  return `${JSON.stringify({ format: FORMAT, version: 1, saved: now.toISOString(), work }, null, 1)}\n`
}
export const later = (e: unknown, ours: Entry) => isMap(e) && Number(e.at) > ours.at
/** What is there, but could not be read. */
export const unread = (all: Record<string, unknown>, w: Work) => Object.fromEntries(Object.entries(all).filter(([id]) => !w[id]))
export const raw = (text: string): Record<string, unknown> => { try { const w = (JSON.parse(text) as { work?: unknown }).work; return isMap(w) ? w : {} } catch { return {} } }
/** Reads a saved file. It came from outside, so anything that does not hold together is left out. */
export function unpack(text: string): Work | null {
  try {
    const f = JSON.parse(text) as { format?: string; version?: number; work?: Work }
    if (f.format !== FORMAT || f.version !== 1 || !f.work || typeof f.work !== 'object') return null
    return checked(f.work)
  } catch { return null }
}
function meOf(m: Record<string, unknown>): Me {
  return {
    path: isMap(m.path) ? { who: String(m.path.who ?? ''), knows: String(m.path.knows ?? ''), wants: String(m.path.wants ?? ''), done: words(m.path.done) } : null,
    units: Array.isArray(m.units) ? m.units.filter(isMap).slice(0, 40).map((u, i) => ({ id: String(u.id ?? i), name: String(u.name ?? 'Unit').slice(0, 60), budget: Number(u.budget) || 0, people: Number(u.people) || 0, scenarios: (Array.isArray(u.scenarios) ? u.scenarios : []).filter(isMap).map((x) => ({ id: String(x.id), load: Number(x.load) || 1 })) })) : [],
    drills: isMap(m.drills) ? Object.fromEntries(Object.entries(m.drills).filter((x): x is [string, number] => typeof x[1] === 'number')) : {}, seen: words(m.seen), cleared: Number(m.cleared) || 0,
  }
}
export function checked(w: Record<string, unknown>): Work {
  const out: Work = {}, soon = Date.now() + 864e5
  for (const [id, e] of Object.entries(w).slice(0, 2000)) {
    if (!isMap(e) || !/^[\w-]{1,80}$/.test(id) || id === '__proto__') continue
    // A clock that runs fast on one device must not win for ever.
    const at = typeof e.at === 'number' && e.at > 0 ? Math.min(e.at, soon) : OLD
    if (id === ME) { if (isMap(e.me)) out[id] = { at, me: meOf(e.me) }; continue }
    if (e.gone === true) { out[id] = { at, gone: true }; continue }
    const mine = readMine(e.mine, id), scenario = scenarioById.get(id) ?? mine?.scenario
    if (!scenario) continue
    // A record that can only be read in part is left alone as a whole. Keeping half of it would lose the rest.
    let whole = true
    const slot = e.slot === undefined ? undefined : readSlot(e.slot, { scenario, pattern: mine?.pattern ?? patternById.get(scenario.pattern)! }, () => { whole = false })
    if (!whole || (e.slot !== undefined && !slot)) continue
    if (mine || slot) out[id] = { at, ...(slot ? { slot: { ...slot, at } } : {}), ...(mine ? { mine: { ...mine, at } } : {}) }
  }
  return out
}

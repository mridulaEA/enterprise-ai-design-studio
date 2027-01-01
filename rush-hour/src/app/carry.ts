import { defaults, definition, readReplay, type Definition, type Replay } from '../engine/replay.ts'
import { patternById } from '../library/patterns.ts'
import { scenarioById } from '../library/scenarios.ts'
import type { Mine, Saved, Slot, State } from './store.ts'

/**
 * Work that can travel. Everything a person has done is a set of small entries, one for each system and one about the
 * person, and each entry knows when it last changed. Putting two sets together keeps the newer design of every system
 * and every version that either side has kept, so it does not matter which device was used last or in which order they
 * meet again.
 */
export interface Entry { at: number; slot?: Slot; mine?: Mine; gone?: boolean; me?: Me }
export type Me = Pick<State, 'path' | 'units' | 'at' | 'drills' | 'seen' | 'cleared'>
export type Work = Record<string, Entry>
const ME = 'me', OLD = 1
/** The last moment a clock can show. Anything after it is not a time. */
const LAST = 8.64e15
const time = (x: unknown) => (typeof x === 'number' && x > 0 && x <= LAST ? x : undefined)
/**
 * The time of a change made now. It is always later than what it replaces, so a clock that runs fast on one computer
 * cannot undo what is done after it on another.
 */
export const stamp = (...was: (number | undefined)[]) => Math.max(Date.now(), ...was.map((x) => (x ?? 0) + 1))

/* ------------------------------ One record ------------------------------- */
const isMap = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x), words = (x: unknown) => (Array.isArray(x) ? x.filter((i): i is string => typeof i === 'string') : [])
const dated = (x: unknown) => { const at = isMap(x) ? time(x.at) : undefined; return at ? { at } : {} }
/** A system someone made. It has to hold together before it is let in. */
export function readMine(value: unknown, id: string): Mine | undefined {
  try { const m = definition(value); return m.scenario.id === id ? { ...m, ...dated(value) } : undefined } catch { return undefined }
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
    const cut = words(value.cut).slice(-200)
    return { ...restore(value), ...dated(value), saved, done: words(value.done), ...(cut.length ? { cut } : {}) }
  } catch { return undefined }
}

/* ------------------------------ Two sets --------------------------------- */
export function split(s: State): Work {
  const out: Work = { [ME]: { at: Math.max(OLD, s.at, s.path?.at ?? 0, s.cleared), me: meOf(s as unknown as Record<string, unknown>) } }
  for (const id of new Set([...Object.keys(s.slots), ...Object.keys(s.mine)])) {
    const slot = s.slots[id], mine = s.mine[id]
    out[id] = { at: Math.max(slot?.at ?? OLD, mine?.at ?? OLD), ...(slot ? { slot } : {}), ...(mine ? { mine } : {}) }
  }
  for (const [id, at] of Object.entries(s.gone)) if (!out[id]) out[id] = { at, gone: true }
  return out
}
const union = (...l: (string[] | undefined)[]) => [...new Set(l.flatMap((x) => x ?? []))]
/** The newer design, with every version and every finished challenge that either side has. When both are as old, the first one stays. */
function both(x: Entry, y: Entry): Entry {
  const [late, early] = y.at > x.at ? [y, x] : [x, y]
  if (late.gone || early.gone) return late
  if (!late.slot || !early.slot) return { ...early, ...late }
  const cut = union(late.slot.cut, early.slot.cut), ids = new Set(late.slot.saved.map((v) => v.id))
  const saved = [...late.slot.saved, ...early.slot.saved.filter((v) => !ids.has(v.id))].filter((v) => !cut.includes(v.id)).sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }))
  return { ...late, slot: { ...late.slot, saved, done: union(late.slot.done, early.slot.done), ...(cut.length ? { cut } : {}) } }
}
/** The path and the portfolio each come from whoever changed them last. Answers and things seen only ever add up. */
function person(x: Entry, y: Entry): Entry {
  const a = x.me!, b = y.me!
  // Someone who cleared everything meant it for both places, so what is older than that does not come back.
  if (a.cleared >= y.at) return x
  if (b.cleared >= x.at) return y
  const drills = { ...a.drills }, folio = b.at > a.at ? b : a, [now, was] = (b.path?.at ?? 0) > (a.path?.at ?? 0) || !a.path ? [b.path, a.path] : [a.path, b.path]
  for (const [d, n] of Object.entries(b.drills)) drills[d] = Math.max(drills[d] ?? 0, n)
  return { at: Math.max(x.at, y.at), me: { path: now && was ? { ...now, done: union(now.done, was.done) } : now, units: folio.units, at: folio.at, drills, seen: union(a.seen, b.seen), cleared: Math.max(a.cleared, b.cleared) } }
}
/** Two sets as one. What was there before someone cleared everything is left out, on whichever side it still is. */
export function newest(a: Work, b: Work): Work {
  const out: Work = {}, cleared = Math.max(a[ME]?.me?.cleared ?? 0, b[ME]?.me?.cleared ?? 0)
  for (const id of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const x = a[id], y = b[id], e = x && y ? (id === ME ? person(x, y) : both(x, y)) : (x ?? y)!
    if (id === ME || e.at > cleared) out[id] = e
  }
  return out
}
/** What a file opened by hand brings in. It only ever adds: nothing here goes away, and what was deleted here comes back. */
export function adding(ours: Work, theirs: Work): Work {
  const out: Work = {}, cleared = ours[ME]?.me?.cleared ?? 0
  for (const [id, e] of Object.entries(theirs)) {
    if (e.gone) continue
    const had = ours[id], back = !!had?.gone || e.at <= cleared, at = back ? stamp(had?.at, cleared) : e.at, when = back ? { at } : {}, cut = new Set(had?.slot?.cut)
    // A version that was deleted here returns under a new name, because the old one is marked as deleted for good.
    const saved = e.slot?.saved.map((v) => { let name = v.id; while (cut.has(name)) name += '+'; return { ...v, id: name } })
    // A portfolio nobody has touched since it was cleared is no portfolio. It must not take the place of a real one.
    const me = e.me && { ...e.me, cleared: 0, at: e.me.at > e.me.cleared ? (back ? at : e.me.at) : 0, path: e.me.path && { ...e.me.path, ...when } }
    out[id] = { at, ...(e.slot ? { slot: { ...e.slot, saved: saved!, ...when } } : {}), ...(e.mine ? { mine: { ...e.mine, ...when } } : {}), ...(me ? { me } : {}) }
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
  return { ...s, ...(me?.me ?? {}), slots, mine, gone }
}
/** The same words whatever order the fields come in, because some places hand them back sorted. */
const plain = (x: unknown) => JSON.stringify(x, (_, v: unknown) => (isMap(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v))
/** What can differ between two copies of the same age: kept versions, finished challenges and what was deleted. */
const marks = (e: Entry) => (e.slot ? [e.slot.saved.map((v) => v.id), e.slot.done, e.slot.cut ?? []].map((l) => [...l].sort().join('|')).join('\n') : '')
export const same = (a: Work, b: Work) => { const k = Object.keys(a); return k.length === Object.keys(b).length && k.every((id) => b[id] && a[id]!.at === b[id]!.at && !!a[id]!.gone === !!b[id]!.gone && marks(a[id]!) === marks(b[id]!) && (id !== ME || plain(a[id]!.me) === plain(b[id]!.me))) }

/* -------------------------------- As a file ------------------------------- */
const FORMAT = 'rush-hour-work'
/** `rest` is what the file held that this page cannot read, such as a system from a newer version. It stays, unless ours is newer. */
export function pack(w: Work, rest: Record<string, unknown> = {}, now = new Date()): string {
  const work: Record<string, unknown> = { ...w }, cleared = w[ME]?.me?.cleared ?? 0
  for (const [id, e] of Object.entries(rest)) if ((!w[id] || later(e, w[id]!)) && !(isMap(e) && Number(e.at) <= cleared)) work[id] = e
  return `${JSON.stringify({ format: FORMAT, version: 1, saved: now.toISOString(), work }, null, 1)}\n`
}
const later = (e: unknown, ours: Entry) => isMap(e) && Number(e.at) > ours.at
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
    path: isMap(m.path) ? { who: String(m.path.who ?? ''), knows: String(m.path.knows ?? ''), wants: String(m.path.wants ?? ''), done: words(m.path.done), ...dated(m.path) } : null, at: time(m.at) ?? 0,
    units: Array.isArray(m.units) ? m.units.filter(isMap).slice(0, 40).map((u, i) => ({ id: String(u.id ?? i), name: String(u.name ?? 'Unit').slice(0, 60), budget: Number(u.budget) || 0, people: Number(u.people) || 0, scenarios: (Array.isArray(u.scenarios) ? u.scenarios : []).filter(isMap).map((x) => ({ id: String(x.id), load: Number(x.load) || 1 })) })) : [],
    drills: isMap(m.drills) ? Object.fromEntries(Object.entries(m.drills).filter((x): x is [string, number] => typeof x[1] === 'number')) : {}, seen: words(m.seen), cleared: time(m.cleared) ?? 0,
  }
}
export function checked(w: Record<string, unknown>): Work {
  const out: Work = {}
  for (const [id, e] of Object.entries(w).slice(0, 2000)) {
    if (!isMap(e) || !/^[\w-]{1,80}$/.test(id) || id === '__proto__') continue
    const at = time(e.at) ?? OLD
    if (id === ME) { if (isMap(e.me)) out[id] = { at, me: meOf(e.me) }; continue }
    if (e.gone === true) { out[id] = { at, gone: true }; continue }
    const mine = readMine(e.mine, id), scenario = scenarioById.get(id) ?? mine?.scenario
    if (!scenario) continue
    // A record that can only be read in part is left alone as a whole. Keeping half of it would lose the rest.
    let whole = true
    const slot = e.slot === undefined ? undefined : readSlot(e.slot, { scenario, pattern: mine?.pattern ?? patternById.get(scenario.pattern)! }, () => { whole = false })
    if (!whole || (e.slot !== undefined && !slot)) continue
    // Each record keeps its own time. Given a new one, it would look like a change to another tab that holds the same work.
    const when = (x: { at?: number }, top: boolean) => ({ at: top ? at : Math.min(x.at ?? OLD, at) })
    if (mine || slot) out[id] = { at, ...(slot ? { slot: { ...slot, ...when(slot, !mine || (mine.at ?? OLD) < at) } } : {}), ...(mine ? { mine: { ...mine, ...when(mine, !slot) } } : {}) }
  }
  return out
}

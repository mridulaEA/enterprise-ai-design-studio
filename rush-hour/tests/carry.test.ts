import { describe, expect, it } from 'vitest'
import { adding, checked, join, newest, pack, raw, same, split, stamp, unpack, unread, type Work } from '../src/app/carry.ts'
import type { Mine, Saved, Slot, State } from '../src/app/store.ts'
import { drawingFrom } from '../src/engine/canvas.ts'
import { describe as reading } from '../src/engine/describe.ts'
import { newDesign } from '../src/engine/model.ts'
import { definition, snapshot } from '../src/engine/replay.ts'
import { patternById } from '../src/library/patterns.ts'
import { scenarioById } from '../src/library/scenarios.ts'

const EMPTY: State = { v: 1, target: 'aws', area: 'us', base: 'aws', slots: {}, mine: {}, path: null, drills: {}, seen: [], units: [], list: false, theme: 'auto', at: 0, gone: {}, cleared: 0 }
const slot = (id: string, at: number, load = 1): Slot => { const s = scenarioById.get(id)!; return { at, design: { ...newDesign(s, patternById.get(s.pattern)!, 'aws'), load }, shape: 'steady', seed: 7, requests: 900, declared: [], saved: [], evalSeed: 1, evalScale: 1, evalRuns: 0, terms: {}, done: [] } }
const own = (id: string, at: number, more = {}): Mine => ({ at, ...definition({ scenario: { ...reading('').scenario, id, title: 'Mine', pattern: 'mine', load: { steps: 3 } }, drawing: drawingFrom(patternById.get('agent')!, 3), ...more }) })
const state = (c: Partial<State>): State => ({ ...EMPTY, ...c })
const version = (id: string, s: Slot): Saved => ({ ...snapshot(s), id, name: `Version ${id}`, facts: { okRate: 1, p95: 2, tech: 3, score: 4, breaksAt: Infinity } })
const both = (a: State, b: State) => join(a, newest(split(a), split(b)))

describe('work that travels', () => {
  it('keeps the newer copy of each system, whichever side it is on', () => {
    const a = state({ slots: { 'bank-dispute': slot('bank-dispute', 100, 2), 'corp-hr': slot('corp-hr', 300, 3) } }), b = state({ slots: { 'bank-dispute': slot('bank-dispute', 200, 5), 'corp-hr': slot('corp-hr', 250, 7), 'bank-kyc': slot('bank-kyc', 10, 4) } })
    for (const r of [both(a, b), both(b, a)]) expect([r.slots['bank-dispute']!.design.load, r.slots['corp-hr']!.design.load, r.slots['bank-kyc']!.design.load]).toEqual([5, 3, 4])
  })
  it('gives the same answer in either order, and changes nothing the second time', () => {
    const a = state({ at: 5, slots: { 'bank-dispute': slot('bank-dispute', 100) }, mine: { 'mine-a': own('mine-a', 50) }, drills: { one: 1, two: 3 }, seen: ['x'] }), b = state({ at: 9, slots: { 'corp-hr': slot('corp-hr', 7) }, gone: { 'mine-a': 60 }, drills: { one: 2 }, seen: ['y'] })
    const ab = split(both(a, b)), ba = split(both(b, a))
    expect(Object.keys(ab).sort()).toEqual(Object.keys(ba).sort())
    expect(ab.me!.me!.drills).toEqual({ one: 2, two: 3 }); expect([...ab.me!.me!.seen].sort()).toEqual(['x', 'y'])
    expect(same(newest(ab, split(b)), ab)).toBe(true); expect(same(newest(ab, ab), ab)).toBe(true)
  })
  it('does not bring back what was deleted, unless it was changed again later', () => {
    const had = state({ mine: { 'mine-a': own('mine-a', 50) }, slots: { 'mine-a': slot('bank-dispute', 55) } }), dropped = state({ gone: { 'mine-a': 60 } })
    expect(both(had, dropped).mine['mine-a']).toBeUndefined(); expect(both(dropped, had).mine['mine-a']).toBeUndefined()
    const later = state({ mine: { 'mine-a': own('mine-a', 70) } })
    expect(both(later, dropped).mine['mine-a']).toBeDefined(); expect(both(dropped, later).mine['mine-a']).toBeDefined()
  })
  it('clears both places when someone clears, and keeps what came after', () => {
    const old = state({ at: 90, drills: { one: 3 }, slots: { 'bank-dispute': slot('bank-dispute', 80) } }), wiped = state({ at: 120, cleared: 100, gone: { 'bank-dispute': 100 }, drills: { two: 1 } })
    for (const r of [both(old, wiped), both(wiped, old)]) { expect(r.drills).toEqual({ two: 1 }); expect(r.slots).toEqual({}) }
  })
  it('saves to a file and comes back the same', () => {
    const a = state({ at: 5, slots: { 'bank-dispute': slot('bank-dispute', 1e12, 3) }, mine: { 'mine-a': own('mine-a', 1e12 + 1) }, drills: { one: 1 }, path: { who: 'a', knows: 'b', wants: 'c', done: ['d'] } }), w = unpack(pack(split(a)))!
    expect(same(w, split(a))).toBe(true); expect(join(EMPTY, w).mine['mine-a']!.scenario.title).toBe('Mine'); expect(join(EMPTY, w).path).toEqual(a.path)
  })
  it('is not fooled by fields that come back in another order', () => {
    const sorted = (x: unknown): unknown => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => [k, sorted(v)])) : Array.isArray(x) ? x.map(sorted) : x)
    const a = state({ at: 5, path: { who: 'a', knows: 'b', wants: 'c', done: [] }, units: [{ id: 'u', name: 'Unit', budget: 1, people: 2, scenarios: [{ id: 'corp-hr', load: 1 }] }] })
    expect(same(checked(sorted(split(a)) as Work), split(a))).toBe(true)
  })
  it('lets in nothing that does not hold together', () => {
    expect(unpack('not json')).toBeNull(); expect(unpack('{"format":"something-else","version":1,"work":{}}')).toBeNull(); expect(unpack('[]')).toBeNull()
    const bad = checked({ 'mine-x': { at: 5, mine: { scenario: { id: 'mine-x', title: 'X' }, pattern: {} } }, 'no-such-scenario': { at: 5, slot: slot('bank-dispute', 5) }, 'bad id!': { at: 5, gone: true }, 'bank-dispute': { at: 5, slot: 'text' }, 'corp-hr': 7, me: { at: 5, me: { units: 'many', drills: { one: 'x' }, seen: [1, 'ok'] } } })
    expect(Object.keys(bad)).toEqual(['me']); expect(bad.me!.me).toMatchObject({ units: [], drills: {}, seen: ['ok'], path: null })
  })
  it('lets the last change win, even after a clock that ran a year ahead', () => {
    const year = Date.now() + 365 * 864e5, a = state({ slots: { 'bank-dispute': slot('bank-dispute', year, 2) } }), b = both(state({}), a), edited = { ...b.slots['bank-dispute']!, at: stamp(b.slots['bank-dispute']!.at) }
    edited.design = { ...edited.design, load: 7 }; const after = state({ slots: { 'bank-dispute': edited } })
    for (const r of [both(a, after), both(after, a)]) expect(r.slots['bank-dispute']!.design.load).toBe(7)
    // A number that is no time at all counts as very old.
    expect(checked({ 'bank-dispute': { at: 9e15, gone: true } })['bank-dispute']!.at).toBe(1)
  })
  it('keeps every version that either side kept, and forgets the ones someone deleted', () => {
    const base = slot('bank-dispute', 100), a = { ...base, at: 100, saved: [version('1', base), version('2', base)], done: ['x'] }, b = { ...base, at: 200, saved: [version('3', base)], done: ['y'], cut: ['1'] }
    for (const [x, y] of [[a, b], [b, a]] as const) { const r = both(state({ slots: { 'bank-dispute': x } }), state({ slots: { 'bank-dispute': y } })).slots['bank-dispute']!; expect(r.at).toBe(200); expect(r.saved.map((v) => v.id)).toEqual(['2', '3']); expect([...r.done].sort()).toEqual(['x', 'y']); expect(r.cut).toEqual(['1']) }
    // The side that lacks a version has to hear about it, although both copies are equally old.
    const merged = newest(split(state({ slots: { 'bank-dispute': b } })), split(state({ slots: { 'bank-dispute': a } }))); expect(same(merged, split(state({ slots: { 'bank-dispute': b } })))).toBe(false); expect(same(newest(merged, merged), merged)).toBe(true)
  })
  it('leaves out what was there before someone cleared everything, whoever still has it', () => {
    const wiped = state({ at: 100, cleared: 100 }), file = state({ slots: { 'bank-dispute': slot('bank-dispute', 90), 'corp-hr': slot('corp-hr', 130) }, mine: { 'mine-a': own('mine-a', 99) } })
    for (const r of [both(wiped, file), both(file, wiped)]) { expect(Object.keys(r.slots)).toEqual(['corp-hr']); expect(r.mine).toEqual({}) }
    // Not even a record this page cannot read stays in the file.
    expect(raw(pack(split(wiped), { 'next-year': { at: 50 }, 'year-after': { at: 150 } }))).toMatchObject({ 'year-after': { at: 150 } }); expect(raw(pack(split(wiped), { 'next-year': { at: 50 } }))['next-year']).toBeUndefined()
  })
  it('only ever adds when a file is opened by hand', () => {
    const open = (here: State, there: State) => join(here, newest(split(here), adding(split(here), unpack(pack(split(there)))!)))
    const a = state({ at: 60, slots: { 'bank-dispute': { ...slot('bank-dispute', 50), saved: [version('1', slot('bank-dispute', 50))] }, 'bank-kyc': slot('bank-kyc', 40) }, mine: { 'mine-a': own('mine-a', 30) }, drills: { one: 3 }, path: { who: 'a', knows: 'b', wants: 'c', done: [] } })
    // Someone else cleared their copy, changed one thing and sent it. Nothing of ours may go.
    const sent = open(a, state({ at: 100, cleared: 100, gone: { 'mine-a': 100 }, slots: { 'corp-hr': slot('corp-hr', 120) } }))
    expect(Object.keys(sent.slots).sort()).toEqual(['bank-dispute', 'bank-kyc', 'corp-hr']); expect(sent.slots['bank-dispute']!.saved).toHaveLength(1); expect(sent.mine['mine-a']).toBeDefined(); expect(sent.drills).toEqual({ one: 3 }); expect(sent.path).toEqual(a.path)
    // After a slip of the hand, a file saved before brings everything back.
    const back = open(state({ at: 500, cleared: 500, gone: { 'bank-kyc': 550 } }), a)
    expect(Object.keys(back.slots).sort()).toEqual(['bank-dispute', 'bank-kyc']); expect(back.mine['mine-a']).toBeDefined(); expect(back.path).toMatchObject(a.path!); expect(back.drills).toEqual({ one: 3 }); expect(back.slots['bank-kyc']!.at).toBeGreaterThan(550)
    // So does a version that was deleted here.
    const cut = open(state({ slots: { 'bank-dispute': { ...slot('bank-dispute', 90), cut: ['1'] } } }), a).slots['bank-dispute']!; expect(cut.saved.map((v) => v.name)).toEqual(['Version 1']); expect(cut.at).toBe(90)
  })
  it('does not let a new computer replace a real path or portfolio with empty ones', () => {
    const unit = (name: string) => [{ id: 'u', name, budget: 1, people: 2, scenarios: [] }], real = state({ at: 50, units: unit('Mine'), path: { who: 'a', knows: 'b', wants: 'c', done: ['one'], at: 40 } })
    // On the second computer one call was answered, and nothing else was touched. Later a path was chosen there too.
    const played = state({ units: unit('Default'), drills: { one: 3 } }), chose = state({ units: unit('Default'), path: { who: 'x', knows: 'y', wants: 'z', done: [], at: 90 } })
    for (const r of [both(played, real), both(real, played)]) { expect(r.units[0]!.name).toBe('Mine'); expect(r.path?.who).toBe('a'); expect(r.drills).toEqual({ one: 3 }) }
    for (const r of [both(chose, real), both(real, chose)]) { expect(r.units[0]!.name).toBe('Mine'); expect(r.path).toMatchObject({ who: 'x', done: ['one'] }) }
    // Nor does a file from someone who cleared theirs.
    const sent = state({ at: 100, cleared: 100, units: unit('Default') }), here = split(real); expect(join(real, newest(here, adding(here, split(sent)))).units[0]!.name).toBe('Mine')
  })
  it('gives each record back with the time it had', () => {
    const a = state({ mine: { 'mine-a': own('mine-a', 50) }, slots: { 'mine-a': { ...slot('bank-dispute', 70), design: { ...newDesign(own('mine-a', 1).scenario, own('mine-a', 1).pattern, 'aws') } } } }), r = join(EMPTY, unpack(pack(split(a)))!)
    expect([r.mine['mine-a']!.at, r.slots['mine-a']!.at]).toEqual([50, 70])
  })
  it('keeps what a newer version wrote, even when it cannot use it', () => {
    const text = pack(split(EMPTY), { 'next-year': { at: 1, slot: { anything: true } } })
    expect(unpack(text)!['next-year']).toBeUndefined(); expect(raw(text)['next-year']).toBeDefined(); expect(raw(pack(unpack(text)!, raw(text)))['next-year']).toBeDefined()
  })
  it('leaves a newer record it cannot read alone, and replaces an older one', () => {
    const later = slot('bank-dispute', 500), odd = { at: 500, slot: { ...later, design: { ...later.design, knobs: { ...later.design.knobs, teleport: true } } } }
    const theirs = { 'bank-dispute': odd }; expect(checked(theirs)).toEqual({}); expect(unread(theirs, {})).toEqual(theirs)
    const kept = (at: number) => raw(pack({ 'bank-dispute': { at, slot: slot('bank-dispute', at, 4) } }, theirs))['bank-dispute'] as { at: number }
    expect(kept(400).at).toBe(500); expect(kept(600).at).toBe(600)
  })
  it('carries the requirements of a brief along, as plain text', () => {
    const asks = [{ id: 'R1', text: 'It must answer\nwithin 8 seconds.', page: 2, topic: 'speed', must: true }], a = state({ mine: { 'mine-a': own('mine-a', 50, { from: 'brief.pdf', asks }) } }), m = join(EMPTY, unpack(pack(split(a)))!).mine['mine-a']!
    expect(m.from).toBe('brief.pdf'); expect(m.asks).toEqual([{ ...asks[0], text: 'It must answer within 8 seconds.' }])
    expect(() => own('mine-b', 50, { asks: [{ ...asks[0], topic: 'nonsense' }] })).toThrow()
  })
})

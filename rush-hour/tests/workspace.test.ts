import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'
import { describe as reading } from '../src/engine/describe.ts'
import { decodeCode, snapshot } from '../src/engine/replay.ts'

const id = 'bank-dispute'
const storage = new Map<string, string>()
const key = 'rush-hour:1'
const load = () => import('../src/app/store.ts')
beforeEach(() => {
  vi.useFakeTimers()
  vi.resetModules()
  storage.clear()
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => storage.get(k) ?? null,
    setItem: (k: string, v: string) => storage.set(k, v),
    removeItem: (k: string) => storage.delete(k),
  })
})
afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})
describe('browser workspace', () => {
  it('an untouched tab never writes, even after another tab adds a saved design', async () => {
    const { store } = await load()
    const newer = '{"v":1,"slots":{},"seen":["a"]}'
    storage.set(key, newer)
    store.retry()
    expect(storage.get(key)).toBe(newer)
  })
  it('merges independent records and keeps a concurrent change intact', async () => {
    const { store, slotOf, setSlot } = await load()
    const base = store.get()
    const other = 'bank-fraud'
    const concurrent = { ...base, slots: { [other]: { ...slotOf(other), seed: 94 } } }
    storage.set(key, JSON.stringify(concurrent))
    setSlot(id, { seed: 42 })
    vi.advanceTimersByTime(260)
    const disk = JSON.parse(storage.get(key)!)
    expect(disk.slots[id].seed).toBe(42)
    expect(disk.slots[other].seed).toBe(94)
    disk.slots[id].seed = 10
    storage.set(key, JSON.stringify(disk))
    setSlot(id, { seed: 55 })
    vi.advanceTimersByTime(260)
    expect(JSON.parse(storage.get(key)!).slots[id].seed).toBe(10)
    expect(slotOf(id).seed).toBe(55)
  })
  it('restores every setting, with undo and saved history kept separate', async () => {
    const { restoreVersion, slotOf, setSlot, undo, startAgain, designCode } = await load()
    setSlot(id, {
      shape: 'day',
      seed: 43,
      requests: 6000,
      declared: ['owner'],
      evalSeed: 3,
      evalRuns: 2,
      evalScale: 2,
      terms: { adoption: 0.15 },
    })
    const original = snapshot(slotOf(id))
    const saved = {
      ...original,
      name: 'A',
      id: '1',
      facts: { okRate: 1, p95: 2, tech: 123, score: 42, breaksAt: 5 },
    }
    setSlot(id, { saved: [saved], done: ['outage'] })
    expect(decodeCode(designCode(id)).replay).toEqual(original)
    startAgain(id)
    expect(slotOf(id).seed).toBe(7)
    undo(id)
    expect(snapshot(slotOf(id))).toEqual(original)
    setSlot(id, { seed: 42, requests: 900, evalSeed: 6, declared: [], terms: {} })
    restoreVersion(id, saved)
    expect(snapshot(slotOf(id))).toEqual(original)
    undo(id)
    expect(slotOf(id)).toMatchObject({
      seed: 42,
      requests: 900,
      evalSeed: 6,
      declared: [],
      terms: {},
      saved: [saved],
      done: ['outage'],
    })
  })
  it('rejects invalid imports without changing the working design', async () => {
    const { openCode, store } = await load()
    const before = store.get()
    expect(openCode('00')).toBeNull()
    expect(openCode('{"format":"rush-hour-design","version":2,"design":{}}')).toBeNull()
    expect(store.get()).toBe(before)
  })
  it('retrying a failed write saves the in-memory version when space is available', async () => {
    const { store, setSlot } = await load()
    vi.spyOn(localStorage, 'setItem').mockImplementationOnce(() => {
      throw Error('Storage full')
    })
    setSlot(id, { seed: 91 })
    vi.advanceTimersByTime(260)
    expect(storage.size).toBe(0)
    store.retry()
    expect(JSON.parse(storage.get(key)!).slots[id].seed).toBe(91)
  })
  it('keeps a system made from a brief, with what the brief asked for', async () => {
    const { addMine, scenarioOf, slotOf, store } = await load()
    const asks = [{ id: 'R1', text: 'It must answer within 8 seconds.', page: 1, topic: 'speed' as const, must: true }]
    const own = addMine({ ...reading('Answer staff questions.').scenario, pattern: 'rag' }, { from: 'brief.pdf', asks }, ['guard'])!
    store.set({ theme: 'dark' })
    vi.advanceTimersByTime(260)
    vi.resetModules()
    const next = await load()
    expect(next.store.get().mine[own]).toMatchObject({ from: 'brief.pdf', asks })
    expect(next.slotOf(own).design.removed).toEqual(['guard'])
    expect(next.store.get().theme).toBe('dark')
    expect([scenarioOf(own)!.title, slotOf(own).design.scenario]).toEqual([next.scenarioOf(own)!.title, own])
  })
  it('says why when a system cannot be kept', async () => {
    const { addMine, store } = await load()
    const before = store.get().mine
    expect(addMine({ ...reading('').scenario, slo: { p95: -1, ok: 99 } })).toBeNull()
    expect(store.get().mine).toBe(before)
  })
  it('a deletion in one tab stays deleted when another tab saves something else', async () => {
    const { addMine, dropMine, setSlot, store } = await load()
    const own = addMine({ ...reading('').scenario, pattern: 'rag' })!
    vi.advanceTimersByTime(260)
    vi.resetModules()
    const other = await load()
    dropMine(own)
    vi.advanceTimersByTime(260)
    other.setSlot('bank-fraud', { seed: 94 })
    vi.advanceTimersByTime(260)
    setSlot(id, { seed: 42 })
    vi.advanceTimersByTime(260)
    const disk = JSON.parse(storage.get(key)!)
    expect(disk.mine[own]).toBeUndefined()
    expect(disk.gone[own]).toBeGreaterThan(0)
    expect([disk.slots['bank-fraud'].seed, disk.slots[id].seed]).toEqual([94, 42])
    expect(store.get().gone[own]).toBe(disk.gone[own])
  })
  it('takes in newer work from elsewhere, and keeps the history of what it did not touch', async () => {
    const { store, setSlot, slotOf, canUndo } = await load()
    setSlot(id, { seed: 42 })
    setSlot('bank-fraud', { seed: 43 })
    const at = Date.now() + 5000
    store.take({ 'bank-fraud': { at, slot: { ...slotOf('bank-fraud'), seed: 99, at } } })
    expect([slotOf(id).seed, slotOf('bank-fraud').seed]).toEqual([42, 99])
    expect([canUndo(id), canUndo('bank-fraud')]).toEqual([true, false])
    store.take({ [id]: { at: 1, slot: { ...slotOf(id), seed: 1, at: 1 } } })
    expect(slotOf(id).seed).toBe(42)
  })
  it('tells a linked copy what was cleared, and says nothing when there is none', async () => {
    const { store, setSlot } = await load()
    setSlot(id, { seed: 42 })
    vi.advanceTimersByTime(260)
    store.clear(true)
    expect(store.get()).toMatchObject({ slots: {}, gone: { [id]: expect.any(Number) } })
    expect(store.work()[id]).toMatchObject({ gone: true })
    store.clear()
    expect(store.get().gone).toEqual({})
    expect(storage.size).toBe(0)
  })
  it('keeps malformed browser data untouched for recovery', async () => {
    storage.set(key, '{broken')
    const { setSlot } = await load()
    setSlot(id, { seed: 24 })
    vi.advanceTimersByTime(260)
    expect(storage.get(key)).toBe('{broken')
  })
})

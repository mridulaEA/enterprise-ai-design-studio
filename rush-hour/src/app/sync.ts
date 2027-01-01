import { useSyncExternalStore } from 'react'
import { newest, pack, raw, same, unpack, unread, type Work } from './carry.ts'
import { store } from './store.ts'
import { framed } from './ui.tsx'

/**
 * Keeps work in step with one other place, so it can follow a person from one computer to the next. There is no server
 * behind this studio. The other place is a file the person owns, in a folder they already sync.
 */
export interface Link { kind: 'none' | 'file'; name: string; state: 'ok' | 'busy' | 'ask' | 'wrong'; at: number; says: string }
const NONE: Link = { kind: 'none', name: '', state: 'ok', at: 0, says: '' }
let link = NONE
const listeners = new Set<() => void>()
const set = (c: Partial<Link>) => { link = { ...link, ...c }; for (const l of listeners) l() }
export const useLink = () => useSyncExternalStore((l) => { listeners.add(l); return () => { listeners.delete(l) } }, () => link)

/** Another place to keep work. `theirs` is what was there when we last looked. */
interface Place { read: () => Promise<Work>; /** False when something else wrote to it in the same moment. */ write: (all: Work) => Promise<boolean> }
let place: Place | null = null, going = false, again = false, timer: ReturnType<typeof setTimeout> | undefined, stopWatching: (() => void) | undefined
/** One exchange: read what is there, keep the newer copy of everything, and write back what the other side lacks. */
async function round(): Promise<void> {
  if (!place) return
  if (going) { again = true; return }
  going = true
  const mine = place
  try {
    const theirs = await mine.read()
    if (place !== mine) return
    if (!same(newest(store.work(), theirs), store.work())) store.take(theirs)
    const all = newest(store.work(), theirs)
    if (!same(all, theirs)) { set({ state: 'busy' }); if (!(await mine.write(all))) again = true }
    if (place === mine) set({ state: 'ok', at: Date.now(), says: '' })
  } catch (e) { if (place === mine) set({ state: 'wrong', says: e instanceof Error && e.name === 'Says' ? e.message : 'It could not be reached just now. Your work is safe in this browser, and it will try again.' }) } finally { going = false; if (again) { again = false; void round() } }
}
const says = (message: string) => Object.assign(new Error(message), { name: 'Says' })
const soon = () => { clearTimeout(timer); timer = setTimeout(() => void round(), 1500) }
const back = () => { if (document.visibilityState === 'visible') void round() }
function begin(p: Place, name: string) {
  halt(); place = p; set({ kind: 'file', name, state: 'busy', says: '' })
  stopWatching = store.watch(soon); document.addEventListener('visibilitychange', back)
  return round()
}
function halt() { place = null; clearTimeout(timer); stopWatching?.(); stopWatching = undefined; document.removeEventListener('visibilitychange', back) }

/* --------------------------------- A file --------------------------------- */
type Ask = { mode: 'readwrite' }
interface Handle { name: string; getFile(): Promise<File>; createWritable(): Promise<{ write(t: string): Promise<void>; close(): Promise<void> }>; queryPermission(o: Ask): Promise<PermissionState>; requestPermission(o: Ask): Promise<PermissionState> }
const pickers = globalThis as { showSaveFilePicker?: (o: object) => Promise<Handle>; showOpenFilePicker?: (o: object) => Promise<Handle[]> }
/** Chrome and Edge on a computer can keep a file open for a page. Other browsers cannot yet. */
export const canLink = !framed && !!pickers.showSaveFilePicker && !!pickers.showOpenFilePicker
const KINDS = { types: [{ description: 'Rush Hour work', accept: { 'application/json': ['.json'] } }] }
/** A file handle survives a restart only in this kind of storage. */
const box = <T,>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>) => new Promise<T>((ok, no) => {
  const o = indexedDB.open('rush-hour', 1)
  o.onupgradeneeded = () => { o.result.createObjectStore('links') }
  o.onerror = () => no(o.error ?? new Error('closed'))
  o.onsuccess = () => { try { const r = f(o.result.transaction('links', mode).objectStore('links')); r.onsuccess = () => { ok(r.result); o.result.close() }; r.onerror = () => { no(r.error ?? new Error('failed')); o.result.close() } } catch (e) { no(e); o.result.close() } }
})
function filePlace(h: Handle): Place {
  let seen = -1, had: Work = {}, rest: Record<string, unknown> = {}
  const look = async () => { const f = await h.getFile(); if (f.lastModified !== seen) { const t = await f.text(), w = t.trim() ? unpack(t) : {}; if (!w) throw says(`${h.name} holds something else, so nothing was written to it. Choose another file.`); had = w; rest = unread(raw(t), w); seen = f.lastModified } return had }
  return { read: look, write: async (all) => {
    const text = pack(all, rest), s = await h.createWritable(); await s.write(text); await s.close()
    // A program that copies the folder may have put another version there in the same moment. Then it is read again, not assumed.
    const f = await h.getFile(), ours = (await f.text()) === text
    if (ours) { had = all; seen = f.lastModified } else seen = -1
    return ours
  } }
}
const turnedDown = (e: unknown) => e instanceof DOMException && e.name === 'AbortError'
export async function linkFile(how: 'new' | 'open'): Promise<void> {
  try {
    const h = how === 'new' ? await pickers.showSaveFilePicker!({ suggestedName: 'rush-hour-work.json', ...KINDS }) : (await pickers.showOpenFilePicker!(KINDS))[0]!
    if (how === 'open' && (await h.requestPermission({ mode: 'readwrite' })) !== 'granted') { set({ ...NONE, says: 'Without permission to write to that file, it cannot be kept in step. You can still open it below.' }); return }
    await box('readwrite', (s) => s.put(h, 'file')).catch(() => undefined)
    await begin(filePlace(h), h.name)
  } catch (e) { if (!turnedDown(e)) set({ ...NONE, says: 'That file could not be used. Try another folder.' }) }
}
let waiting: Handle | null = null
/** After a restart the browser wants to hear from the person again, and only a click counts. */
export async function carryOn(): Promise<void> { if (waiting && (await waiting.requestPermission({ mode: 'readwrite' })) === 'granted') { const h = waiting; waiting = null; await begin(filePlace(h), h.name) } }
export function unlink() { halt(); waiting = null; set(NONE); void box('readwrite', (s) => s.delete('file')).catch(() => undefined) }

/** Picks up where the last visit left off. */
export async function resume(): Promise<void> {
  if (!canLink) return
  const h = (await box('readonly', (s) => s.get('file') as IDBRequest<Handle | undefined>).catch(() => undefined)) ?? null
  if (!h) return
  if ((await h.queryPermission({ mode: 'readwrite' }).catch(() => 'denied')) === 'granted') await begin(filePlace(h), h.name)
  else { waiting = h; set({ kind: 'file', name: h.name, state: 'ask' }) }
}

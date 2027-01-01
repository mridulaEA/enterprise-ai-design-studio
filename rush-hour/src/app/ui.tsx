import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { TARGETS } from '../engine/exports.ts'
import type { Area, Cloud, Line, Target } from '../engine/types.ts'

export const LINES: Record<Line, string> = { request: 'Request', knowledge: 'Knowledge', action: 'Action', background: 'Background', control: 'Control' }
export const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ')

/* ------------------------------- Controls -------------------------------- */
export function Choice<T extends string>({ label, value, options, onChange, hide }: { label: string; value: T; options: readonly (readonly [T, string])[]; onChange: (v: T) => void; hide?: boolean }) {
  const name = useId()
  return <fieldset className="choice"><legend className={hide ? 'sr' : ''}>{label}</legend><div>{options.map(([v, text]) => <label key={v}><input type="radio" name={name} checked={v === value} onChange={() => onChange(v)} /><span>{text}</span></label>)}</div></fieldset>
}
export function Pick<T extends string>({ label, value, options, onChange, hide }: { label: string; value: T; options: readonly (readonly [T, string])[]; onChange: (v: T) => void; hide?: boolean }) {
  const id = useId()
  return <div className="pick"><label htmlFor={id} className={hide ? 'sr' : ''}>{label}</label><select id={id} value={value} onChange={(e) => onChange(e.target.value as T)}>{options.map(([v, text]) => <option key={v} value={v}>{text}</option>)}</select></div>
}
export function Slide({ label, value, min, max, step = 1, onChange, show, log, note, marks }: { label: string; value: number; min: number; max: number; step?: number; onChange: (v: number) => void; show: string; log?: boolean; note?: ReactNode; marks?: { at: number; text: string; kind?: string }[] }) {
  const id = useId()
  const to = (v: number) => (log ? Math.log(Math.max(min, v) / min) / Math.log(max / min) * 1000 : v)
  const from = (p: number) => (log ? +(min * (max / min) ** (p / 1000)).toPrecision(3) : p)
  const place = (v: number) => (log ? to(v) / 10 : ((v - min) / (max - min)) * 100)
  return <div className="slide"><label htmlFor={id}><span>{label}</span><output htmlFor={id}>{show}</output></label>
    <div className="rail" style={{ '--at': `${Math.min(100, Math.max(0, place(value)))}%` } as never}>{marks?.map((m) => m.at >= min && m.at <= max && <i key={m.text} className={m.kind} style={{ left: `${place(m.at)}%` }}><span>{m.text}</span></i>)}
      <input id={id} type="range" min={log ? 0 : min} max={log ? 1000 : max} step={log ? 1 : step} value={to(value)} aria-valuetext={show} onChange={(e) => onChange(from(Number(e.target.value)))} /></div>
    {note && <small>{note}</small>}</div>
}
export function Switch({ label, on, onChange, note, disabled }: { label: string; on: boolean; onChange: (v: boolean) => void; note?: ReactNode; disabled?: boolean }) {
  const id = useId()
  return <div className="switch"><input id={id} type="checkbox" role="switch" checked={on} disabled={disabled} onChange={(e) => onChange(e.target.checked)} /><label htmlFor={id}>{label}{note && <small>{note}</small>}</label></div>
}
export function Number_({ label, value, onChange, min = 0, max = 1e12, step = 1, unit }: { label: string; value: number; onChange: (v: number) => void; min?: number; max?: number; step?: number; unit?: string }) {
  const id = useId(); const [text, setText] = useState(String(value))
  useEffect(() => { setText((t) => (Number(t) === value ? t : String(value))) }, [value])
  return <div className="number"><label htmlFor={id}>{label}</label><span><input id={id} type="number" inputMode="decimal" min={min} max={max} step={step} value={text} onChange={(e) => { setText(e.target.value); const v = Number(e.target.value); if (e.target.value !== '' && Number.isFinite(v)) onChange(Math.min(max, Math.max(min, v))) }} onBlur={() => setText(String(value))} />{unit && <em>{unit}</em>}</span></div>
}
export function Tabs({ label, tabs, now, onPick }: { label: string; tabs: readonly { id: string; name: string; mark?: ReactNode }[]; now: string; onPick: (id: string) => void }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => { const el = ref.current?.querySelector<HTMLElement>('[aria-selected=true]'), box = ref.current; if (el && box) box.scrollTo({ left: el.offsetLeft - box.clientWidth / 2 + el.clientWidth / 2, behavior: 'smooth' }) }, [now])
  const move = (e: React.KeyboardEvent) => { const i = tabs.findIndex((t) => t.id === now), n = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : -1; if (e.key === 'ArrowLeft' && i === 0) return; const t = tabs[n]; if (t) { e.preventDefault(); onPick(t.id); requestAnimationFrame(() => ref.current?.querySelector<HTMLElement>('[aria-selected=true]')?.focus({ preventScroll: true })) } }
  return <div className="tabs" role="tablist" aria-label={label} ref={ref} onKeyDown={move}>{tabs.map((t) => <button key={t.id} role="tab" id={`tab-${t.id}`} aria-selected={t.id === now} aria-controls="panel" tabIndex={t.id === now ? 0 : -1} onClick={() => onPick(t.id)}>{t.name}{t.mark !== undefined && <b>{t.mark}</b>}</button>)}</div>
}
/** A button that opens the file chooser. Folders work on most computers, and on newer phones. */
export function FilePick({ children, accept, folder, onFiles }: { children: ReactNode; accept?: string; folder?: boolean; onFiles: (l: File[]) => void }) {
  return <label className="button file quiet">{children}<input type="file" ref={(el) => { el?.toggleAttribute('webkitdirectory', !!folder) }} accept={accept} onChange={(e) => { const l = Array.from(e.target.files ?? []); e.target.value = ''; if (l.length) onFiles(l) }} /></label>
}
export const canPickFolder = typeof HTMLInputElement !== 'undefined' && 'webkitdirectory' in HTMLInputElement.prototype
const AREAS: [Area, string][] = [['us', 'United States'], ['eu', 'Europe']], CLOUDS: [Cloud, string][] = [['aws', 'AWS'], ['azure', 'Azure'], ['gcp', 'Google Cloud']]
export function Platform({ target, area, base, onChange }: { target: Target; area: Area; base: Cloud; onChange: (t: Target, a: Area, b: Cloud) => void }) {
  return <div className="platform"><Choice label="Platform" value={target} options={Object.entries(TARGETS) as [Target, string][]} onChange={(t) => onChange(t, area, base)} />{target === 'hybrid' && <Pick label="Cloud half" value={base} options={CLOUDS} onChange={(b) => onChange(target, area, b)} />}<Pick label="Region" value={area} options={AREAS} onChange={(a) => onChange(target, a, base)} /></div>
}

/* -------------------------------- Showing -------------------------------- */
export type Service = 'good' | 'busy' | 'severe' | 'closed'
export const SERVICE: Record<Service, string> = { good: 'Good service', busy: 'Busy', severe: 'Severe delays', closed: 'Closed' }
export const Status = ({ is, children }: { is: Service; children?: ReactNode }) => <span className={`status ${is}`}>{children ?? SERVICE[is]}</span>
export function Table({ head, rows, wide, label }: { head: ReactNode[]; rows: ReactNode[][]; wide?: boolean; label: string }) {
  const words = head.map((h) => (typeof h === 'string' ? h : ''))
  return <div className={wide ? 'scroll' : ''}><table className={wide ? 'wide' : 'stack'} aria-label={label}><thead><tr>{head.map((h, i) => <th key={i} scope="col">{h}</th>)}</tr></thead><tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => (j === 0 ? <th key={j} scope="row">{c}</th> : <td key={j} data-l={words[j]}>{c}</td>))}</tr>)}</tbody></table></div>
}
export const Bar = ({ part, of = 1, kind, label }: { part: number; of?: number; kind?: string; label?: string }) => <span className={cx('bar', kind)} role={label ? 'img' : undefined} aria-label={label}><i style={{ width: `${Math.min(100, Math.max(0, (part / (of || 1)) * 100))}%` }} /></span>
export const Fact = ({ name, children, note }: { name: string; children: ReactNode; note?: ReactNode }) => <div className="fact"><dt>{name}</dt><dd>{children}{note && <small>{note}</small>}</dd></div>
export function Progress({ done, of, text }: { done: number; of: number; text: string }) { return <div className="progress" role="status"><span>{text}</span><progress value={done} max={of || 1} /></div> }

/* -------------------------------- Files ---------------------------------- */
type Data = string | Uint8Array<ArrayBuffer>
interface Saver { save(f: { filename: string; data: Data }): Promise<unknown> }
type Host = { use?(name: string): Promise<unknown> }
export const host = () => (globalThis as { claude?: Host }).claude
export const framed = (() => { try { return self !== top } catch { return true } })()
/** True inside a viewer that saves files and keeps work for the page. A company portal that only shows the page in a frame is not one. */
export const hosted = framed && typeof host()?.use === 'function'
/** A hosted frame saves only common kinds of file. The others travel in a zip. */
export const canSave = (name: string) => !hosted || /\.(txt|json|md|csv|zip|xlsx|svg|html)$/i.test(name)
/** Inside a hosted frame the viewer saves the file. Anywhere else the browser does. */
export function useSaver() {
  const [saver, setSaver] = useState<Saver | null>(null)
  useEffect(() => { let live = true; host()?.use?.('downloads').then((d) => { if (live && d) setSaver(d as Saver) }).catch(() => undefined); return () => { live = false } }, [])
  if (saver) return async (name: string, data: Data) => { await saver.save({ filename: name, data }) }
  if (hosted) return null
  return async (name: string, data: Data) => { const url = URL.createObjectURL(new Blob([data], { type: typeof data === 'string' ? 'text/plain;charset=utf-8' : 'application/zip' })); const a = document.createElement('a'); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000) }
}
export function Copy({ text, children = 'Copy' }: { text: string | (() => string); children?: string }) {
  const [said, setSaid] = useState('')
  useEffect(() => { if (!said) return; const t = setTimeout(() => setSaid(''), 1800); return () => clearTimeout(t) }, [said])
  return <button type="button" className="quiet" onClick={async () => { const t = typeof text === 'function' ? text() : text; try { await navigator.clipboard.writeText(t); setSaid('Copied') } catch { const a = document.createElement('textarea'); a.value = t; a.style.position = 'fixed'; a.style.opacity = '0'; document.body.append(a); a.select(); const ok = document.execCommand('copy'); a.remove(); setSaid(ok ? 'Copied' : 'Select the text and copy it') } }} aria-live="polite">{said || children}</button>
}
/** Runs a stepwise search a few milliseconds at a time, so the page never freezes. */
export function useSearch<P extends { done: number; of: number }, R>(key: string) {
  const [state, set] = useState<{ busy: boolean; done: number; of: number; result?: R }>({ busy: false, done: 0, of: 1 })
  const turn = useRef(0)
  // A result is valid only for the inputs that started its search.
  useLayoutEffect(() => {
    set({ busy:false,done:0,of:1 })
    return () => { turn.current++ }
  }, [key])
  const start = (g: Generator<P, R>) => {
    const mine = ++turn.current
    set({ busy: true, done: 0, of: 1 })
    const step = () => {
      if (mine !== turn.current) return
      const until = performance.now() + 24
      let last: P | undefined
      while (performance.now() < until) { const r = g.next(); if (r.done) { set({ busy: false, done: 1, of: 1, result: r.value }); return } last = r.value }
      if (last) set((s) => ({ ...s, done: last!.done, of: last!.of }))
      setTimeout(step, 0)
    }
    setTimeout(step, 30)
  }
  return { ...state, start, stop: () => { turn.current++; set((s) => ({ ...s, busy: false })) }, clear: () => { turn.current++; set({ busy: false, done: 0, of: 1 }) } }
}
export const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches

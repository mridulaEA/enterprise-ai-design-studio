import { useEffect, useRef, useState, type ReactNode } from 'react'
import { cx } from './ui.tsx'

export interface Series { name: string; kind: 'line' | 'area' | 'dots' | 'bars'; tone: string; points: [number, number][]; dash?: boolean }
export interface Axis { min?: number; max?: number; show: (v: number) => string; label: string; log?: boolean }
export interface Zone { from: number; to: number; text: string }
const ticks = (min: number, max: number, n: number): number[] => {
  if (!(max > min)) return [min]
  const raw = (max - min) / n, m = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 2.5, 5, 10].map((k) => k * m).find((s) => s >= raw) ?? raw
  const out: number[] = []
  for (let v = Math.ceil(min / step) * step; v <= max + step * 1e-6; v += step) out.push(+v.toPrecision(10))
  return out
}
const logTicks = (min: number, max: number) => { const out: number[] = []; for (let e = Math.floor(Math.log10(min)); e <= Math.ceil(Math.log10(max)); e++) for (const k of [1, 2, 5]) { const v = k * 10 ** e; if (v >= min * 0.999 && v <= max * 1.001) out.push(+v.toPrecision(6)) } return out.length > 7 ? out.filter((v) => /^[15]/.test(String(v).replace(/^0\.0*/, ''))) : out }

/** One chart for the whole studio: one scale each way, a legend when there is more than one thing, and the numbers in a table. */
export function Chart({ series, x, y, height = 220, label, goal, zones, at, children, table = true }: { series: Series[]; x: Axis; y: Axis; height?: number; label: string; goal?: { at: number; text: string; below?: boolean } | undefined; zones?: Zone[] | undefined; at?: number | undefined; children?: ReactNode; table?: boolean }) {
  const box = useRef<HTMLDivElement>(null), [w, setW] = useState(640), [hover, setHover] = useState<number | null>(null)
  useEffect(() => { const ro = new ResizeObserver((e) => setW(Math.max(240, Math.round(e[0]!.contentRect.width)))); if (box.current) ro.observe(box.current); return () => ro.disconnect() }, [])
  const xs = series.flatMap((s) => s.points.map((p) => p[0])), ys = series.flatMap((s) => s.points.map((p) => p[1])).filter(Number.isFinite)
  const x0 = x.min ?? Math.min(...xs), x1 = Math.max(x.max ?? Math.max(...xs), x0 + 1e-9), y0 = y.min ?? Math.min(0, ...ys), y1 = Math.max(y.max ?? Math.max(...ys, goal?.at ?? -Infinity) * 1.08, y0 + 1e-9)
  const yt = y.log ? logTicks(Math.max(1e-9, y0), y1) : ticks(y0, y1, height < 170 ? 3 : 4), L = Math.max(34, ...yt.map((t) => y.show(t).length * 7.4 + 12)), R = 14, T = zones?.length ? 26 : 14, B = 30
  const px = (v: number) => L + (x.log ? Math.log(v / x0) / Math.log(x1 / x0) : (v - x0) / (x1 - x0)) * (w - L - R), py = (v: number) => T + (1 - (y.log ? Math.log(Math.max(y0, v) / y0) / Math.log(y1 / y0) : (Math.min(y1, Math.max(y0, v)) - y0) / (y1 - y0))) * (height - T - B)
  const xt = (x.log ? logTicks(x0, x1) : ticks(x0, x1, Math.max(2, Math.floor(w / 110)))).filter((t) => px(t) <= w - R + 1)
  const all = [...new Set(xs)].sort((a, b) => a - b)
  const nearest = (cxp: number) => all.reduce((b, v) => (Math.abs(px(v) - cxp) < Math.abs(px(b) - cxp) ? v : b), all[0] ?? 0)
  const line = (p: [number, number][]) => p.filter((q) => Number.isFinite(q[1])).map((q, i) => `${i ? 'L' : 'M'}${px(q[0]).toFixed(1)} ${py(q[1]).toFixed(1)}`).join('')
  const bars = series.filter((s) => s.kind === 'bars'), slot = bars[0] ? ((w - L - R) / Math.max(1, bars[0].points.length)) * 0.78 : 0
  const shown = hover ?? undefined
  return <figure className="chart" ref={box}>
    {series.length > 1 && <ul className="legend">{series.map((s) => <li key={s.name}><i className={cx(s.kind, s.dash && 'dash')} style={{ '--t': s.tone } as never} />{s.name}</li>)}</ul>}
    <div className="plot"><svg width={w} height={height} role="img" aria-label={label} onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setHover(nearest(e.clientX - r.left)) }} onPointerLeave={() => setHover(null)}>
      {zones?.map((z) => <g key={z.text + z.from} className="zone"><rect x={px(z.from)} y={T} width={Math.max(2, px(z.to) - px(z.from))} height={height - T - B} /><text x={Math.min(px(z.from), w - R - z.text.length * 7)} y={T - 8}>{z.text}</text></g>)}
      {yt.map((t) => <g key={t} className="grid"><line x1={L} x2={w - R} y1={py(t)} y2={py(t)} /><text x={L - 8} y={py(t) + 4} textAnchor="end">{y.show(t)}</text></g>)}
      {xt.map((t) => <text key={t} className="tick" x={px(t)} y={height - 9} textAnchor={px(t) > w - 30 ? 'end' : px(t) < L + 14 ? 'start' : 'middle'}>{x.show(t)}</text>)}
      {series.map((s) => s.kind === 'bars' ? <g key={s.name}>{s.points.map(([a, b]) => <rect key={a} x={px(a) - slot / 2} y={Math.min(py(b), py(0))} width={slot} height={Math.max(0.5, Math.abs(py(0) - py(b)))} rx={Math.min(3, slot / 3)} fill={s.tone} opacity={shown !== undefined && shown !== a ? 0.55 : 1} />)}</g>
        : s.kind === 'dots' ? <g key={s.name}>{s.points.map(([a, b], i) => <circle key={i} cx={px(a)} cy={py(b)} r={5} fill={s.tone} stroke="var(--bg)" strokeWidth={2} />)}</g>
          : <g key={s.name}>{s.kind === 'area' && s.points.length > 1 && <path d={`${line(s.points)}L${px(s.points[s.points.length - 1]![0])} ${py(Math.max(0, y0))}L${px(s.points[0]![0])} ${py(Math.max(0, y0))}Z`} fill={s.tone} opacity={0.16} />}<path d={line(s.points)} fill="none" stroke={s.tone} strokeWidth={2.5} strokeLinejoin="round" strokeDasharray={s.dash ? '5 5' : undefined} /></g>)}
      {goal && <g className="goal"><line x1={L} x2={w - R} y1={py(goal.at)} y2={py(goal.at)} /><text x={w - R} y={py(goal.at) + (goal.below ? 16 : -6)} textAnchor="end">{goal.text}</text></g>}
      {at !== undefined && <line className="head" x1={px(at)} x2={px(at)} y1={T} y2={height - B} />}
      {shown !== undefined && <g className="cross"><line x1={px(shown)} x2={px(shown)} y1={T} y2={height - B} />{series.filter((s) => s.kind !== 'bars').map((s) => { const q = s.points.find((p) => p[0] === shown); return q && Number.isFinite(q[1]) ? <circle key={s.name} cx={px(q[0])} cy={py(q[1])} r={4.5} fill={s.tone} stroke="var(--bg)" strokeWidth={2} /> : null })}</g>}
    </svg>
      {shown !== undefined && <div className="tip" style={{ left: `${Math.min(w - 190, Math.max(0, px(shown) + (px(shown) > w / 2 ? -184 : 14)))}px` }}><b>{x.show(shown)}</b>{series.map((s) => { const q = s.points.find((p) => p[0] === shown); return q ? <span key={s.name}><i style={{ background: s.tone }} />{s.name}<em>{y.show(q[1])}</em></span> : null })}</div>}
    </div>
    {children}
    {table && <details className="asTable"><summary>Show the numbers</summary><div className="scroll"><table className="wide" aria-label={label}><thead><tr><th scope="col">{x.label}</th>{series.map((s) => <th key={s.name} scope="col">{s.name}</th>)}</tr></thead><tbody>{all.filter((_, i) => all.length <= 40 || i % Math.ceil(all.length / 40) === 0).map((v) => <tr key={v}><th scope="row">{x.show(v)}</th>{series.map((s) => { const q = s.points.find((p) => p[0] === v); return <td key={s.name}>{q ? y.show(q[1]) : ''}</td> })}</tr>)}</tbody></table></div></details>}
  </figure>
}
/** Rows with bars: for comparing a few named things. */
export function Rows({ items, show, label, tone = 'var(--request)' }: { items: { name: ReactNode; value: number; note?: ReactNode; tone?: string; on?: boolean }[]; show: (v: number) => string; label: string; tone?: string }) {
  const top = Math.max(1e-9, ...items.map((i) => Math.abs(i.value)))
  return <ul className="rows" aria-label={label}>{items.map((i, n) => <li key={n} className={i.on ? 'on' : ''}><span>{i.name}</span><b>{show(i.value)}</b><i><u style={{ width: `${(Math.abs(i.value) / top) * 100}%`, background: i.tone ?? tone }} /></i>{i.note && <small>{i.note}</small>}</li>)}</ul>
}
/** How far the answer moves when one guess is wrong, both ways from the middle. */
export function Swings({ items, mid, show }: { items: { what: string; low: number; high: number; from: string; to: string }[]; mid: number; show: (v: number) => string }) {
  const lo = Math.min(mid, ...items.flatMap((i) => [i.low, i.high])), hi = Math.max(mid, ...items.flatMap((i) => [i.low, i.high])), at = (v: number) => ((v - lo) / (hi - lo || 1)) * 100
  return <ul className="swings" style={{ '--mid': `${at(mid)}%` } as never}>{items.map((i) => { const a = Math.min(i.low, i.high), b = Math.max(i.low, i.high); return <li key={i.what}><b>{i.what}</b><span><i className="down" style={{ left: `${at(a)}%`, width: `${at(mid) - at(a)}%` }} /><i className="up" style={{ left: `${at(mid)}%`, width: `${at(b) - at(mid)}%` }} /></span><small>{i.from}: {show(i.low)}</small><small>{i.to}: {show(i.high)}</small></li> })}</ul>
}
/** A score, the range it is likely to sit in, and the line it has to cross. */
export function Interval({ low, high, score, target, kind, floor }: { low: number; high: number; score: number; target: number; kind: string; floor: number }) {
  const at = (v: number) => `${Math.min(100, Math.max(0, ((v - floor) / (100 - floor)) * 100))}%`
  return <span className={cx('interval', kind)} role="img" aria-label={`Score ${score.toFixed(1)}%, likely between ${low.toFixed(1)}% and ${high.toFixed(1)}%, target ${target}%`}><i className="span" style={{ left: at(low), right: `calc(100% - ${at(high)})` }} /><i className="dot" style={{ left: at(score) }} /><i className="mark" style={{ left: at(target) }} /></span>
}

import { useEffect, useMemo, useRef, type KeyboardEvent } from 'react'
import { fmt, pct, type Assessment, type Use } from '../engine/model.ts'
import type { Moment, Run } from '../engine/simulate.ts'
import type { Pattern, Scenario } from '../engine/types.ts'
import { frame, geometry, label as place, length, signs, type Box, type Geo } from './mapgeo.ts'
import { cx, LINES, SERVICE, Status, still, type Service } from './ui.tsx'

export interface Load { share: number; is: Service; queue: number; words: string }
/** How each station is doing: from one moment of a run when there is one, or from the estimate. */
export function loads(p: Pattern, a: Assessment, moment?: Moment, run?: Run): Record<string, Load> {
  const out: Record<string, Load> = {}
  const top = new Map<string, Use>()
  for (const u of a.uses) if (!top.has(u.part)) top.set(u.part, u)
  for (const id of Object.keys(p.parts)) {
    if (!a.parts.has(id)) { out[id] = { share: 0, is: 'closed', queue: 0, words: 'Taken out of this design' }; continue }
    const u = top.get(id), down = moment && run?.faults.find((f) => f.part === id && moment.t / run.seconds >= f.from && moment.t / run.seconds < f.to)
    const busy = moment?.busy[id], queue = moment?.queue[id] ?? 0
    const share = Math.max(u?.share ?? 0, moment && busy !== undefined && queue > 2 ? 1 + Math.min(1, queue / 40) : 0)
    const is: Service = down?.kind === 'down' ? 'closed' : down || share > 1 ? 'severe' : share > 0.72 ? 'busy' : 'good'
    out[id] = { share, is, queue, words: down ? { down: 'Stopped answering', slow: 'Running slowly', errors: 'Returning errors', limit: 'Its allowance was cut' }[down.kind] : queue > 2 ? `${fmt(queue)} waiting` : u ? `${pct(u.share)} of its limit` : 'No limit to reach' }
  }
  return out
}
/** A product name short enough to sit under a station. */
const short = (t: string) => { const s = t.replace(/^(Amazon|Azure|Google Cloud|Microsoft|AWS) /, '').replace(/ on (ECS on Fargate|Container Apps|Cloud Run|Kubernetes|Bedrock|Microsoft Foundry|Vertex AI).*$/, '').replace(/,.*$/, '').replace(/ with .*$/, ''); return s.length > 21 ? `${s.slice(0, 19).trim()}…` : s }
const wrap = (text: string, most: number) => { const out: string[] = []; for (const word of text.split(' ')) { const last = out[out.length - 1]; if (last && (last + ' ' + word).length <= most) out[out.length - 1] = `${last} ${word}`; else out.push(word) } return out.length > 2 ? [out[0]!, out.slice(1).join(' ')] : out }

export interface MapProps {
  pattern: Pattern; scenario: Scenario; a?: Assessment; load?: Record<string, Load>
  pick?: string | undefined; onPick?: (id: string) => void
  /** Story steps show only some parts, and mark some of them. */
  show?: ReadonlySet<string>; focus?: ReadonlySet<string>; hurt?: ReadonlySet<string>
  run?: Run | undefined; moving?: boolean; busy?: number; products?: boolean; label?: string; bare?: boolean
}
export function TransitMap({ pattern, scenario, a, load, pick, onPick, show, focus, hurt, run, moving = true, busy = 1, products, label, bare }: MapProps) {
  const geo = geometry(pattern), box = useRef<SVGGElement>(null)
  const on = (id: string) => !show || show.has(id)
  useTrains(box, geo, pattern, run, moving && !still(), busy, show)
  const open = useMemo(() => (show ? geo.joins(show) : undefined), [geo, show])
  const names = useMemo(() => new Map(Object.entries(pattern.parts).map(([id, part]) => {
    const side = geo.side[id]!, name = a?.parts.get(id)?.name ?? scenario.names?.[id] ?? (part.kind === 'external' && scenario.systems[0] ? scenario.systems[0] : part.name)
    const made = products && !['channel', 'approval', 'external', 'policy'].includes(part.kind) ? a?.parts.get(id)?.product.name : undefined, product = made && short(made).toLowerCase() !== name.toLowerCase() ? short(made) : undefined
    const lines = wrap(name, side === 'below' || side === 'above' ? 15 : side === 'corner' ? 18 : 22)
    return [id, { name, lines, product, ...place(geo, id, lines, product) }]
  })), [geo, pattern, scenario, a, products])
  const boards = useMemo(() => signs(pattern, geo, [...names.values()].map((n) => n.box)), [geo, pattern, names])
  const view = frame(geo, [...[...names.values()].map((n) => n.box), ...boards.map((s): Box => [s.x, s.y, s.x + s.w, s.y + 24])])
  const key = (id: string) => (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick?.(id) } }
  return <svg className={cx('map', bare && 'bare')} viewBox={`${view[0]} ${view[1]} ${view[2] - view[0]} ${view[3] - view[1]}`} role={onPick ? 'group' : 'img'} aria-label={label ?? `Map of ${scenario.title}`}>
    <g className="lines">{geo.tracks.map((t, i) => <path key={i} d={t.d} className={cx(t.line, open && !open.has(i) && 'off')} />)}</g>
    <g className="names" aria-hidden="true">{boards.filter((s) => on(s.id)).map((s) => <g key={s.line} className={s.line} transform={`translate(${s.x} ${s.y})`}><rect width={s.w} height={24} rx={5} /><text x={s.w / 2} y={17} textAnchor="middle">{s.text}</text></g>)}</g>
    <g ref={box} className="trains" aria-hidden="true" />
    <g className="stations">{Object.entries(pattern.parts).map(([id, part]) => {
      const [x, y] = geo.at[id]!, l = load?.[id], hub = geo.hubs.has(id), { name, lines, product, x: tx, y: ty, anchor } = names.get(id)!
      const r = hub ? 13 : 9.5, ring = l && (l.is === 'busy' || l.is === 'severe') ? l.is : hurt?.has(id) ? 'severe' : undefined
      const turn = 2 * Math.PI * (r + 6.5)
      return <g key={id} className={cx('station', part.line, !on(id) && 'off', l?.is === 'closed' && 'closed', pick === id && 'picked', focus?.has(id) && 'new', ring)} {...(onPick ? { role: 'button', tabIndex: on(id) ? 0 : -1, 'aria-pressed': pick === id, 'aria-label': `${name}. ${l ? `${SERVICE[l.is]}. ${l.words}` : LINES[part.line] + ' line'}`, onClick: () => onPick(id), onKeyDown: key(id) } : {})}>
        {onPick && <rect className="hit" x={x - 30} y={y - 26} width={60} height={52} rx={12} />}
        {pick === id && <circle className="halo" cx={x} cy={y} r={r + 13} />}
        {ring && <><circle className="ringbed" cx={x} cy={y} r={r + 6.5} /><circle className="ring" cx={x} cy={y} r={r + 6.5} strokeDasharray={`${turn * Math.min(1, l?.share ?? 1)} ${turn}`} transform={`rotate(-90 ${x} ${y})`} /></>}
        <circle className="stop" cx={x} cy={y} r={r} />
        {l?.is === 'closed' && <path className="cross" d={`M${x - 5} ${y - 5}l10 10m0-10l-10 10`} />}
        {l && l.queue > 1 && <g className="crowd">{Array.from({ length: Math.min(21, Math.ceil(l.queue / 2)) }, (_, i) => <circle key={i} cx={x + r + 9 + (i % 7) * 6} cy={y - 14 - Math.floor(i / 7) * 6} r={2.1} />)}</g>}
        <text x={tx} y={ty} textAnchor={anchor}>{lines.map((t, i) => <tspan key={i} x={tx} dy={i ? 17 : 0}>{t}</tspan>)}{product && <tspan className="product" x={tx} dy={16}>{product}</tspan>}</text>
      </g>
    })}</g>
  </svg>
}

/** Trains follow the routes of real requests from the run. A failed one turns red and stops where it failed. */
function useTrains(box: React.RefObject<SVGGElement | null>, geo: Geo, p: Pattern, run: Run | undefined, moving: boolean, busy: number, show?: ReadonlySet<string>) {
  const routes = useMemo(() => {
    const start = Object.keys(p.parts)[0]!
    return (run?.traces ?? []).slice(0, 120).map((t) => {
      const stops = [start]
      for (const s of t.spans) if (s.part in p.parts && stops[stops.length - 1] !== s.part && stops.length < 16) { stops.push(s.part); if (!s.ok && t.outcome !== 'ok' && Math.abs(s.at + s.took - t.took) < 0.4) break }
      const pts = geo.route(stops)
      return { pts, len: length(pts), bad: t.outcome !== 'ok' }
    }).filter((r) => r.len > 10)
  }, [run, geo, p])
  const shown = show ? [...show].join() : ''
  useEffect(() => {
    const g = box.current
    if (!g || !moving || !routes.length) return
    const N = Math.round(Math.min(26, 5 + Math.sqrt(busy) * 5)), NS = 'http://www.w3.org/2000/svg'
    const trains = Array.from({ length: N }, (_, i) => { const el = document.createElementNS(NS, 'circle'); el.setAttribute('r', '5'); g.append(el); return { el, route: routes[(i * 7) % routes.length]!, at: ((i * 137) % 900) - 120, speed: 150 + ((i * 53) % 90) } })
    let next = N, last = performance.now(), frame = 0, seen = true
    const eye = new IntersectionObserver((e) => { seen = e[0]!.isIntersecting; last = performance.now() }); eye.observe(g.ownerSVGElement!)
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick)
      if (!seen) return
      const dt = Math.min(60, now - last) / 1000; last = now
      for (const t of trains) {
        t.at += t.speed * dt
        const end = t.route.len
        if (t.at > end + (t.route.bad ? 90 : 0)) { t.route = routes[(next++ * 7) % routes.length]!; t.at = -((next * 37) % 120); t.el.setAttribute('class', ''); continue }
        if (t.at < 0) { t.el.style.opacity = '0'; continue }
        let left = Math.min(t.at, end), x = t.route.pts[0]![0], y = t.route.pts[0]![1]
        for (let i = 1; i < t.route.pts.length; i++) { const a = t.route.pts[i - 1]!, b = t.route.pts[i]!, d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (left <= d) { const k = d ? left / d : 0; x = a[0] + (b[0] - a[0]) * k; y = a[1] + (b[1] - a[1]) * k; break } left -= d; x = b[0]; y = b[1] }
        t.el.setAttribute('cx', x.toFixed(1)); t.el.setAttribute('cy', y.toFixed(1))
        t.el.style.opacity = t.at > end ? String(Math.max(0, 1 - (t.at - end) / 90)) : t.at > end - 24 && !t.route.bad ? String(Math.max(0, (end - t.at) / 24)) : '1'
        if (t.route.bad && t.at > end * 0.97) t.el.setAttribute('class', 'bad')
      }
    }
    frame = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(frame); eye.disconnect(); for (const t of trains) t.el.remove() }
  }, [box, routes, moving, busy, shown])
}

/** The same system as a list, line by line. It is the map for small screens and for screen readers. */
export function LineList({ pattern, scenario, a, load, pick, onPick, show }: MapProps) {
  const ids = Object.keys(pattern.parts).filter((i) => !show || show.has(i))
  const order = (['request', 'knowledge', 'action', 'background', 'control'] as const).map((line) => [line, ids.filter((i) => pattern.parts[i]!.line === line).sort((x, y) => pattern.parts[x]!.at[0] - pattern.parts[y]!.at[0])] as const).filter(([, l]) => l.length)
  return <div className="linelist">{order.map(([line, list]) => <section key={line} className={line}><h3>{LINES[line]} line</h3><ol>{list.map((id) => { const part = a?.parts.get(id), l = load?.[id]; const body = <><b>{part?.name ?? scenario.names?.[id] ?? pattern.parts[id]!.name}</b><small>{part?.product.name ?? 'Taken out'}</small>{l && <span>{l.is === 'good' ? l.words : <Status is={l.is}>{l.is === 'closed' ? SERVICE.closed : l.words}</Status>}</span>}</>; return <li key={id} className={cx(l?.is === 'closed' && 'closed')}>{onPick ? <button type="button" aria-pressed={pick === id} onClick={() => onPick(id)}>{body}</button> : <div>{body}</div>}</li> })}</ol></section>)}</div>
}

import type { Call, Line, Pattern } from '../engine/types.ts'

/** Turns a pattern into a transit map: each line runs through its stations, bends at 45°, and joins the others where one part calls another. */
export type Pt = [number, number]
export interface Track { line: Line; from: string; to: string; pts: Pt[]; d: string; join: boolean }
export interface Geo { w: number; h: number; at: Record<string, Pt>; tracks: Track[]; hubs: Set<string>; side: Record<string, 'below' | 'above' | 'left' | 'right' | 'corner'>; route: (stops: string[]) => Pt[]; joins: (ids: ReadonlySet<string>) => Set<number> }
/** A rectangle: left, top, right, bottom. */
export type Box = [number, number, number, number]
export interface Sign { line: Line; id: string; x: number; y: number; w: number; text: string }
export const X = 116, Y = 66
const PAD = { l: 84, r: 156, t: 62, b: 66 }
const LINES: Line[] = ['background', 'control', 'knowledge', 'action', 'request']
const far = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1])

/** Straight, then 45°, then straight. `late` keeps the bend at the far end, so a branch flows into the line it joins. */
function bend(a: Pt, b: Pt, late = false): Pt[] {
  const dx = b[0] - a[0], dy = b[1] - a[1], ax = Math.abs(dx), ay = Math.abs(dy), sx = Math.sign(dx), sy = Math.sign(dy)
  if (ax < 1 || ay < 1) return [a, b]
  if (ax >= ay) { const s = late ? 0 : (ax - ay) / 2; return [a, [a[0] + sx * s, a[1]], [a[0] + sx * (s + ay), b[1]], b] }
  const s = late ? ay - ax : (ay - ax) / 2
  return [a, [a[0], a[1] + sy * s], [b[0], a[1] + sy * (s + ax)], b]
}
export function rounded(pts: Pt[], r = 20): string {
  const p = pts.filter((q, i) => i === 0 || far(q, pts[i - 1]!) > 0.5)
  let d = `M${p[0]![0]} ${p[0]![1]}`
  for (let i = 1; i < p.length - 1; i++) {
    const a = p[i - 1]!, b = p[i]!, c = p[i + 1]!, k = Math.min(r, far(a, b) / 2, far(b, c) / 2)
    const at = (q: Pt, t: number): Pt => [b[0] + ((q[0] - b[0]) / far(b, q)) * t, b[1] + ((q[1] - b[1]) / far(b, q)) * t]
    const u = at(a, k), v = at(c, k)
    d += `L${u[0].toFixed(1)} ${u[1].toFixed(1)}Q${b[0]} ${b[1]} ${v[0].toFixed(1)} ${v[1].toFixed(1)}`
  }
  const z = p[p.length - 1]!
  return `${d}L${z[0]} ${z[1]}`
}
/** Who calls each part, most often first. */
function callers(p: Pattern): Map<string, string[]> {
  const out = new Map<string, string[]>(), start = Object.keys(p.parts)[0]!
  const walk = (calls: Call[], from: string) => { for (const c of calls) { const known = c.to in p.parts; if (known && c.to !== from) out.set(c.to, [...(out.get(c.to) ?? []), from]); if (c.inside) walk(c.inside, known ? c.to : from) } }
  walk(p.plan, start)
  return out
}
const NAMES: Record<Line, string> = { request: 'Request', knowledge: 'Knowledge', action: 'Action', background: 'Background', control: 'Control' }
/** Points every few pixels along every line, for checking what would sit on top of one. */
const sample = (tracks: Track[]): Pt[] => tracks.flatMap((t) => t.pts.slice(1).flatMap((q, i) => { const a = t.pts[i]!, n = Math.ceil(far(a, q) / 6); return Array.from({ length: n + 1 }, (_, k): Pt => [a[0] + ((q[0] - a[0]) * k) / (n || 1), a[1] + ((q[1] - a[1]) * k) / (n || 1)]) }))
const radius = (geo: Geo, id: string) => (geo.hubs.has(id) ? 13 : 9.5)
/** Where a station's name starts, and the room it takes. */
export function label(geo: Geo, id: string, lines: string[], product?: string): { x: number; y: number; anchor: 'start' | 'middle' | 'end'; box: Box } {
  const [x, y] = geo.at[id]!, r = radius(geo, id), side = geo.side[id]!, more = (lines.length - 1) * 17 + (product ? 16 : 0)
  const at = side === 'corner' ? x - 13 : side === 'left' ? x - r - 12 : side === 'right' ? x + r + 12 : x, first = side === 'corner' ? y - r - 9 - more : side === 'above' ? y - r - 12 - more : side === 'below' ? y + r + 21 : y + r + 17
  const wide = Math.max(...lines.map((t) => t.length * 7.8), (product?.length ?? 0) * 6.3), anchor = side === 'left' || side === 'corner' ? 'end' : side === 'right' ? 'start' : 'middle', left = anchor === 'end' ? at - wide : anchor === 'start' ? at : at - wide / 2
  return { x: at, y: first, anchor, box: [left, first - 13, left + wide, first + more + 5] }
}
/** Each line's name sits beside one of its stations, or on a long stretch of the line, in the first place where nothing else is. */
export function signs(p: Pattern, geo: Geo, names: Box[]): Sign[] {
  const { at, tracks, w: width } = geo, dots = tracks.map((t) => ({ line: t.line, pts: sample([t]) })), out: Sign[] = []
  const meets = (a: Box, b: Box, gap: number) => a[0] < b[2] + gap && a[2] > b[0] - gap && a[1] < b[3] + gap && a[3] > b[1] - gap
  for (const line of LINES) {
    const mine = Object.keys(p.parts).filter((i) => p.parts[i]!.line === line).sort((a, b) => at[b]![0] - at[a]![0])
    if (!mine.length) continue
    const text = NAMES[line], w = Math.round(text.length * 8.2 + 18), back = [...mine].reverse()
    const wrong = (x: number, y: number, on?: Line) => {
      const box: Box = [x, y, x + w, y + 24]
      return (x < 2 || x + w > width - 2 ? 100 : 0) + names.filter((n) => meets(box, n, 3)).length * 30 + out.filter((s) => meets(box, [s.x, s.y, s.x + s.w, s.y + 24], 4)).length * 40
        + dots.reduce((n, t) => n + (t.line === on ? 0 : t.pts.filter(([a, b]) => a > x - 7 && a < x + w + 5 && b > y - 5 && b < y + 29).length), 0)
    }
    const beside = (ids: string[], dx: number, dy: number) => ids.map((id) => ({ id, x: at[id]![0] + dx, y: at[id]![1] + dy, on: undefined as Line | undefined }))
    // A stretch has to be long enough to show some line on both sides of the sign.
    const along = tracks.filter((t) => t.line === line).flatMap((t) => t.pts.slice(1).flatMap((b, i) => { const a = t.pts[i]!; return Math.abs(a[1] - b[1]) < 1 && Math.abs(a[0] - b[0]) > w + 48 ? [{ id: t.to, x: (a[0] + b[0] - w) / 2, y: a[1] - 12, on: line as Line | undefined }] : [] }))
    const spots = [...beside(mine, 22, -12), ...beside(back, -22 - w, -12), ...beside(mine, -w / 2, 56), ...beside(mine, -w / 2, -42), ...along, ...beside(mine, -w / 2, 72), ...beside(mine, -w / 2, -58)]
    const best = spots.map((s) => ({ s, bad: wrong(s.x, s.y, s.on) })).reduce((a, b) => (b.bad < a.bad ? b : a)).s
    out.push({ line, text, w, id: best.id, x: best.x, y: best.y })
  }
  return out
}
/** The whole drawing, grown where a name or a sign needs more room than the margin gives. */
export const frame = (geo: Geo, boxes: Box[]): Box => boxes.reduce<Box>((f, b) => [Math.min(f[0], b[0] - 4), Math.min(f[1], b[1] - 4), Math.max(f[2], b[2] + 4), Math.max(f[3], b[3] + 6)], [0, 0, geo.w, geo.h])
const memo = new WeakMap<Pattern, Geo>()
export function geometry(p: Pattern): Geo {
  const had = memo.get(p)
  if (had) return had
  const ids = Object.keys(p.parts), cols = ids.map((i) => p.parts[i]!.at[0]), rows = ids.map((i) => p.parts[i]!.at[1])
  const c0 = Math.min(...cols), r0 = Math.min(...rows)
  const at: Record<string, Pt> = {}
  for (const i of ids) at[i] = [Math.round(PAD.l + (p.parts[i]!.at[0] - c0) * X), Math.round(PAD.t + (p.parts[i]!.at[1] - r0) * Y)]
  const w = PAD.l + PAD.r + (Math.max(...cols) - c0) * X, h = PAD.t + PAD.b + (Math.max(...rows) - r0) * Y
  const tracks: Track[] = [], calls = callers(p), on = (i: string) => p.parts[i]!.line
  const add = (line: Line, from: string, to: string, join: boolean) => { const pts = bend(at[from]!, at[to]!, join); tracks.push({ line, from, to, pts, d: rounded(pts), join }) }
  for (const line of LINES) {
    const mine = ids.filter((i) => on(i) === line)
    if (!mine.length) continue
    // Join each station to its nearest neighbour already on the line. Side by side is nearer than above and below.
    const cost = (a: Pt, b: Pt) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) * 1.7
    const others = ids.filter((i) => on(i) !== line)
    const votes = new Map<string, number>()
    for (const i of mine) for (const c of calls.get(i) ?? []) if (on(c) !== line) votes.set(c, (votes.get(c) ?? 0) + 1)
    const hub = p.hubs?.[line] ?? [...votes].sort((a, b) => b[1] - a[1])[0]?.[0] ?? (line === 'request' ? undefined : others.sort((a, b) => cost(at[a]!, at[mine[0]!]!) - cost(at[b]!, at[mine[0]!]!))[0])
    const first = hub ? [...mine].sort((a, b) => cost(at[a]!, at[hub]!) - cost(at[b]!, at[hub]!) || at[b]![0] - at[a]![0])[0]! : [...mine].sort((a, b) => at[a]![0] - at[b]![0])[0]!
    if (hub && line !== 'request') add(line, hub, first, true)
    const done = [first], left = mine.filter((i) => i !== first)
    while (left.length) {
      let best: [string, string, number] | undefined
      for (const a of done) for (const b of left) { const k = cost(at[a]!, at[b]!); if (!best || k < best[2]) best = [a, b, k] }
      add(line, best![0], best![1], false)
      done.push(best![1]); left.splice(left.indexOf(best![1]), 1)
    }
  }
  for (const t of p.tracks ?? []) add(t.line, t.from, t.to, false)
  const ends = new Map<string, number>()
  for (const t of tracks) if (t.join) ends.set(t.from, (ends.get(t.from) ?? 0) + 1)
  const hubs = new Set(ends.keys())
  // A name goes where no line runs under it. Below is the habit; the other places are tried in turn.
  const side: Geo['side'] = {}, dots = sample(tracks)
  const boxes: Record<Geo['side'][string], (x: number, y: number, r: number) => [number, number, number, number]> = {
    below: (x, y, r) => [x - 54, y + r + 5, x + 54, y + r + 42], above: (x, y, r) => [x - 54, y - r - 44, x + 54, y - r - 6], corner: (x, y, r) => [x - 126, y - r - 42, x - 13, y - r - 4], right: (x, y, r) => [x + r + 8, y + 4, x + r + 130, y + r + 34], left: (x, y, r) => [x - r - 130, y + 4, x - r - 8, y + r + 34],
  }
  for (const i of ids) {
    const [x, y] = at[i]!, r = hubs.has(i) ? 13 : 9.5, near = dots.filter((q) => Math.abs(q[0] - x) < 140 && Math.abs(q[1] - y) < 66 && far(q, [x, y]) > r + 3)
    let best: Geo['side'][string] = 'below', least = Infinity
    for (const s of ['below', 'above', 'corner', 'right', 'left'] as const) { const [x0, y0, x1, y1] = boxes[s](x, y, r), hit = near.filter((q) => q[0] > x0 && q[0] < x1 && q[1] > y0 && q[1] < y1).length + (x0 < 0 ? 40 : 0) + (x1 > w - 4 ? 40 : 0) + ids.filter((k) => k !== i && at[k]![0] > x0 - 10 && at[k]![0] < x1 + 10 && at[k]![1] > y0 - 10 && at[k]![1] < y1 + 10).length * 20; if (hit < least) { least = hit; best = s } }
    side[i] = best
  }
  const near = new Map<string, { to: string; pts: Pt[]; len: number; n: number }[]>()
  for (const [n, t] of tracks.entries()) { const len = t.pts.reduce((n, q, i) => (i ? n + far(q, t.pts[i - 1]!) : 0), 0); near.set(t.from, [...(near.get(t.from) ?? []), { to: t.to, pts: t.pts, len, n }]); near.set(t.to, [...(near.get(t.to) ?? []), { to: t.from, pts: [...t.pts].reverse(), len, n }]) }
  const legs = new Map<string, Pt[]>(), used = new Map<string, number[]>()
  const leg = (a: string, b: string): Pt[] => {
    const key = `${a}>${b}`, known = legs.get(key)
    if (known) return known
    const dist = new Map<string, number>([[a, 0]]), from = new Map<string, { prev: string; pts: Pt[]; n: number }>(), open = new Set([a])
    while (open.size) {
      let u = '', d = Infinity
      for (const o of open) if (dist.get(o)! < d) { u = o; d = dist.get(o)! }
      open.delete(u)
      if (u === b) break
      for (const e of near.get(u) ?? []) if (d + e.len < (dist.get(e.to) ?? Infinity)) { dist.set(e.to, d + e.len); from.set(e.to, { prev: u, pts: e.pts, n: e.n }); open.add(e.to) }
    }
    const out: Pt[] = [], through: number[] = []
    for (let u = b; u !== a;) { const f = from.get(u); if (!f) { legs.set(key, [at[a]!, at[b]!]); return [at[a]!, at[b]!] } out.unshift(...f.pts); through.push(f.n); u = f.prev }
    legs.set(key, out); used.set(key, through)
    return out
  }
  const geo: Geo = { w, h, at, tracks, hubs, side, route: (stops) => stops.slice(1).flatMap((s, i) => leg(stops[i]!, s)),
    // The tracks needed to join up a few stations, including the stretches that run past closed ones.
    joins: (some) => { const list = ids.filter((i) => some.has(i)), out = new Set<number>(); for (const i of list.slice(1)) { leg(list[0]!, i); for (const n of used.get(`${list[0]!}>${i}`) ?? []) out.add(n) } tracks.forEach((t, n) => { if (some.has(t.from) && some.has(t.to)) out.add(n) }); return out } }
  memo.set(p, geo)
  return geo
}
export const length = (pts: Pt[]) => pts.reduce((n, q, i) => (i ? n + far(q, pts[i - 1]!) : 0), 0)

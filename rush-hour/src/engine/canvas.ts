import type { Call, Kind, Line, Pattern, PartSpec } from './types.ts'

/** A drawing made by hand: parts and arrows. It becomes a pattern, so everything else in the studio works on it. */
export interface Node { id: string; kind: Kind; name: string; at: [number, number]; line: Line; model?: 'main' | 'helper' }
export interface Edge { from: string; to: string; label: string; n: number; p: number; later: boolean; effect: boolean }
export interface Drawing { nodes: Node[]; edges: Edge[]; steps: number }
export const LINE_OF: Record<Kind, Line> = { channel: 'request', edge: 'request', app: 'request', model: 'request', modelgw: 'request', worker: 'request', queue: 'request', workflow: 'request', edgebox: 'request', scorer: 'request', identity: 'control', guard: 'control', monitor: 'control', trace: 'control', evals: 'control', secrets: 'control', trainer: 'control', embed: 'knowledge', rerank: 'knowledge', vector: 'knowledge', cache: 'knowledge', db: 'knowledge', ocr: 'knowledge', stt: 'knowledge', tts: 'knowledge', warehouse: 'knowledge', features: 'knowledge', graph: 'knowledge', tools: 'action', policy: 'action', approval: 'action', sandbox: 'action', external: 'action', browser: 'action', image: 'action', video: 'action', files: 'background', stream: 'background' }

export interface Problem { text: string; node?: string }
/** What is wrong with a drawing, in words that say how to fix it. */
export function problems(d: Drawing): Problem[] {
  const out: Problem[] = [], start = d.nodes.filter((n) => n.kind === 'channel')
  if (!start.length) out.push({ text: 'Nothing starts a request. Add where the work comes from.' })
  if (start.length > 1) out.push({ text: 'There are two starting points. Keep one, and join them there.', node: start[1]!.id })
  const seen = new Set<string>(), busy = new Set<string>(); let loop: string | undefined
  const walk = (id: string) => { if (busy.has(id)) { loop ??= id; return } if (seen.has(id)) return; seen.add(id); busy.add(id); for (const e of d.edges.filter((x) => x.from === id)) walk(e.to); busy.delete(id) }
  if (start[0]) walk(start[0].id)
  if (loop) out.push({ text: `The arrows go round in a circle at ${d.nodes.find((n) => n.id === loop)?.name}. Use the number of steps for loops instead.`, node: loop })
  const apart = new Set<Kind>(['trainer', 'secrets', 'monitor', 'identity', 'evals'])
  for (const n of d.nodes) if (start[0] && !seen.has(n.id) && !apart.has(n.kind)) out.push({ text: `Nothing leads to ${n.name}. Draw an arrow to it, or remove it.`, node: n.id })
  if (!d.nodes.some((n) => n.kind === 'model' || n.kind === 'scorer' || n.kind === 'edgebox')) out.push({ text: 'There is no model, so there is no AI in this yet.' })
  return out
}
export function patternFrom(d: Drawing, words: Record<Kind, { name: string; why: string; without: string }>, name = 'Your own design'): Pattern {
  const parts: Record<string, PartSpec> = {}
  const main = d.nodes.find((n) => n.kind === 'model' && n.model !== 'helper')?.id
  for (const n of d.nodes) parts[n.id] = { kind: n.kind, name: n.name, at: n.at, line: n.line, why: words[n.kind].why, without: words[n.kind].without, ...(n.kind === 'channel' ? { core: true } : {}), ...(n.kind === 'model' ? { model: n.id === main ? 'main' as const : 'helper' as const } : {}) }
  const start = d.nodes.find((n) => n.kind === 'channel')?.id
  const has = new Set(d.nodes.map((n) => n.id))
  const from = (id: string, path: string[]): Call[] => d.edges.filter((e) => e.from === id && has.has(e.to) && !path.includes(e.to)).map((e) => {
    const inside = from(e.to, [...path, e.to])
    const loops = d.steps > 1 && ['app', 'worker'].includes(d.nodes.find((n) => n.id === id)!.kind) && leadsToModel(e.to, [id])
    const call: Call = { to: e.to, label: e.label || 'calls', ...(e.n !== 1 ? { n: e.n } : {}), ...(e.p !== 1 ? { p: e.p } : {}), ...(e.later ? { later: true } : {}), ...(e.effect ? { effect: true } : {}), ...(inside.length ? { inside } : {}) }
    return loops ? { to: '~', label: 'works in steps', repeat: 'steps', inside: [call] } : call
  })
  function leadsToModel(id: string, path: string[]): boolean { const n = d.nodes.find((x) => x.id === id); return !!n && (n.kind === 'model' || (!path.includes(id) && d.edges.some((e) => e.from === id && leadsToModel(e.to, [...path, id])))) }
  return { id: 'mine', name, short: 'A design you drew', about: `${d.nodes.length} parts and ${d.edges.length} arrows, drawn by you.`, parts, plan: start ? from(start, [start]) : [], defaults: { steps: d.steps }, story: [], watch: ['Share of requests that work', 'Time for the slowest 1 in 20', 'Cost of each request'] }
}
/** Turns a pattern back into a drawing, so an existing design can be changed by hand. */
export function drawingFrom(p: Pattern, steps = 1): Drawing {
  const edges = new Map<string, Edge>(), start = Object.entries(p.parts).find(([, x]) => x.kind === 'channel')?.[0] ?? Object.keys(p.parts)[0]!
  const walk = (calls: Call[], from: string) => { for (const c of calls) { const known = c.to in p.parts; if (known && c.to !== from && !edges.has(`${from}>${c.to}`)) edges.set(`${from}>${c.to}`, { from, to: c.to, label: c.label, n: typeof c.n === 'number' ? c.n : 1, p: typeof c.p === 'number' ? c.p : 1, later: !!c.later, effect: !!c.effect }); if (c.inside) walk(c.inside, known ? c.to : from) } }
  walk(p.plan, start)
  const back = new Set<string>()
  const list = [...edges.values()].filter((e) => { const loops = (a: string, goal: string, seen: Set<string>): boolean => a === goal || [...edges.values()].some((x) => x.from === a && !back.has(`${x.from}>${x.to}`) && !seen.has(x.to) && (seen.add(x.to), loops(x.to, goal, seen))); if (loops(e.to, e.from, new Set())) { back.add(`${e.from}>${e.to}`); return false } return true })
  return { nodes: Object.entries(p.parts).map(([id, x]) => ({ id, kind: x.kind, name: x.name, at: [...x.at] as [number, number], line: x.line, ...(x.model === 'helper' || x.model === 'judge' ? { model: 'helper' as const } : {}) })), edges: list, steps }
}

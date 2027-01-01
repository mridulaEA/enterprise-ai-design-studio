import type { Assessment, Part } from './model.ts'
import type { Call } from './types.ts'

/** Two C4 views and a data-flow view with trust boundaries, all written from the same design, so they cannot drift apart. */
const t = (x: string) => x.replace(/["\n]/g, ' ').replace(/[#;]/g, ',').trim()
/** Some short names are words the diagram language keeps for itself. */
export const node = (id: string) => (/^(box|graph|end|style|class|classDef|click|subgraph|flowchart|loop|alt|opt|par|rect|note|link|links|default|critical|break|state|direction|title|users?_)$/i.test(id) ? `${id}_` : id)
const STORES = new Set(['db', 'cache', 'vector', 'files', 'warehouse', 'features', 'graph']), LINES = new Set(['queue', 'stream'])
/** Who calls whom, once for each pair, in the order a request meets them. */
export function flows(a: Assessment): { from: string; to: string; label: string; later: boolean }[] {
  const out = new Map<string, { from: string; to: string; label: string; later: boolean }>()
  const walk = (calls: Call[], from: string) => { for (const c of calls) { const to = a.parts.has(c.to) ? c.to : from; if (to !== from && !out.has(`${from}|${to}`) && !out.has(`${to}|${from}`)) out.set(`${from}|${to}`, { from, to, label: c.label, later: !!c.later }); if (c.inside) walk(c.inside, to) } }
  // The first stops hand the request on to each other: the front door to the service, the queue to the workers.
  let from = [...a.parts.values()].find((p) => p.kind === 'channel')?.id ?? 'users'
  for (const c of a.pattern.plan) { walk([c], from); if (!c.later && a.parts.has(c.to)) from = c.to }
  return [...out.values()]
}
const outside = (p: Part) => p.kind === 'model' && !p.product.model?.selfHosted || ['image', 'video'].includes(p.kind) && !p.product.open

export function c4Context(a: Assessment): string {
  const s = a.scenario, parts = [...a.parts.values()], models = [...new Set(parts.filter(outside).map((p) => p.product.vendor))], review = parts.find((p) => p.kind === 'approval'), who = s.audience === 'machines' ? 'System_Ext' : 'Person'
  return ['C4Context', `  title ${t(s.title)}: who uses it, and what it touches`, `  ${who}(users, "${t(s.who)}", "${s.audience === 'staff' ? 'Your own people' : s.audience === 'customers' ? 'People outside your company' : s.audience === 'partners' ? 'People and agents at other companies' : 'Other systems of yours'}")`, ...(review ? [`  Person(review, "${t(review.name)}", "Decides the cases that matter")`] : []),
    `  System(system, "${t(s.title)}", "${t(s.line)}")`, ...s.systems.map((x, i) => `  System_Ext(ext${i}, "${t(x)}", "Already in place")`), ...models.map((v, i) => `  System_Ext(model${i}, "${t(v)}", "Runs the models")`),
    `  Rel(users, system, "${t(s.audience === 'machines' ? 'Calls' : 'Uses')}")`, ...(review ? ['  Rel(system, review, "Asks for a decision")'] : []), ...s.systems.map((_, i) => `  Rel(system, ext${i}, "${s.autonomy >= 2 ? 'Reads and changes' : 'Reads'}")`), ...models.map((_, i) => `  Rel(system, model${i}, "Asks for an answer", "HTTPS")`),
    '  UpdateLayoutConfig($c4ShapeInRow="3", $c4BoundaryInRow="1")'].join('\n') + '\n'
}
export function c4Containers(a: Assessment): string {
  const s = a.scenario, parts = [...a.parts.values()], inside = parts.filter((p) => !['channel', 'approval', 'external'].includes(p.kind) && !outside(p)), rest = parts.filter((p) => !inside.includes(p))
  const box = (p: Part) => `${STORES.has(p.kind) ? 'ContainerDb' : LINES.has(p.kind) ? 'ContainerQueue' : 'Container'}(${node(p.id)}, "${t(p.name)}", "${t(p.product.name)}", "${t(p.spec.why)}")`
  return ['C4Container', `  title ${t(s.title)}: the parts inside`, ...rest.map((p) => (p.kind === 'channel' && s.audience !== 'machines' || p.kind === 'approval' ? `  Person(${node(p.id)}, "${t(p.kind === 'channel' ? s.who : p.name)}")` : `  System_Ext(${node(p.id)}, "${t(p.name)}", "${t(p.product.name)}")`)),
    `  System_Boundary(system, "${t(s.title)}") {`, ...inside.map((p) => `    ${box(p)}`), '  }', ...flows(a).map((f) => `  Rel(${node(f.from)}, ${node(f.to)}, "${t(f.label)}"${a.parts.get(f.to)!.spec.speaks ? `, "${a.parts.get(f.to)!.spec.speaks}"` : ''})`), '  UpdateLayoutConfig($c4ShapeInRow="4", $c4BoundaryInRow="1")'].join('\n') + '\n'
}
/** Where each part lives, and which calls cross from one owner to another. Those are the ones to defend. */
export function zones(a: Assessment): { id: string; name: string; parts: Part[] }[] {
  const all = [...a.parts.values()], z = (p: Part) => (p.kind === 'channel' ? 'people' : p.kind === 'approval' ? 'yours' : p.kind === 'external' ? (a.pattern.id === 'browser' ? 'others' : 'yours') : p.product.onPrem ? 'home' : outside(p) ? 'vendor' : p.pool || ['policy', 'identity'].includes(p.kind) || p.product.open ? 'yours' : 'cloud')
  const NAME: Record<string, string> = { people: a.scenario.audience === 'staff' ? 'Your people' : a.scenario.audience === 'machines' ? 'Other systems of yours' : 'The outside world', yours: 'Your own network', home: 'Your data centre', cloud: `${a.design.knobs.links ? 'Cloud services, on private links' : 'Cloud services, at public addresses'}`, vendor: 'Model vendor', others: 'Websites that belong to others' }
  return Object.keys(NAME).map((id) => ({ id, name: NAME[id]!, parts: all.filter((p) => z(p) === id) })).filter((x) => x.parts.length)
}
export function dataFlow(a: Assessment): string {
  const safe = (x: string) => t(x).replace(/[()[\]{}|<>]/g, ''), list = zones(a), zone = new Map(list.flatMap((z) => z.parts.map((p) => [p.id, z.id] as const))), cross: number[] = [], lines = flows(a)
  lines.forEach((f, i) => { if (zone.get(f.from) !== zone.get(f.to)) cross.push(i) })
  return ['flowchart LR', `  accTitle: ${safe(a.scenario.title)}, data flow across trust boundaries`, `  accDescr: ${list.length} zones. ${cross.length} of ${lines.length} flows cross from one to another and are drawn thick.`, ...list.flatMap((z) => [`  subgraph ${z.id}["${safe(z.name)}"]`, ...z.parts.map((p) => `    ${node(p.id)}["${safe(p.name)}"]`), '  end']), ...lines.map((f, i) => `  ${node(f.from)} ${cross.includes(i) ? '==>' : f.later ? '-.->' : '-->'}|${safe(f.label)}| ${node(f.to)}`), ...(cross.length ? [`  linkStyle ${cross.join(',')} stroke:#cf1b24,stroke-width:3px`] : [])].join('\n') + '\n'
}

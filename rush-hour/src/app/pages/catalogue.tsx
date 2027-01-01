import { useMemo, useState } from 'react'
import { AUTONOMY, riskTier, type Risk } from '../../engine/governance.ts'
import { assess, fmt, newDesign, usd, type Assessment } from '../../engine/model.ts'
import type { Area, Cloud, Scenario, Target } from '../../engine/types.ts'
import { patternById, patterns } from '../../library/patterns.ts'
import { scenarios } from '../../library/scenarios.ts'
import { href, swap } from '../route.ts'
import { choosePlatform, useStore } from '../store.ts'
import { Pick, Platform, Status } from '../ui.tsx'
import { slug } from './home.tsx'

const memo = new Map<string, Assessment>()
/** The plain design on a given platform, worked out once. */
export function plainOf(s: Scenario, target: Target, area: Area, base: Cloud): Assessment {
  const key = `${s.id}|${target}|${area}|${base}`
  let a = memo.get(key)
  if (!a) { const p = patternById.get(s.pattern)!; a = assess(s, p, newDesign(s, p, target, area, base, true)); memo.set(key, a) }
  return a
}
const RISKS: [Risk | 'all', string][] = [['all', 'Any'], ['high', 'Likely high risk'], ['check', 'Close to high risk'], ['limited', 'Duty to be open'], ['minimal', 'Few legal duties']]
type Sort = 'sector' | 'cost' | 'breaks' | 'name'
export function Catalogue({ start }: { start: string }) {
  const target = useStore((s) => s.target), area = useStore((s) => s.area), base = useStore((s) => s.base), slots = useStore((s) => s.slots)
  const [q, setQ] = useState(''), [kind, setKind] = useState('all'), [risk, setRisk] = useState<Risk | 'all'>('all'), [may, setMay] = useState('all'), [sort, setSort] = useState<Sort>('sector')
  const sectors = useMemo(() => [...new Map(scenarios.map((s) => [s.sector, s.group])).keys()], []), sector = sectors.find((x) => slug(x) === start) ?? (start === 'problems' ? 'problems' : 'all')
  const words = q.toLowerCase().split(/\s+/).filter(Boolean)
  const list = scenarios.filter((s) => (sector === 'all' || (sector === 'problems' ? !!s.opening : s.sector === sector)) && (kind === 'all' || s.pattern === kind) && (risk === 'all' || riskTier(s, patternById.get(s.pattern)!).risk === risk) && (may === 'all' || s.autonomy === Number(may)) && words.every((w) => `${s.title} ${s.line} ${s.sector} ${s.tags.join(' ')} ${s.systems.join(' ')} ${s.rules.join(' ')} ${s.worst} ${patternById.get(s.pattern)!.name}`.toLowerCase().includes(w)))
  const rows = list.map((s) => ({ s, a: plainOf(s, target, area, base) }))
  rows.sort((x, y) => (sort === 'cost' ? y.a.tech - x.a.tech : sort === 'breaks' ? x.a.breaksAt - y.a.breaksAt : sort === 'name' ? x.s.title.localeCompare(y.s.title) : 0))
  return <>
    <header className="band slim"><div className="gap"><h1>Scenarios</h1>
      <form className="filters" role="search" onSubmit={(e) => e.preventDefault()}><div className="pick grow"><label htmlFor="find">Search</label><input id="find" type="search" className="text" value={q} onChange={(e) => setQ(e.target.value)} placeholder="refunds, GDPR, SAP, cameras…" /></div>
        <Pick label="Industry or skill" value={sector} options={[['all', 'All of them'], ['problems', 'Opens with a problem'], ...sectors.map((x) => [x, x] as [string, string])]} onChange={(v) => swap('scenarios', v === 'all' ? '' : slug(v))} /><Pick label="Kind of system" value={kind} options={[['all', 'Any'], ...patterns.map((p) => [p.id, p.name] as [string, string])]} onChange={setKind} />
        <Pick label="EU AI Act" value={risk} options={RISKS} onChange={setRisk} /><Pick label="What it may do" value={may} options={[['all', 'Anything'], ...AUTONOMY.slice(0, 4).map((x, i) => [String(i), x] as [string, string])]} onChange={setMay} /></form>
      <Platform target={target} area={area} base={base} onChange={choosePlatform} /></div></header>
    <section className="night departures"><div className="band slim">
      <div className="row between"><p aria-live="polite"><b>{rows.length}</b> {rows.length === 1 ? 'system' : 'systems'}</p><Pick label="Sort by" value={sort} options={[['sector', 'Industry'], ['name', 'Name'], ['breaks', 'Breaks soonest'], ['cost', 'Costs most']] as const} onChange={setSort} /></div>
      {rows.length ? <ol>{rows.map(({ s, a }) => { const done = slots[s.id]?.done.length; return <li key={s.id}><a href={href('scenario', s.id)}><span className="what"><b>{s.title}</b><small>{s.line}</small></span><span className="where">{s.sector}<small>{patternById.get(s.pattern)!.name}</small></span><span className="first">{a.firstToBreak ? a.parts.get(a.firstToBreak)!.name : 'Nothing'}<small>{Number.isFinite(a.breaksAt) ? `stops at ${fmt(a.breaksAt)}×` : 'has a limit'}</small></span><span className="price">{usd(a.tech)}<small>a month</small></span><span className="state">{s.opening ? <Status is="severe">Problem now</Status> : done ? <Status is="good">{done} done</Status> : <Status is="good">On time</Status>}</span></a></li> })}</ol> : <p className="lead none">Nothing matches. Try fewer filters.</p>}
    </div></section>
  </>
}

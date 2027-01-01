import { useState } from 'react'
import { AUTONOMY, materials, readiness, type Control, type Theme } from '../../engine/governance.ts'
import { pct, privateLinks } from '../../engine/model.ts'
import { setSlot } from '../store.ts'
import { Choice, cx, Fact, Status, Table } from '../ui.tsx'
import { Head } from './lab.tsx'
import type { Lab } from './use.ts'

const SAY = { in: 'In place', part: 'Partly', out: 'Missing' } as const, IS = { in: 'good', part: 'busy', out: 'severe' } as const
const daysTo = (d: string) => Math.round((Date.parse(`${d}T00:00:00`) - Date.now()) / 864e5)
/** What to do about a missing safeguard, when the design itself can provide it. */
function mend(lab: Lab, c: Control): (() => void) | undefined {
  const { design: d, p, knob, change } = lab, back = (...kinds: string[]) => { const gone = d.removed.filter((r) => kinds.includes(p.parts[r]!.kind)); return gone.length ? () => change((x) => ({ ...x, removed: x.removed.filter((r) => !gone.includes(r)) })) : undefined }
  const usual = lab.s.load.reviewRate ?? p.defaults.reviewRate ?? 0.05
  switch (c.id) {
    case 'signin': return back('identity')
    case 'permission': return back('policy', 'identity', 'vector', 'graph')
    case 'tools': return back('tools')
    case 'person': return back('approval') ?? (lab.a.desk && lab.a.desk.need > lab.a.desk.have ? () => knob({ capStep: d.knobs.capStep + 1 }) : () => knob({ reviewShare: usual }))
    case 'twice': return () => knob({ idempotent: true, checkFirst: false })
    case 'sandbox': return back('sandbox', 'browser')
    case 'residency': return () => knob({ regional: true })
    case 'links': return privateLinks(lab.a.parts.values()).length && !d.knobs.links ? () => knob({ links: true }) : undefined
    case 'less': case 'guard': return back('guard')
    case 'tests': return back('evals')
    case 'facts': return back('vector', 'graph', 'warehouse')
    case 'record': return back('trace', 'monitor')
    case 'watch': return back('evals', 'trace', 'monitor')
    case 'budget': return back('modelgw') ?? (d.knobs.stepCap === 0 ? () => knob({ stepCap: (lab.s.load.steps ?? p.defaults.steps ?? 3) * 2 + 1 }) : undefined)
    case 'second': return () => knob({ spare: true })
    case 'spread': return () => knob({ breaker: true, retries: Math.min(2, d.knobs.retries) })
  }
  return undefined
}
export function GovernTab({ lab }: { lab: Lab }) {
  const { controls: list, attacks, tier, a, id, slot, s, declared } = lab
  const [show, setShow] = useState<'open' | 'all'>('open'), [pick, setPick] = useState<string | null>(null)
  const themes = [...new Set(list.map((c) => c.theme))] as Theme[], m = materials(a, declared)
  const say = (c: string, on: boolean) => setSlot(id, { declared: on ? [...slot.declared, c] : slot.declared.filter((x) => x !== c) })
  const through = attacks.filter((x) => x.outcome === 'through').length, left = tier.from ? daysTo(tier.from.date) : 0, attack = attacks.find((x) => x.id === pick) ?? attacks.find((x) => x.outcome === 'through') ?? attacks[0]
  const open = list.filter((c) => c.state !== 'in')
  return <div className="gap big">
    <div className="split">
      <div className="gap"><Head title={tier.name}>{tier.why}</Head>
        <ul className="duties">{tier.duties.map((d) => <li key={d.what}>{d.what}<small>{d.ref}</small></li>)}</ul>
        <p className="soft">A first reading of the EU AI Act, to take to your lawyers. It is not legal advice, and dates can move. Check the Official Journal.</p></div>
      <dl className="facts"><Fact name="Safeguards ready">{pct(readiness(list))}</Fact><Fact name="Practice attacks that get through"><Status is={through ? 'severe' : 'good'}>{through} of {attacks.length}</Status></Fact>{tier.from && <Fact name={tier.from.what} note={left > 0 ? `in ${left.toLocaleString('en-US')} days` : 'already in force'}>{new Date(`${tier.from.date}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</Fact>}<Fact name="What it may do">{AUTONOMY[s.autonomy]}</Fact></dl>
    </div>
    <div className="gap"><div className="row between"><Head title="Safeguards">{open.length ? `${open.length} still need work. Some are in the design. Others only you can confirm, so tick them when they are true and you can show it.` : 'Everything on the list is in place.'}</Head><Choice label="Show" hide value={show} options={[['open', `Open (${open.length})`], ['all', `All (${list.length})`]] as const} onChange={setShow} /></div>
      {themes.map((t) => { const mine = list.filter((c) => c.theme === t && (show === 'all' || c.state !== 'in' || c.declared)); return mine.length > 0 && <section key={t} className="controls"><h3>{t}</h3><ul>{mine.map((c) => { const fix = c.state === 'in' ? undefined : mend(lab, c); const ask = c.byHand || (!fix && c.state !== 'in') || c.declared; return <li key={c.id} className={c.state}>
        <div><h4>{c.title}</h4><p>{c.why}</p><small>{c.nist} (NIST AI RMF). {c.iso} (ISO/IEC 42001).{c.act ? ` ${c.act}.` : ''}{c.owasp?.length ? ` OWASP ${c.owasp.join(', ')}.` : ''}</small></div>
        <div><Status is={IS[c.state]}>{SAY[c.state]}</Status><small>{c.evidence}</small>{fix && <button type="button" className="quiet" onClick={fix}>Put it in place</button>}{ask && <label className="tick"><input type="checkbox" checked={c.declared} onChange={(e) => say(c.id, e.target.checked)} />This is done</label>}</div></li> })}</ul></section> })}
      {show === 'open' && !open.length && <p className="lead">Nothing is open.</p>}
    </div>
    <div className="gap"><Head title="Practice attacks">Each attack meets the layers of this design one after another. How strong each layer is, is our own judgement. Argue with it.</Head>
      <div className="attacks"><ul>{attacks.map((x) => <li key={x.id}><button type="button" aria-pressed={x.id === attack?.id} onClick={() => setPick(x.id)}><span>{x.title}</span><Status is={x.outcome === 'stopped' ? 'good' : x.outcome === 'slowed' ? 'busy' : 'severe'}>{x.outcome === 'stopped' ? 'Stopped' : x.outcome === 'slowed' ? 'Slowed' : 'Gets through'}</Status></button></li>)}</ul>
        {attack && <div className="gap"><h3>{attack.title}</h3><p>{attack.how}</p><ol className="layers">{attack.layers.map((l, i) => { const before = attack.layers.slice(0, i).reduce((n, x) => n * (x.on ? 1 - x.stops : 1), 1), after = before * (l.on ? 1 - l.stops : 1); return <li key={l.name} className={cx(!l.on && 'offed')}><span>{l.name}</span><i><u style={{ width: `${before * 100}%` }} /><u className="after" style={{ width: `${after * 100}%` }} /></i><small>{l.on ? `Stops ${pct(l.stops)} of what reaches it` : 'Not in this design'}</small></li> })}</ol><p><strong>{pct(attack.gets)} would get through.</strong> {attack.outcome !== 'stopped' ? `Then: ${attack.harm.charAt(0).toLowerCase()}${attack.harm.slice(1)}` : 'Good enough, as long as every layer stays.'}</p><small>{attack.refs.map((r) => (r.startsWith('LLM') ? `OWASP LLM Top 10: ${r}` : `OWASP Agentic Top 10: ${r}`)).join('. ')}.</small></div>}</div>
    </div>
    <div className="gap"><Head title="What this agent is made of">{m.findings.length ? `${m.findings.length} findings. Risk ${m.score} of 100.` : 'No findings.'} Take the full list from “Take it away”.</Head>
      {m.findings.length > 0 && <ul className="findings">{m.findings.map((f) => <li key={f.id}><Status is={f.severity === 'high' ? 'severe' : f.severity === 'medium' ? 'busy' : 'good'}>{f.severity === 'high' ? 'High' : f.severity === 'medium' ? 'Medium' : 'Low'}</Status><div><h4>{f.title}</h4><p>{f.why} {f.fix}</p></div></li>)}</ul>}
      <div className="pair"><Table label="Models" head={['Model', 'What for', 'Where it runs']} rows={m.models.map((x) => [x.name, x.use, x.hosting])} /><Table label="Systems it can reach" head={['System', 'How', 'Approval']} rows={m.tools.length ? m.tools.map((x) => [x.name, x.reaches, x.approval]) : [['None', '', '']]} /></div>
    </div>
    <p className="soft">Rules to check for this industry: {s.rules.join('; ')}.</p>
  </div>
}

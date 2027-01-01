import { snapshot } from '../../engine/replay.ts'
import { useState } from 'react'
import { TARGETS } from '../../engine/exports.ts'
import { across } from '../../engine/fixes.ts'
import { controls, readiness } from '../../engine/governance.ts'
import { assess, fmt, near, pct, secs, usd } from '../../engine/model.ts'
import { meets } from '../../engine/simulate.ts'
import type { Target } from '../../engine/types.ts'
import { restoreVersion, setSlot, store, type Saved } from '../store.ts'
import { Rows } from '../charts.tsx'
import { Status, Table } from '../ui.tsx'
import { Head } from './lab.tsx'
import { quickRun, type Lab } from './use.ts'

const RUNS: Record<Target, string> = { aws: 'AWS, mostly', azure: 'Microsoft, mostly', gcp: 'Google, mostly', hybrid: 'You run the data half', neutral: 'You run most of it' }
const LEAVE: Record<Target, string> = { aws: 'A project', azure: 'A project', gcp: 'A project', hybrid: 'The data is already yours', neutral: 'Weeks, not months' }
export function CompareTab({ lab }: { lab: Lab }) {
  const { s, p, design, slot, id, a, run, change, declared } = lab, [name, setName] = useState('')
  const [runs, setRuns] = useState<string | null>(null), key = lab.runKey
  const five = across(s,p,design).map(x=>{
    const d=x.target===design.target?design:x.design,b=x.target===design.target?a:assess(s,p,d)
    const sample=runs===key||x.target===design.target?quickRun(s,p,d,slot.shape,slot.seed,slot.requests):undefined
    return {...x, design:d,a:b,run:sample,ready:readiness(controls(b,declared,sample))}
  })
  const cheap = [...five].sort((x, y) => x.a.tech - y.a.tech)[0]!, dear = [...five].sort((x, y) => y.a.tech - x.a.tech)[0]!
  const biggest = [...dear.a.byPart].filter(([i]) => dear.a.parts.get(i)!.kind !== 'approval').sort((x, y) => y[1] - (cheap.a.byPart.get(y[0]) ?? 0) - (x[1] - (cheap.a.byPart.get(x[0]) ?? 0)))[0]
  const save = () => {
    if (lab.stale || slot.saved.length >= 12) return
    const facts = { okRate:run.okRate, p95:run.p95,tech:a.tech,score:lab.grades.total,breaksAt:a.breaksAt }
    const version = { ...snapshot(slot), id:String(Date.now()), name:name.trim() || 'Version ' + (slot.saved.length+1), facts }
    setSlot(id, { saved:[...slot.saved,version] })
    setName('')
  }
  const open = (v: Saved) => restoreVersion(id, v)
  return <div className="gap big">
    <div className="gap"><Head title="The same system on five platforms">{biggest && dear.target !== cheap.target ? <>{TARGETS[cheap.target]} costs least here and {TARGETS[dear.target]} most. The largest gap is {dear.a.parts.get(biggest[0])!.name}: {dear.a.parts.get(biggest[0])!.product.name} at {usd(biggest[1])}, against {cheap.a.parts.get(biggest[0])!.product.name} at {usd(cheap.a.byPart.get(biggest[0]) ?? 0)}. {dear.a.parts.get(biggest[0])!.kind === 'model' ? 'That is the price of the model, not of the cloud.' : ['hybrid', 'neutral'].includes(cheap.target) ? 'The cheaper one is yours to run.' : ''}</> : 'Load, settings and faults are the same for all five.'}</Head>
      <Rows label="Technology cost a month by platform" show={usd} items={five.map((x) => ({ name: <button type="button" className="plain" onClick={() => { if (x.target === design.target) return; change(() => x.design); store.set({ target: x.target }) }}>{TARGETS[x.target]}</button>, value: x.a.tech, on: x.target === design.target }))} />
      {runs !== key && <div className="row"><button type="button" className="main" onClick={() => setRuns(key)}>Run all five</button></div>}
      <Table label="Five platforms compared" head={['Platform', 'Runs out first', 'At', 'In the run', 'Worked', '95 in 100 within', 'Model', 'Safeguards', 'Who runs it', 'Leaving it']} rows={five.map((x) => [TARGETS[x.target], x.a.firstToBreak ? x.a.parts.get(x.a.firstToBreak)!.name : 'Nothing', Number.isFinite(x.a.breaksAt) ? `${fmt(x.a.breaksAt)}×` : 'Never', x.run && !x.run.requests ? 'Untested' : x.run ? <Status key="r" is={meets(x.run, s) ? 'good' : 'severe'}>{meets(x.run, s) ? 'Meets its goal' : 'Misses it'}</Status> : 'Not run yet', x.run?.requests ? `${(x.run.okRate * 100).toFixed(1)}%` : '', x.run?.requests ? near(x.run.p95, s.slo.p95) : x.run ? '—' : secs(x.a.latency.p95), [...x.a.parts.values()].find((q) => q.spec.model === 'main')?.product.name ?? 'None', pct(x.ready), RUNS[x.target], LEAVE[x.target]])} />
      <p className="soft">Your platform keeps your chosen products. The other platforms use their defaults. Limits start where a real account would for today’s load. Prices were read from the vendors’ own lists where they publish them.</p></div>
    <div className="gap"><Head title="Versions you have saved">Save one before you try something bold.</Head>
      <form className="row" onSubmit={(e) => { e.preventDefault(); save() }}><label htmlFor="version-name" className="sr">Name for this version</label><input id="version-name" className="text" value={name} maxLength={60} placeholder="With a second vendor" onChange={(e) => setName(e.target.value)} /><button type="submit" className="main" disabled={lab.stale || slot.saved.length >= 12}>Save this version</button></form>
      {slot.saved.length >= 12 && <p role="status">All 12 version slots are full. Export a design you want to keep before deleting a version.</p>}
      {slot.saved.length > 0 && <Table label="Saved versions" head={['Version', 'Platform', 'Load', 'Worked', '95 in 100 within', 'A month', 'Score', '']} rows={[...slot.saved.map((v) => [v.name, TARGETS[v.design.target], `${fmt(v.design.load)}×`, `${(v.facts.okRate * 100).toFixed(1)}%`, secs(v.facts.p95), usd(v.facts.tech), v.facts.score, <span key="b" className="row tight"><button type="button" className="quiet" onClick={() => open(v)}>Open</button><button type="button" className="quiet" aria-label={`Delete ${v.name}`} onClick={() => setSlot(id, { saved: slot.saved.filter((x) => x.id !== v.id) })}>Delete</button></span>]), lab.stale ? ['Recalculating…','','','','','','',''] : ['What you have now', TARGETS[design.target], `${fmt(design.load)}×`, run.requests ? `${(run.okRate * 100).toFixed(1)}%` : 'Untested', run.requests ? near(run.p95, s.slo.p95) : '—', usd(a.tech), lab.grades.total, '']]} />}
    </div>
  </div>
}

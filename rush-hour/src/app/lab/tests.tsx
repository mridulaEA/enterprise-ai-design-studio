import { useState } from 'react'
import { FACETS, VERDICTS, casesToCompare, countsMistakes, mistakes } from '../../engine/evals.ts'
import { qualityPlan, type QualityPlan } from '../../engine/fixes.ts'
import { fmt, usd } from '../../engine/model.ts'
import { Interval } from '../charts.tsx'
import { setSlot } from '../store.ts'
import { Fact, Slide, Status } from '../ui.tsx'
import { Head } from './lab.tsx'
import type { Lab } from './use.ts'

const TIER = { small: 'small', medium: 'middle', large: 'strongest' }
export function TestsTab({ lab }: { lab: Lab }) {
  const { evals: e, s, p, a, slot, id, design, change } = lab
  const [plan, setPlan] = useState<{ key: string; plan: QualityPlan } | null>(null), key = JSON.stringify(design)
  const wrong = countsMistakes(p) ? mistakes(s, p, a) : undefined, found = plan?.key === key ? plan.plan : undefined
  const floor = Math.max(0, Math.floor((Math.min(...e.results.map((r) => Math.min(r.low, r.goal.target))) - 3) / 5) * 5)
  if (e.gate === 'blind') return <div className="gap"><Head title="Nobody knows how good this is">The release tests have been taken out of this design. Every change is a guess, and the first to find a mistake will be a customer.</Head><button type="button" className="main" onClick={() => change((d) => ({ ...d, removed: d.removed.filter((r) => p.parts[r]?.kind !== 'evals') }))}>Put the tests back</button></div>
  return <div className="gap big">
    <div className="split">
      <div className="gap"><Head title={e.gate === 'open' ? 'The gate is open' : `${e.failing} of ${e.results.length} tests keep the gate shut`}>{e.gate === 'open' ? 'Every score reaches its target. This version may go to a first small group of people.' : 'This version should not go out yet. Scores are drawn from a model of quality, with real luck in them, so a second run will differ a little. That is how it is in life.'}</Head>
        <div className="row"><button type="button" className="main" onClick={() => setSlot(id, { evalSeed: slot.evalSeed + 1, evalRuns: slot.evalRuns + 1 })}>Run the tests again</button></div>
        {slot.evalRuns > 2 && <p className="note"><strong>You have run them {slot.evalRuns + 1} times.</strong> A test that is run until it passes proves nothing. Use more cases, or fix a cause.</p>}
        <Slide label="Cases for each test" value={slot.evalScale} min={0.25} max={6} step={0.25} onChange={(evalScale) => setSlot(id, { evalScale })} show={`${fmt(Math.round(e.cases / e.results.length))} on average`} note={`${fmt(e.cases)} in all, for about ${usd(e.cost)} a run. More cases make the grey bars shorter.`} />
      </div>
      <dl className="facts"><Fact name="Passing">{e.results.length - e.failing} of {e.results.length}</Fact>{wrong && <><Fact name="Wrong results a month" note={`${(wrong.rate * 100).toFixed(1)} in 100`}>{fmt(Math.round(wrong.made))}</Fact><Fact name="Caught by people">{fmt(Math.round(wrong.caught))}</Fact><Fact name="Get past everyone"><Status is={wrong.through / Math.max(1, a.requests) > 0.01 ? 'busy' : 'good'}>{fmt(Math.round(wrong.through))}</Status></Fact></>}</dl>
    </div>
    <ul className="tests"><li className="key" aria-hidden="true"><span /><span className="scale"><em>{floor}%</em><em>Target</em><em>100%</em></span><span /></li>{e.results.map((r) => <li key={r.goal.what}><div><h4>{r.goal.what}</h4><small>{FACETS[r.facet]}. Marked by {r.goal.by === 'code' ? 'code' : r.goal.by === 'people' ? 'people' : 'a judge model'}, {fmt(r.cases)} cases.</small></div>
      <Interval low={r.low} high={r.high} score={r.score} target={r.goal.target} floor={floor} kind={r.verdict === 'unproven' ? 'close' : r.verdict} />
      <div><Status is={r.verdict === 'pass' ? 'good' : r.verdict === 'unproven' || r.verdict === 'close' ? 'busy' : 'severe'}>{r.score.toFixed(1)}% of {r.goal.target}%</Status><small>{VERDICTS[r.verdict]}. {r.verdict === 'close' || r.verdict === 'unproven' ? (Number.isFinite(r.need) && r.need > r.cases ? `To be sure, use about ${fmt(r.need)} cases.` : '') : ''}</small>
        {r.moves.length > 0 && <ul className="moves">{r.moves.map((m) => <li key={m.why} className={m.points >= 0 ? 'up' : 'down'}>{m.why}: {m.points >= 0 ? '+' : '−'}{Math.abs(m.points).toFixed(1)}</li>)}</ul>}</div></li>)}</ul>
    <div className="pair">
      <div className="gap"><Head title="What it takes to open the gate">Works out the least work that should bring every score up, and keeps it fast enough.</Head>
        {found ? <div className="gap plan"><p className="lead">{found.ok ? <>{found.tuning - design.knobs.tuning > 0 ? `${found.tuning - design.knobs.tuning} more ${found.tuning - design.knobs.tuning === 1 ? 'round' : 'rounds'} of fixing causes` : 'No more rounds'}{found.tier !== design.knobs.tier ? `, and the ${TIER[found.tier]} model` : ', with the model you have'}. {Math.abs(found.costChange) < 1 ? 'The running cost stays the same.' : `${usd(Math.abs(found.costChange))} a month ${found.costChange > 0 ? 'more' : 'less'}.`}</> : <>Even the best setting leaves {found.still.length} short: “{found.still[0]}”. Look at the data or the task, not the model.</>}</p><button type="button" className="main" onClick={() => change(() => found.design)}>Do that work</button></div> : <div className="row"><button type="button" className="main" onClick={() => setPlan({ key, plan: qualityPlan(s, p, design) })}>Work it out</button></div>}
      </div>
      <div className="note"><h3>Before you compare two versions</h3><p>To tell 90% from 92%, each version needs about {fmt(casesToCompare(0.9, 0.92))} cases. To tell 90% from 95%, about {fmt(casesToCompare(0.9, 0.95))}. With fewer, luck decides.</p></div>
    </div>
    <p className="soft">Starting scores come from the scenario. What each choice does to them is our rule of thumb, shown beside each test. Only your own cases can give you the real numbers.</p>
  </div>
}

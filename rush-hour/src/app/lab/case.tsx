import { useMemo } from 'react'
import { businessCase, sameHands, spread, swings, terms, worth, type Terms } from '../../engine/finance.ts'
import { fmt, pct, usd } from '../../engine/model.ts'
import { Chart, Rows, Swings } from '../charts.tsx'
import { setSlot } from '../store.ts'
import { Fact, Number_, Slide, Status } from '../ui.tsx'
import { Head } from './lab.tsx'
import type { Lab } from './use.ts'

export function CaseTab({ lab }: { lab: Lab }) {
  const { a, s, p, design, slot, id, case: c } = lab, t = c.terms
  const range = useMemo(() => spread(a, t, { runs: 1500 }), [a, t]), moves = useMemo(() => swings(a, t), [a, t])
  const set = (k: Partial<Terms>) => setSlot(id, { terms: { ...slot.terms, ...k } })
  const own = sameHands(a), each = s.value.kind === 'minutes'
  // What adoption would make it pay back exactly at the end?
  const need = useMemo(() => { if (c.payback) return null; for (let x = t.adoption; x <= 1.001; x += 0.02) if (businessCase(a, { ...t, adoption: Math.min(1, x) }).total >= 0) return Math.min(1, x); return null }, [a, t, c.payback])
  return <div className="gap big">
    <div className="split">
      <Head title={c.payback ? `It pays for itself in ${c.payback} months` : `It does not pay for itself in ${t.months} months`}>{c.payback ? `After three years it is ${usd(c.total)} ahead, on cautious guesses.` : need ? `It would, if ${pct(need)} of the possible work moved over instead of ${pct(t.adoption)}.` : 'Even if everyone used it, it would not. Look for more value in each result, or a smaller first version.'} {s.sector === 'Charities and aid' || s.sector === 'Public sector' ? 'Money is not the only reason to do this. Write the other reasons down as well.' : ''}</Head>
      <dl className="facts two"><Fact name="Today’s value of three years" note={`at ${pct(t.discount)} a year`}>{usd(c.npv)}</Fact><Fact name="Yearly return">{c.irr === null ? 'None' : c.irr > 5 ? 'Over 500%' : pct(c.irr)}</Fact><Fact name="To build">{usd(c.build)}<small>{t.buildWeeks} weeks</small></Fact><Fact name="Chance of losing money"><Status is={range.loss > 0.4 ? 'severe' : range.loss > 0.15 ? 'busy' : 'good'}>{pct(range.loss)}</Status></Fact></dl>
    </div>
    <div className="pair">
      <div className="gap"><h3>Money in and out, added up</h3><Chart label="Running total over three years" x={{ show: (v) => (v === 0 ? 'Start' : `Month ${v}`), label: 'Month', min: 0, max: t.months }} y={{ min: Math.min(...c.running) * 1.05, show: usd, label: 'Dollars' }} goal={{ at: 0, text: 'Even' }} series={[{ name: 'Running total', kind: 'area', tone: 'var(--request)', points: c.running.map((v, i) => [i, v]) }]} /></div>
      <div className="gap"><h3>An ordinary month, once it is in use</h3><Rows label="One month" show={usd} items={[{ name: 'Value it brings', value: c.parts.value, tone: 'var(--good)' }, ...(c.parts.people > 0 ? [{ name: 'People who review', value: c.parts.people, tone: 'var(--action)' }] : []), { name: 'People who run it', value: c.parts.support, tone: 'var(--action)' }, { name: 'Technology', value: c.parts.tech, tone: 'var(--action)' }, ...(c.parts.errors > 1 ? [{ name: 'Putting mistakes right', value: c.parts.errors, tone: 'var(--action)' }] : [])]} /><p className="soft">{each ? `One result saves ${fmt(s.value.each)} minutes at ${usd(s.value.rate ?? 40)} an hour, in ${pct(s.value.share)} of cases.` : `One result is worth ${usd(s.value.each)}, in ${s.value.share >= 0.01 ? pct(s.value.share) : `1 of ${fmt(1 / s.value.share)}`} cases.`} That is {usd(worth(s))} each. {own ? 'The same people do the checking, so their reading time has been taken off.' : ''}</p></div>
    </div>
    <div className="pair">
      <div className="gap"><Head title="If the guesses are wrong">{fmt(1500)} versions of the future, with every guess free to be too high or too low. The spread uses interpolated costs from a repriced adoption curve. Half of the outcomes land above {usd(range.p50)}.</Head><Chart height={190} label="Spread of outcomes" x={{ show: usd, label: 'Value today' }} y={{ show: fmt, label: 'Versions' }} series={[{ name: 'Versions of the future', kind: 'bars', tone: 'var(--request)', points: range.bins.map((b) => [(b.from + b.to) / 2, b.n]) }]} /><p>One in ten is below {usd(range.p10)}. One in ten is above {usd(range.p90)}.</p></div>
      <div className="gap"><Head title="Which guess matters most">Check the top one before you ask for money.</Head><Swings items={moves} mid={c.npv} show={usd} /></div>
    </div>
    <div className="gap"><Head title="Put in your own numbers">These start cautious on purpose: only {pct(terms(s, p, design).realised)} of {each ? 'the time saved' : 'the value'} turns into money.</Head>
      <div className="knobs"><fieldset><legend>Use</legend><Slide label="Work that moves over" value={t.adoption} min={0.05} max={1} step={0.05} onChange={(adoption) => set({ adoption })} show={pct(t.adoption)} /><Slide label="Months to get there" value={t.ramp} min={1} max={30} onChange={(ramp) => set({ ramp })} show={String(t.ramp)} /><Slide label={each ? 'Saved time that becomes money' : 'Value that is really new'} value={t.realised} min={0.05} max={1} step={0.05} onChange={(realised) => set({ realised })} show={pct(t.realised)} /></fieldset>
        <fieldset><legend>Cost</legend><Number_ label="Weeks to build" value={t.buildWeeks} min={1} max={300} onChange={(buildWeeks) => set({ buildWeeks })} /><Number_ label="Team cost a week" unit="$" value={t.weekCost} min={1000} max={1e6} step={1000} onChange={(weekCost) => set({ weekCost })} /><Number_ label="People to run it" value={t.supportPeople} min={0} max={100} step={0.5} onChange={(supportPeople) => set({ supportPeople })} /></fieldset>
        <fieldset><legend>Money</legend><Slide label="Interest used to compare years" value={t.discount} min={0} max={0.25} step={0.01} onChange={(discount) => set({ discount })} show={pct(t.discount)} /><Slide label="Growth each year" value={t.growth} min={-0.2} max={1} step={0.05} onChange={(growth) => set({ growth })} show={pct(t.growth)} /><Number_ label="Cost of one mistake" unit="$" value={t.costOfMistake} min={0} max={1e7} step={1} onChange={(costOfMistake) => set({ costOfMistake })} /></fieldset></div>
      {Object.keys(slot.terms).length > 0 && <div className="row"><button type="button" className="quiet" onClick={() => setSlot(id, { terms: {} })}>Use our guesses again</button></div>}
    </div>
  </div>
}

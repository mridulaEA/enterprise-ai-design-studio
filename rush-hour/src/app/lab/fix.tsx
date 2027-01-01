import { candidates, findPlan, tryAll, type Group, type Option, type Plan } from '../../engine/fixes.ts'
import { fmt, hasLoop, near, pct, privateLinks, secs, unitsOf, usd } from '../../engine/model.ts'
import { meets } from '../../engine/simulate.ts'
import type { Tier } from '../../engine/types.ts'
import { CONTROL_LIST } from '../../engine/governance.ts'
import { Choice, cx, Progress, Slide, Status, Switch, useSearch } from '../ui.tsx'
import { Head } from './lab.tsx'
import type { Lab } from './use.ts'

const signed = (v: number) => (Math.abs(v) < 0.5 ? 'No change' : `${v > 0 ? '+' : '−'}${usd(Math.abs(v))} a month`)
const title = (c: string) => CONTROL_LIST.find((x) => x.id === c)?.title ?? c
export function FixTab({ lab }: { lab: Lab }) {
  const { s, p, a, design, slot, run, change, knob } = lab, k = design.knobs, ok = meets(run, s)
  const plan = useSearch<{ step: number; done: number; of: number }, Plan>(lab.runKey), each = useSearch<{ done: number; of: number }, { options: Option[] }>(lab.runKey)
  const list = candidates(s, p, design, a, run), groups = [...new Set(list.map((f) => f.group))] as Group[]
  const tested = new Map(each.result?.options.map((o) => [o.fix.id, o]))
  const own = s.pattern === 'private', lane = [...a.parts.values()].find((x) => x.kind === 'model' && (!x.spec.model || x.spec.model === 'main') && x.product.model?.reserve), links = privateLinks(a.parts.values()), acts = JSON.stringify(p.plan).includes('"effect"'), has = (kind: string) => [...a.parts.values()].some((x) => x.kind === kind)
  return <div className="gap big">
    <div className="split">
      <div className="gap"><Head title={ok ? 'It holds. Is there a cheaper way?' : 'Find the shortest way back'}>{ok ? 'Nothing needs fixing at this load. Turn the load up, break something, or look for savings in Cost.' : 'Tries every change on its own, keeps the best, and repeats until the goal is met. Then it drops any step that turned out not to matter. It never offers a fix that removes a safeguard.'}</Head>
        {plan.busy ? <Progress done={plan.done} of={plan.of} text="Trying one change after another" /> : <div className="row"><button type="button" className="main" disabled={ok} onClick={() => plan.start(findPlan(s, p, design, { shape: slot.shape, seed: slot.seed, requests: slot.requests }))}>Find a plan</button></div>}
        {plan.result && !plan.busy && <div className="gap plan"><p className="lead">{plan.result.ok ? <>{plan.result.steps.length} {plan.result.steps.length === 1 ? 'change brings' : 'changes bring'} it back. It took {plan.result.tried} test runs to find {plan.result.steps.length === 1 ? 'it' : 'them'}.</> : plan.result.steps.length ? 'These help, but they are not enough. Something outside this design has to change.' : 'No change on the list helps here.'}</p>
          <ol>{plan.result.steps.map((x) => <li key={x.fix.id}><h4>{x.fix.title}</h4><p>{x.fix.does} <span className="soft">{x.fix.price}</span></p><small>{(x.okRate * 100).toFixed(1)}% worked, {secs(x.p95)}. {signed(x.costChange)}. Takes {x.fix.effort}.</small></li>)}</ol>
          {plan.result.steps.length > 0 && <div className="row"><button type="button" className="main" onClick={() => { const d = plan.result!.design; change(() => d); plan.clear() }}>Make {plan.result.steps.length === 1 ? 'this change' : 'these changes'}</button><button type="button" className="quiet" onClick={plan.clear}>Not now</button></div>}</div>}
      </div>
      <p className="verdict block"><Status is={ok ? 'good' : 'severe'}>{!run.requests ? 'Untested' : ok ? 'Meets its goal' : 'Misses its goal'}</Status><span>{run.requests ? <>{(run.okRate * 100).toFixed(1)}% worked. 95 in 100 within {near(run.p95, s.slo.p95)}.</> : 'Nothing arrived. Run for longer, or turn up the load.'} The goal is {s.slo.ok}% within {secs(s.slo.p95)}.</span></p>
    </div>
    <div className="gap"><div className="row between"><Head title="Every change you could make" />{each.busy ? <Progress done={each.done} of={each.of} text={`Testing ${each.done} of ${each.of}`} /> : <button type="button" className="quiet" onClick={() => each.start(tryAll(s, p, design, { shape: slot.shape, seed: slot.seed, requests: slot.requests }))}>Test each one</button>}</div>
      <div className="fixes">{groups.map((g) => <section key={g}><h3>{g}</h3><ul>{list.filter((f) => f.group === g).map((f) => { const t = tested.get(f.id); return <li key={f.id} className={cx(t?.ok && !ok && 'works')}><h4>{f.title}</h4><p>{f.does}</p><small>{f.price}</small>{t && <p className="result"><Status is={t.ok ? 'good' : 'severe'}>{t.ok ? 'Meets the goal' : 'Still misses it'}</Status> {(t.okRate * 100).toFixed(1)}%, {secs(t.p95)}. {signed(t.costChange)}.{Math.abs(t.missChange) > 0.02 && ` Mistakes ${t.missChange > 0 ? 'go up' : 'go down'} by ${Math.abs(t.missChange).toFixed(1)} in 100.`}{t.loses.length > 0 && <strong> Removes a safeguard: {t.loses.map(title).join(', ').toLowerCase()}.</strong>}</p>}<button type="button" className="quiet" onClick={() => change(f.apply)}>Do it</button></li> })}</ul></section>)}</div>
    </div>
    <div className="gap"><Head title="Every setting, by hand">Change anything and the map, the run, the bill and the scores follow.</Head>
      <div className="knobs">
        <fieldset><legend>Model</legend>
          <Choice<Tier> label="Strength" value={k.tier} options={[['small', 'Small'], ['medium', 'Middle'], ['large', 'Strongest']]} onChange={(tier) => knob({ tier })} />
          {!own && k.tier !== 'small' && <Slide label="Easy work sent to a small model" value={k.smallShare} min={0} max={0.9} step={0.05} onChange={(smallShare) => knob({ smallShare }, 'small')} show={pct(k.smallShare)} />}
          <Slide label="Rounds of fixing what failed" value={k.tuning} min={0} max={8} onChange={(tuning) => knob({ tuning }, 'tuning')} show={k.tuning ? `${k.tuning}, about ${k.tuning} ${k.tuning === 1 ? 'week' : 'weeks'}` : 'None yet'} />
          <Slide label="Text cut from each prompt" value={k.trim} min={0} max={0.7} step={0.05} onChange={(trim) => knob({ trim }, 'trim')} show={pct(k.trim)} note={k.trim > 0.25 ? 'Past a quarter, answers get worse.' : undefined} />
          <Slide label="Longest answer, in tokens" value={k.outputCap || a.work.tout} min={40} max={Math.max(400, Math.round((s.load.tout ?? p.defaults.tout ?? 350) * 1.0))} step={10} onChange={(v) => knob({ outputCap: v >= (s.load.tout ?? p.defaults.tout ?? 350) ? 0 : v }, 'out')} show={k.outputCap ? fmt(k.outputCap) : 'No limit'} />
          {hasLoop(p) && <Slide label="Most steps for one job" value={k.stepCap} min={0} max={40} onChange={(stepCap) => knob({ stepCap }, 'steps')} show={k.stepCap ? String(k.stepCap) : 'No limit'} note={`The average job takes ${fmt(s.load.steps ?? p.defaults.steps ?? 1)}.`} />}
        </fieldset>
        <fieldset><legend>Room</legend>
          {!own && <Slide label="Steps up on model limits" value={k.quotaStep} min={0} max={3} onChange={(quotaStep) => knob({ quotaStep }, 'quota')} show={k.quotaStep ? `${k.quotaStep} up` : 'As today'} />}
          {lane && <Slide label="Kept for this system alone" value={k.reserve} min={0} max={1.2} step={0.05} onChange={(reserve) => knob({ reserve }, 'reserve')} show={k.reserve ? pct(k.reserve) : 'Nothing'} note={lane.booked ? `Of today’s busiest minute. ${unitsOf(lane.booked.units, lane.booked.unit)}, ${usd(lane.booked.usd)} a month, busy or not.` : 'Model capacity you buy in advance. Nobody else can use it.'} />}
          {lane && k.reserve > 0 && <Switch label="When that is full, pay by the token" on={k.spill} onChange={(spill) => knob({ spill })} note="Without this, the rest is turned away." />}
          <Slide label="Steps up on server limits" value={k.serverStep} min={0} max={3} onChange={(serverStep) => knob({ serverStep }, 'server')} show={k.serverStep ? `${k.serverStep} up` : 'As today'} />
          <Slide label="Steps up on other service limits" value={k.capStep} min={0} max={4} onChange={(capStep) => knob({ capStep }, 'cap')} show={k.capStep ? `${k.capStep} up` : 'As today'} />
          <Slide label="Servers kept ready" value={k.warm} min={0} max={6} onChange={(warm) => knob({ warm }, 'warm')} show={k.warm ? `${k.warm}× the busiest hour` : 'Follow demand'} />
          {JSON.stringify(p.plan).includes('"hit"') && has('cache') && <Slide label="Questions answered from the cache" value={k.cacheHit} min={0} max={0.8} step={0.05} onChange={(cacheHit) => knob({ cacheHit }, 'cache')} show={pct(k.cacheHit)} />}
          {!own && <Slide label="Repeated text the vendor can reuse" value={k.promptCache} min={0} max={0.95} step={0.05} onChange={(promptCache) => knob({ promptCache }, 'prefix')} show={pct(k.promptCache)} />}
          {!own && <Slide label="Work in the half-price lane" value={k.batchShare} min={0} max={1} step={0.05} onChange={(batchShare) => knob({ batchShare }, 'batch')} show={pct(k.batchShare)} note={k.batchShare > 0 && s.slo.p95 < 120 ? 'People are waiting for these answers. Only send what can wait.' : undefined} />}
        </fieldset>
        <fieldset><legend>When something fails</legend>
          <Slide label="Tries after a failure" value={k.retries} min={0} max={6} onChange={(retries) => knob({ retries }, 'retries')} show={String(k.retries)} />
          <Slide label="Extra tries by people’s apps" value={k.clientRetries} min={0} max={5} onChange={(clientRetries) => knob({ clientRetries }, 'client')} show={String(k.clientRetries)} />
          <Slide label="Give up on a slow system after" value={k.giveUp} min={2} max={12} onChange={(giveUp) => knob({ giveUp }, 'give')} show={`${k.giveUp}× its normal time`} />
          <Slide label="People wait at most" log min={0.1} max={3600} value={k.timeoutS} onChange={(timeoutS) => knob({ timeoutS }, 'time')} show={secs(k.timeoutS)} />
          <Switch label="Circuit breaker" on={k.breaker} onChange={(breaker) => knob({ breaker })} note="Stops calling a system when half its calls fail." />
          <Switch label="Every action has its own number" on={k.idempotent} onChange={(idempotent) => knob({ idempotent })} note="A repeat does nothing." />
          {acts && !k.idempotent && <Switch label="Look before trying again" on={k.checkFirst} onChange={(checkFirst) => knob({ checkFirst })} note="When an answer is lost, it first asks whether the action happened." />}
          {has('external') && <Switch label="Take it now, finish it later" on={k.defer} onChange={(defer) => knob({ defer })} note="When a system of record is down." />}
          {!own && <Switch label="Same model in a second region" on={k.routes > 1} onChange={(v) => knob({ routes: v ? 2 : 1 })} />}
          <Switch label={own ? 'A second model server, ready' : 'A second model vendor, ready'} on={k.spare} onChange={(spare) => knob({ spare })} />
        </fieldset>
        <fieldset><legend>People, place and price</legend>
          {has('approval') && <Slide label="Cases a person checks" log min={Math.max(1e-7, Math.min(0.001, (s.load.reviewRate ?? p.defaults.reviewRate ?? 0.05) / 20))} max={1} value={Math.max(1e-7, k.reviewShare)} onChange={(reviewShare) => knob({ reviewShare }, 'review')} show={k.reviewShare >= 0.01 ? pct(k.reviewShare) : `1 in ${fmt(1 / k.reviewShare)}`} note={a.desk ? `${fmt(a.desk.need)} hours of reading a day` : undefined} />}
          {!own && <Switch label="Keep model calls in this region" on={k.regional} onChange={(regional) => knob({ regional })} note="Costs about a tenth more with some vendors." />}
          {links.length > 0 && <Switch label="Private links to cloud services" on={k.links} onChange={(links) => knob({ links })} note={k.links ? `${usd(a.bill.filter((b) => b.what === 'Private link').reduce((n, b) => n + b.usd, 0))} a month` : `${new Set(links.map((l) => l.service)).size} services are called at public addresses.`} />}
          <Switch label="ARM processors" on={k.arm} onChange={(arm) => knob({ arm })} />
          <Slide label="Promised for a year" value={k.commit} min={0} max={1} step={0.05} onChange={(commit) => knob({ commit }, 'commit')} show={pct(k.commit)} note={k.commit > 0.7 ? 'You pay for this even if you stop using it.' : undefined} />
        </fieldset>
      </div>
    </div>
  </div>
}

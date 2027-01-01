import { readBlueprint, type Blueprint } from '../blueprint.mjs'
import { condition } from './architecture'
import { useState, useEffect, useRef, type FormEvent } from 'react'
import { ArrowRight, Cloud, Layers3, RefreshCw, Sparkles } from 'lucide-react'
import { scenarios, type Scenario } from './catalog'
import { readCustom } from './custom'
import { plan, type Brief } from './planner'
import { simulate, type Config } from './engine'
import { readRevision, providers, fresh, fmt, usd, time, fields, type Design } from './design'
import { Choice } from './Controls'
import { readRun, type Receipt, type Progress } from './live'
import { LiveProgress, RunDetails } from './LiveRun'

const pages = import.meta.env.MODE === 'pages'

type Draft = { design: Design; alternatives: number; review: string; stages: string[]; test: string }
function AgentSummary({ s, c }: { s: Scenario; c: Config }) {
  const result = simulate(s, c)
  const graph = result.architecture
  const { schema, finops, monitoring, evaluation } = graph
  return (
    <section className="agent-summary">
      <div className="agent-summary-heading">
        <h3>
          {graph.nodes.length} components · {graph.edges.length} connections
        </h3>
        <span className="tag">{c.generated ? 'Live plan' : 'Local planner'}</span>
      </div>
      <p>
        <strong>Critical path</strong> · {result.critical.map((k) => graph.byId[k].label).join(' → ')}
      </p>
      <div className="agent-grid">
        <div>
          <b>Synthetic data</b>
          <p>
            {schema.category} · {schema.choices.join(', ')}
            <br />
            {schema.measure} · {schema.min} to {schema.max}
          </p>
        </div>
        <div>
          <b>FinOps</b>
          <p>
            {graph.byId[finops.node].label} · {usd(result.parts[finops.node].cost)}/mo
            <br />
            {finops.driver} × {result.expense.units}
          </p>
        </div>
        <div>
          <b>Evaluation</b>
          <p>
            {condition(graph)} · {evaluation.action}
          </p>
        </div>
        <div>
          <b>Observability</b>
          <p>
            {monitoring.signal} · alert above {time(monitoring.thresholdMs)}
          </p>
        </div>
      </div>
    </section>
  )
}
export function Generator({
  s,
  c,
  open,
  existing = false,
}: {
  existing?: boolean
  s: Scenario
  c: Config
  open: (d: Design) => void
}) {
  const [mode, choose] = useState<'Local planner' | 'Live agent'>('Local planner')
  const [endpoint, status] = useState({ available: false, model: '' })
  const [input, change] = useState<Brief>({
    industry: s.industry,
    brief: existing ? s.brief.slice(0, 2000) : '',
    family: s.family,
    provider: c.provider,
    users: c.users,
    requests: c.requests,
    budget: c.budget,
    latency: c.latency,
  })
  const [draft, preview] = useState<Draft>()
  const [error, problem] = useState('')
  const [pending, wait] = useState(false)
  const [receipt, setReceipt] = useState<Receipt>()
  const [event, setEvent] = useState<Progress>()
  const controller = useRef<AbortController | null>(null)
  useEffect(() => {
    if (pages || location.protocol === 'file:') return
    const abort = new AbortController()
    fetch('/api/design', { signal: abort.signal })
      .then((res) => res.json())
      .then((data) => {
        if (data.available === true && typeof data.model === 'string') status(data)
      })
      .catch(() => {})
    return () => {
      abort.abort()
      controller.current?.abort()
    }
  }, [])
  const live = !pages && mode === 'Live agent'
  const panel = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (draft) panel.current?.closest('dialog')?.scrollTo(0, 0)
  }, [draft])
  const options = [...new Set(scenarios.map((x) => x.industry))].sort()
  const patch = (data: Partial<Brief>) => {
    change((old) => ({ ...old, ...data }))
    problem('')
  }
  const generate = async (e: FormEvent) => {
    e.preventDefault()
    if (pending) return
    problem('')
    setReceipt(undefined)
    setEvent(undefined)
    wait(true)
    try {
      if (input.brief.trim().length < 8) throw Error('Please give a more specific description.')
      let generated: Blueprint | undefined
      let agentReview = ''
      let narrative: Partial<Scenario> | undefined
      if (live) {
        if (!endpoint.available) throw Error('No model service is configured.')
        controller.current = new AbortController()
        const response = await fetch('/api/design', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/x-ndjson' },
          body: JSON.stringify(
            existing
              ? {
                  ...input,
                  context: {
                    title: s.title,
                    source: s.source,
                    action: s.action,
                    metric: s.metric,
                    risk: s.risk,
                    test: s.test,
                  },
                }
              : input,
          ),
          signal: controller.current.signal,
        })
        if (!response.ok)
          throw Error(
            'Could not generate a reviewed design. Check the endpoint configuration or use the local planner.',
          )
        const result = await readRun<{ blueprint: Blueprint; scenario: Scenario; review: string }>(
          response,
          setEvent,
          setReceipt,
        )
        generated = readBlueprint(result.blueprint)
        narrative = result.scenario
        if (
          typeof result.review !== 'string' ||
          !result.review.trim() ||
          !narrative?.stages ||
          narrative.stages.length !== 4
        )
          throw Error('Incomplete agent response')
        agentReview = result.review + ' '
      }
      const proposal = plan(input, existing ? s : undefined, generated)
      const scenario = { ...proposal.scenario, ...narrative }
      const review = agentReview + proposal.review
      const uuid = Array.from(crypto.getRandomValues(new Uint8Array(12)), (x) =>
        x.toString(16).padStart(2, '0'),
      ).join('')
      const custom = readCustom({
        ...scenario,
        title: scenario.title.trim(),
        origin: mode,
        review,
        id: 'custom-' + uuid,
      })
      const config = { ...proposal.config, ...(existing || generated ? { generationReview: review } : {}) }
      preview({
        design: {
          ...fresh(existing ? s : custom),
          config,
          ...(existing ? { revision: readRevision(custom) } : {}),
        },
        alternatives: proposal.alternatives,
        review,
        stages: custom.stages,
        test: custom.test,
      })
    } catch (e) {
      problem(
        controller.current?.signal.aborted
          ? 'Generation canceled.'
          : e instanceof Error
            ? e.message
            : 'Could not produce a valid design.',
      )
    } finally {
      wait(false)
    }
  }
  if (draft) {
    const item = existing ? { ...s, ...draft.design.revision } : draft.design.custom!,
      cfg = draft.design.config,
      results = simulate(item, cfg)
    return (
      <div>
        <div ref={panel} />
        <h2>{item.title}</h2>
        <p>{item.brief}</p>
        <div className="fact-grid">
          {[
            ['Deployment', cfg.provider],
            ['Model', cfg.model],
            ['Monthly cost', usd(results.cost)],
            ['P95 latency', time(results.latency)],
          ].map(([field, value]) => (
            <div key={field}>
              <small>{field}</small>
              <b>{value}</b>
            </div>
          ))}
        </div>
        <div className="lab-note">
          <h3>
            {mode} · {fmt(draft.alternatives)} configurations compared
          </h3>
          <p>{draft.review}</p>
        </div>
        <AgentSummary s={item} c={cfg} />
        {!pages && receipt && <RunDetails run={receipt} />}
        <h3>Design steps</h3>
        <ol>
          {draft.stages.map((text, i) => (
            <li key={i}>{text}</li>
          ))}
        </ol>
        <h3>Acceptance test</h3>
        <p>{draft.test}</p>
        <div className="end">
          <button
            className="outline"
            onClick={() => {
              preview(undefined)
              setReceipt(undefined)
            }}
          >
            Edit brief
          </button>
          <button className="primary" onClick={() => open(draft.design)}>
            {existing ? 'Apply architecture' : 'Add to studio'} <ArrowRight />
          </button>
        </div>
      </div>
    )
  }
  return (
    <form onSubmit={generate}>
      <h2>{existing ? s.title : 'Design from a brief'}</h2>
      {existing && (
        <>
          <AgentSummary s={s} c={c} />
          {c.generationReview && (
            <details>
              <summary>Previous design review</summary>
              <p>{c.generationReview}</p>
            </details>
          )}
          <p>
            Generate a new proposal with normal traffic and no faults. Applying it replaces this draft and
            clears its review notes and challenges. Save a version first to keep them.
          </p>
        </>
      )}
      <div className="gen-mode">
        <button
          type="button"
          className={'outline ' + (!live ? 'chosen' : '')}
          onClick={() => choose('Local planner')}
          disabled={pending}
        >
          <Layers3 />
          Local planner
        </button>
        {pages ? (
          <span className="tag">Browser only</span>
        ) : (
          <button
            type="button"
            className={'outline ' + (live ? 'chosen' : '')}
            disabled={pending}
            onClick={() => choose('Live agent')}
          >
            <Sparkles />
            Live agent
          </button>
        )}
      </div>
      <small>
        {live
          ? endpoint.available
            ? (existing
                ? 'The selected case, brief and settings will be sent to '
                : 'Your brief and settings will be sent to ') +
              endpoint.model +
              ' for the architecture, simulation plan and review. Three requests may incur charges. Use synthetic data only.'
            : 'Live agent unavailable. An administrator can configure the server endpoint, model and key. Use the local planner to continue.'
          : 'Local rules assemble the component graph, select data and evaluation rules, then compare sizing at normal and peak traffic. Nothing you enter leaves your browser. Use synthetic examples.'}
      </small>
      <fieldset disabled={pending} style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
        <div className="gen-fields">
          <label className="input-stack full">
            Business requirement
            <textarea
              required
              minLength={8}
              maxLength={2000}
              className="gen-input"
              placeholder="Build a private policy assistant that quotes the current travel rules and hands exceptions to a manager."
              value={input.brief}
              onChange={(e) => patch({ brief: e.target.value })}
            />
          </label>
          {!existing && (
            <>
              <Choice
                name="Industry"
                options={options}
                value={input.industry}
                change={(industry) => patch({ industry })}
              />
              <Choice
                name="AI pattern"
                options={['RAG', 'Agents', 'ML', 'Multimodal', 'Platform', 'Generative AI']}
                value={input.family}
                change={(v) => patch({ family: v as Brief['family'] })}
              />
            </>
          )}
          <div className="full">
            <Choice
              name="Deployment"
              options={providers}
              icon={<Cloud />}
              value={input.provider}
              change={(v) => patch({ provider: v as Brief['provider'] })}
            />
          </div>
          <div className="full gen-nums">
            {(['users', 'requests', 'latency', 'budget'] as const).map((k) => (
              <label className="input-stack" key={k}>
                {fields[k][0]}
                <input
                  type="number"
                  className="lab-number"
                  required
                  step={1}
                  min={fields[k][1]}
                  max={fields[k][2]}
                  value={input[k] || ''}
                  onChange={(e) => patch({ [k]: Number(e.target.value) })}
                />
              </label>
            ))}
          </div>
        </div>
      </fieldset>
      {!pages && pending && event && <LiveProgress event={event} />}
      {!pages && live && !pending && error && receipt && <RunDetails run={receipt} />}
      {error && (
        <p className="gen-alert" role="alert">
          {error}
        </p>
      )}
      <div className="end">
        {pending && live && (
          <button type="button" className="outline" onClick={() => controller.current?.abort()}>
            Cancel generation
          </button>
        )}
        {!existing && (
          <button
            type="button"
            disabled={pending}
            className="ghost"
            onClick={() => patch({ brief: s.brief })}
          >
            Use current brief
          </button>
        )}
        <button className="primary" disabled={pending || (live && !endpoint.available)}>
          {pending ? (
            <>
              <RefreshCw />
              Designing…
            </>
          ) : live ? (
            'Send to live agent'
          ) : existing ? (
            'Generate architecture'
          ) : (
            'Generate design'
          )}
        </button>
      </div>
    </form>
  )
}

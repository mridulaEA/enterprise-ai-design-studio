import { useState, useEffect, useRef, type FormEvent } from 'react'
import { ArrowRight, Cloud, Layers3, RefreshCw, Sparkles } from 'lucide-react'
import { scenarios, type Scenario } from './catalog'
import { readCustom } from './custom'
import { plan, type Brief } from './planner'
import { simulate, type Config } from './engine'
import { providers, fresh, fmt, usd, time, fields, type Design } from './design'
import { Choice } from './Controls'

type Draft = { design: Design; alternatives: number }
export function Generator({ s, c, open }: { s: Scenario; c: Config; open: (d: Design) => void }) {
  const [mode, choose] = useState<'Local planner' | 'Live agent'>('Local planner')
  const [endpoint, status] = useState({ available: false, model: '' })
  const [input, change] = useState<Brief>({
    industry: s.industry,
    brief: '',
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
  const controller = useRef<AbortController | null>(null)
  useEffect(() => {
    if (location.protocol === 'file:') return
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
  const live = mode === 'Live agent'
  const options = [...new Set(scenarios.map((x) => x.industry))].sort()
  const patch = (data: Partial<Brief>) => {
    change((old) => ({ ...old, ...data }))
    problem('')
  }
  const generate = async (e: FormEvent) => {
    e.preventDefault()
    if (pending) return
    problem('')
    wait(true)
    try {
      if (input.brief.trim().length < 8) throw Error('Please give a more specific description.')
      const proposal = plan(input)
      let scenario = proposal.scenario,
        review = proposal.review
      if (live) {
        if (!endpoint.available) throw Error('No model service is configured.')
        controller.current = new AbortController()
        const response = await fetch('/api/design', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(input),
          signal: controller.current.signal,
        })
        if (!response.ok)
          throw Error(
            'Could not generate a reviewed design. Check the endpoint configuration or use the local planner.',
          )
        const result = await response.json()
        scenario = { ...scenario, ...result.scenario }
        review = result.review + ' ' + review
      }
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
      preview({
        design: { ...fresh(custom), config: proposal.config },
        alternatives: proposal.alternatives,
      })
    } catch (e) {
      problem(e instanceof Error ? e.message : 'Could not produce a valid design.')
    } finally {
      wait(false)
    }
  }
  if (draft) {
    const item = draft.design.custom!,
      cfg = draft.design.config,
      results = simulate(item, cfg)
    return (
      <div>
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
          <p>{item.review}</p>
        </div>
        <h3>Design steps</h3>
        <ol>
          {item.stages.map((text, i) => (
            <li key={i}>{text}</li>
          ))}
        </ol>
        <h3>Acceptance test</h3>
        <p>{item.test}</p>
        <div className="end">
          <button className="outline" onClick={() => preview(undefined)}>
            Edit brief
          </button>
          <button className="primary" onClick={() => open(draft.design)}>
            Add to studio <ArrowRight />
          </button>
        </div>
      </div>
    )
  }
  return (
    <form onSubmit={generate}>
      <h2>Design from a brief</h2>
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
        <button
          type="button"
          className={'outline ' + (live ? 'chosen' : '')}
          disabled={pending}
          onClick={() => choose('Live agent')}
        >
          <Sparkles />
          Live agent
        </button>
      </div>
      <small>
        {live
          ? endpoint.available
            ? 'Your brief and settings will be sent to ' +
              endpoint.model +
              ' for a design and review. Two requests may incur charges. Use synthetic data only.'
            : 'Live agent unavailable. An administrator can configure the server endpoint, model and key. Use the local planner to continue.'
          : 'Local rules compare compatible models, replicas and quotas at normal and peak traffic. Nothing you enter leaves your browser. Use synthetic examples.'}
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
      {error && (
        <p className="gen-alert" role="alert">
          {error}
        </p>
      )}
      <div className="end">
        <button
          type="button"
          disabled={pending}
          className="ghost"
          onClick={() => patch({ brief: s.brief })}
        >
          Use current brief
        </button>
        <button className="primary" disabled={pending || (live && !endpoint.available)}>
          {pending ? (
            <>
              <RefreshCw />
              Designing…
            </>
          ) : live ? (
            'Send to live agent'
          ) : (
            'Generate design'
          )}
        </button>
      </div>
    </form>
  )
}

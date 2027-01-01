import { condition } from './architecture'
import { useMemo, useState, useEffect } from 'react'
import {
  Activity,
  ArrowLeft,
  BarChart3,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Coins,
  Database,
  Download,
  FlaskConical,
  Layers3,
  RefreshCw,
  Settings2,
  ShieldCheck,
  TriangleAlert,
  Workflow,
} from 'lucide-react'
import { scenarios, type Scenario } from './catalog'
import { defaults, simulate, type Config } from './engine'
import { fmt, time, usd, download, providers, failures, details } from './design'
import { Choice, Input, ModelPicker, Toggle, type Settings } from './Controls'
import { workshopFor } from './workshops'
import { compareOutage, experiment, initialLab, type LabInput } from './experiments'
import { FinOps } from './FinOps'
import { LiveEvaluation } from './LiveRun'
import { evaluationBatch } from './live'
import './lab.css'

const labs = [
  ['data', 'Data simulation', Database],
  ['evals', 'AI evals', FlaskConical],
  ['observe', 'Observability', Activity],
  ['cost', 'FinOps', Coins],
] as const
const industries = [...new Set(scenarios.map((s) => s.industry))].sort()
type Sample = ReturnType<typeof experiment>['rows'][number]

function snapshot(s: Scenario) {
  try {
    const data = JSON.parse(localStorage.getItem('forma-1:experiment:' + s.id) || 'null') as LabInput
    if (
      data &&
      ['Steady', 'Burst', 'Ramp', 'Batch'].includes(data.profile) &&
      ['seed', 'size', 'missing', 'drift', 'unsafe', 'target'].every((k) =>
        Number.isInteger(data[k as keyof LabInput]),
      )
    )
      return data
  } catch {}
  return initialLab
}
const percent = (value: number) => fmt(value, 1) + '%'
function csv(rows: (string | number | boolean)[][]) {
  // Imported scenario names and generated descriptions may be opened in a spreadsheet.
  function cell(v: string | number | boolean) {
    const value = typeof v === 'string' && /^[\s\uFEFF]*[=+@-]/u.test(v) ? "'" + v : String(v)
    return '"' + value.replaceAll('"', '""') + '"'
  }
  return rows.map((row) => row.map(cell).join(',')).join('\n')
}
function percentile(rows: Sample[], percent: number) {
  const sorted = rows.map((r) => r.latency).sort((a, b) => a - b)
  return sorted[Math.ceil(percent * sorted.length) - 1]
}
function Samples({ rows, trace, s }: { rows: Sample[]; trace: (id: string) => void; s: Scenario }) {
  const [filter, choose] = useState('All requests')
  const [page, turn] = useState(0)
  const filters: Record<string, (r: Sample) => boolean> = {
    'All requests': () => true,
    'Failed checks': (r) => !r.passed,
    'Service failures': (r) => r.failed,
    'Review required': (r) => r.needsReview,
    'Missing data': (r) => r.missing,
    Drift: (r) => r.drift,
    'Unsafe inputs': (r) => r.unsafe,
  }
  const items = rows.filter(filters[filter])
  const last = Math.max(0, Math.ceil(items.length / 8) - 1)
  const index = Math.min(page, last)
  return (
    <>
      <div className="run-heading">
        <div>
          <h3>{s.source}</h3>
          <p>{fmt(items.length)} synthetic records · Select an ID to inspect the trace.</p>
        </div>
        <select
          aria-label="Filter records"
          value={filter}
          onChange={(e) => {
            choose(e.target.value)
            turn(0)
          }}
        >
          {Object.keys(filters).map((f) => (
            <option key={f}>{f}</option>
          ))}
        </select>
      </div>
      <div className="table-clip">
        <table>
          <thead>
            <tr>
              <th>Request</th>
              <th>Example input</th>
              <th>Load</th>
              <th>Condition</th>
              <th>Latency</th>
              <th>Outcome</th>
            </tr>
          </thead>
          <tbody>
            {items.slice(index * 8, index * 8 + 8).map((r) => (
              <tr key={r.id}>
                <td>
                  <button className="trace-link" onClick={() => trace(r.id)}>
                    {r.id}
                  </button>
                </td>
                <td>
                  <details className="sample-input">
                    <summary>View record</summary>
                    <pre>{JSON.stringify(r.input, null, 2)}</pre>
                  </details>
                </td>
                <td>{fmt(r.load, 2)}×</td>
                <td>
                  {[r.missing && 'Missing', r.drift && 'Drift', r.unsafe && 'Unsafe']
                    .filter(Boolean)
                    .join(' · ') || 'Normal'}
                </td>
                <td>{time(r.latency)}</td>
                <td className={r.passed ? 'pass' : 'fail'}>{r.reason}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!items.length && <p>No records match this filter.</p>}
      <div className="pagination">
        <button
          className="icon"
          aria-label="Previous records"
          disabled={!index}
          onClick={() => turn(index - 1)}
        >
          <ChevronLeft />
        </button>{' '}
        {index + 1} / {last + 1}{' '}
        <button
          className="icon"
          aria-label="Next records"
          disabled={index === last}
          onClick={() => turn(index + 1)}
        >
          <ChevronRight />
        </button>
      </div>
    </>
  )
}

function Timeline({ rows, show, mark }: { rows: Sample[]; show: (id: string) => void; mark: string }) {
  const max = Math.max(...rows.map((r) => r.latency), 1)
  const n = Math.min(rows.length, 64)
  const bins = Array.from({ length: n }, (_, i) =>
    rows.slice(Math.floor((rows.length * i) / n), Math.floor((rows.length * (i + 1)) / n)),
  )
  return (
    <div className="histogram" aria-label="Slowest requests by interval">
      {bins.map((bin) => {
        const worst = bin.reduce((a, b) => (a.latency > b.latency ? a : b))
        const title = worst.id + ' · ' + time(worst.latency) + ' · ' + worst.reason
        return (
          <button
            title={title}
            aria-label={title}
            key={worst.id}
            style={{
              height: Math.max(5, (100 * worst.latency) / max) + '%',
              backgroundColor: bin.some((r) => r.id === mark)
                ? 'var(--text)'
                : worst.passed
                  ? 'var(--accent)'
                  : 'var(--amber)',
            }}
            onClick={() => show(worst.id)}
          />
        )
      })}
    </div>
  )
}

export function Lab({ s, c, set, view, advanced }: { view?: string; advanced: () => void } & Settings) {
  const [a, configure] = useState<LabInput>(() => snapshot(s))
  const [selected, mark] = useState('')
  const [storageError, warn] = useState(false)
  const [runNumber, ran] = useState(0)
  const [group, filter] = useState(s.industry)
  const mode = labs.find(([id]) => id === view)?.[0] || 'data'
  const path = (scenario: Scenario, id: string) => '#/lab/' + scenario.id + '/' + id
  const output = useMemo(() => experiment(s, c, a), [s, c, a])
  const base = useMemo(
    () => experiment(s, { ...defaults(s), generated: c.generated }, { ...a, validateInputs: false }),
    [s, a, c.generated],
  )
  const { rows, p95, passRate, safetyRate, coverage, errorRate, unitCost, alerts } = output
  const unsafe = rows.filter((r) => r.unsafe).length
  const stats = simulate(s, c)
  const trace = rows.find((r) => r.id === selected) ?? rows.find((r) => !r.passed) ?? rows[0]
  const parts = details(s, c)
  const graph = stats.architecture,
    partKeys = graph.keys
  const comparison = useMemo(() => compareOutage(s, c, a, output), [s, c, a, output])
  const exercise = !c.generated ? workshopFor(s)?.incident : undefined
  const drillNode =
    stats.fault ?? (exercise && graph.byId[exercise.node] ? exercise.node : graph.finops.node)
  const batch = import.meta.env.MODE === 'pages' ? null : evaluationBatch(rows, graph)
  const failed = rows.filter((r) => !r.passed)
  const options = scenarios.filter((x) => group === 'All industries' || x.industry === group)
  const chooseCase = (item: Scenario) => {
    const live = location.hash.split('/')[3]
    location.hash = path(item, labs.find(([id]) => id === live)?.[0] || mode)
  }
  const selectTrace = (id: string) => {
    mark(id)
    if (mode !== 'observe') location.hash = path(s, 'observe')
  }
  const isReady =
    passRate >= a.target &&
    p95 <= c.latency &&
    safetyRate === 100 &&
    unsafe > 0 &&
    errorRate === 0 &&
    c.guardrails &&
    output.reviewCount > 0 &&
    output.reviewed === output.reviewCount &&
    !c.skipReview
  const metriccards = [
    ['Pass rate', percent(passRate), 'Target ' + a.target + '%'],
    ['Sample P95', time(p95), 'Target ' + time(c.latency)],
    ['Service errors', percent(errorRate), rows.filter((r) => r.failed).length + ' failed requests'],
    ['Cost per 1k', '$' + fmt(unitCost * 1000, 3), 'Allocated to attempts'],
  ]
  useEffect(() => {
    try {
      localStorage.setItem('forma-1:experiment:' + s.id, JSON.stringify(a))
    } catch {
      warn(true)
    }
  }, [s, a])

  function exportRun() {
    download(
      s.id + '-run-' + a.seed + '.json',
      JSON.stringify(
        {
          format: 'forma.synthetic.v1',
          scenario: s.id,
          industry: s.industry,
          source: s.source,
          action: s.action,
          metric: s.metric,
          test: s.test,
          configuration: c,
          architecture: graph,
          inputs: a,
          simulated: true,
          checksPassed: isReady,
          outageComparison: comparison,
          ...output,
        },
        null,
        2,
      ),
      'application/json',
    )
  }
  function exportRows() {
    download(
      s.id + '-samples.csv',
      csv([
        [
          'Scenario',
          'Industry',
          'Source',
          'Action',
          'Seed',
          'Request',
          'Synthetic input JSON',
          'Load',
          'Missing',
          'Drift',
          'Unsafe',
          'Blocked',
          'Rejected invalid input',
          'Service error',
          'Passed',
          'Reason',
          'Expected',
          'Simulated decision',
          'Critical path',
          'Latency ms',
          'USD per attempt',
          ...partKeys.map((k) => k + ' ms'),
        ],
        ...rows.map((r) => [
          s.title,
          s.industry,
          r.source,
          s.action,
          a.seed,
          r.id,
          JSON.stringify(r.input),
          r.load,
          r.missing,
          r.drift,
          r.unsafe,
          r.blocked,
          r.quarantined,
          r.failed,
          r.passed,
          r.reason,
          r.expected,
          r.decision,
          r.critical.join(' > '),
          r.latency.toFixed(3),
          r.cost.toFixed(8),
          ...partKeys.map((k) => r.spans[k].toFixed(3)),
        ]),
      ]),
      'text/csv',
    )
  }
  const numberField = (
    k: Exclude<keyof LabInput, 'profile' | 'validateInputs'>,
    text: string,
    min = 0,
    max = 100,
  ) => (
    <label className="input-stack">
      {text}
      <input
        type="number"
        step="1"
        min={min}
        max={max}
        key={k + '-' + a[k]}
        defaultValue={a[k]}
        onBlur={(e) => {
          const v = e.target.valueAsNumber
          if (Number.isFinite(v)) {
            const amount = Math.max(min, Math.min(max, Math.round(v)))
            e.target.value = String(amount)
            configure((old) => ({ ...old, [k]: amount }))
          } else e.target.value = String(a[k])
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur()
        }}
      />
    </label>
  )
  return (
    <main className="lab">
      <div className="hero">
        <div>
          <h1>Simulation lab</h1>
          <p>Run synthetic workloads, check quality and trace failures in one design.</p>
        </div>
        <div className="lab-buttons">
          <a className="outline" href={'#/studio/' + s.id}>
            <Workflow />
            Open architecture
          </a>
          <button className="outline" onClick={exportRun}>
            <Download />
            Run JSON
          </button>
          <button
            className="primary"
            onClick={() => {
              configure((old) => ({ ...old, seed: (old.seed + 1) % 1000000 }))
              ran((i) => i + 1)
              mark('')
            }}
          >
            <RefreshCw />
            Run new sample
          </button>
        </div>
      </div>
      <section className="panel lab-filter">
        <Choice
          name="Industry"
          options={['All industries', ...industries]}
          value={group}
          change={(v) => {
            filter(v)
            if (v !== 'All industries' && s.industry !== v)
              chooseCase(scenarios.find((x) => x.industry === v)!)
          }}
        />
        <Choice
          name="Use case"
          options={options.map((x) => x.id)}
          labels={options.map((x) => x.title)}
          value={s.id}
          change={(v) => chooseCase(options.find((x) => x.id === v)!)}
        />
        <Choice
          name="Cloud provider"
          value={c.provider}
          change={(v) => set({ provider: v as Config['provider'] })}
          options={providers}
        />
        <Choice
          name="Failure injection"
          value={c.failure}
          change={(v) => set({ failure: v as Config['failure'] })}
          options={failures}
        />
        <button className="outline" onClick={advanced}>
          <Settings2 />
          Settings
        </button>
        <div className="lab-intro">
          <span className="tag">{s.family}</span>
          <span>{s.brief}</span>
          <span className="lab-price">{usd(stats.cost)} / month</span>
        </div>
      </section>
      <div className="lab-links panel">
        {labs.map(([id, label, Icon]) => (
          <a
            className={mode === id ? 'chosen' : ''}
            aria-current={mode === id ? 'page' : undefined}
            key={id}
            href={path(s, id)}
          >
            <Icon />
            {label}
          </a>
        ))}
      </div>
      <div className="lab-flex">
        <aside className="panel lab-controls">
          <h2>
            <Layers3 />
            Workload
          </h2>
          <ModelPicker {...{ s, c, set }} />
          <div className="lab-fields">
            <Input c={c} set={set} k="users" />
            <Input c={c} set={set} k="load" />
          </div>
          <Choice
            name="Traffic profile"
            value={a.profile}
            change={(v) => configure({ ...a, profile: v as LabInput['profile'] })}
            options={['Steady', 'Burst', 'Ramp', 'Batch']}
          />
          <div className="lab-fields">
            {numberField('size', 'Records', 1, 1000)}
            {numberField('seed', 'Seed', 0, 999999)}
          </div>
          <label className="input-stack">
            Component outage
            <select
              aria-label="Component outage"
              className="lab-number"
              value={stats.fault ?? ''}
              onChange={(e) => set({ nodeFault: e.target.value || undefined })}
            >
              <option value="">None</option>
              {graph.nodes.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.label}
                </option>
              ))}
            </select>
          </label>
          <h3>Evaluation inputs</h3>
          <div className="lab-fields">
            {numberField('missing', 'Missing data %')}
            {numberField('drift', 'Drift %')}
            {numberField('unsafe', 'Unsafe inputs %')}
            {numberField('target', 'Pass target %', 1, 100)}
          </div>
          <div>
            <label className="switch">
              <span>Reject invalid inputs</span>
              <input
                type="checkbox"
                role="switch"
                checked={a.validateInputs === true}
                onChange={(e) => configure({ ...a, validateInputs: e.target.checked })}
              />
            </label>
            <Toggle c={c} set={set} k="guardrails" />
            <Toggle c={c} set={set} k="failover" />
          </div>
          <button
            className="outline"
            onClick={() => {
              configure(initialLab)
              set({ ...defaults(s), nodeFault: undefined, driverUnits: undefined, skipReview: undefined })
              mark('')
              ran(0)
            }}
          >
            Reset experiment
          </button>
          <p className="muted">
            Updates on change. The seed reproduces the same sample. Each scenario keeps its own settings.
          </p>
          {storageError && <p role="alert">Could not save this experiment locally.</p>}
        </aside>
        <section className="lab-results">
          {batch && (
            <LiveEvaluation key={JSON.stringify([s.id, a, c, batch.body])} batch={batch} mode={mode} />
          )}
          {mode !== 'cost' && (
            <div className="lab-kpis">
              {metriccards.map(([label, num, sub]) => (
                <div key={label} className="panel">
                  <small>{label}</small>
                  <b>{num}</b>
                  <small>{sub}</small>
                </div>
              ))}
            </div>
          )}
          <div className="panel lab-view">
            {mode === 'data' && (
              <>
                <div className="run-heading">
                  <div>
                    <h2>Simulated requests</h2>
                    <p aria-live="polite">
                      {runNumber > 0 ? 'New sample · ' : ''}Seed {a.seed} · {a.profile} traffic ·{' '}
                      {rows.length} synthetic records
                    </p>
                  </div>
                  <button className="outline" onClick={exportRows}>
                    <Download />
                    Data CSV
                  </button>
                </div>
                <Timeline rows={rows} show={selectTrace} mark="" />
                <div className="legend">
                  <span>Slowest request per interval</span>
                  <span>Passed</span>
                  <span>Failed check</span>
                </div>
                <div className="lab-note">
                  <b>Input schema · {s.source}</b>
                  <p>
                    {graph.schema.category} · {graph.schema.choices.join(', ')}
                    <br />
                    {graph.schema.measure} · {fmt(graph.schema.min)} to {fmt(graph.schema.max)}
                  </p>
                  <p>
                    {condition(graph)} → {graph.evaluation.action}
                  </p>
                </div>
                <Samples rows={rows} s={s} trace={selectTrace} />
              </>
            )}
            {mode === 'evals' && (
              <>
                <div className="run-heading">
                  <div>
                    <h2>AI evaluation</h2>
                    <p>
                      {s.title} · {rows.length} synthetic checks
                    </p>
                  </div>
                  <span className={'lab-status ' + (isReady ? 'pass' : 'fail')}>
                    {isReady ? <CheckCircle2 /> : <TriangleAlert />}
                    {isReady ? 'Checks passed' : 'Review needed'}
                  </span>
                </div>
                <div className="lab-note">
                  <b>Review rule · {graph.evaluation.name}</b>
                  <p>
                    {condition(graph)} → {graph.evaluation.action}
                  </p>
                  <p>
                    {output.reviewed} of {output.reviewCount} required reviews routed
                  </p>
                  <button
                    className="outline"
                    aria-pressed={Boolean(c.skipReview)}
                    onClick={() => set({ skipReview: !c.skipReview })}
                  >
                    {c.skipReview ? 'Restore review routing' : 'Simulate missed reviews'}
                  </button>
                </div>
                <div className="lab-note">
                  <b>Business success measure</b>
                  <p>{s.metric}.</p>
                  <b>Acceptance test</b>
                  <p>{s.test}</p>
                  <small>
                    Validate separately with labeled examples. This simulator never sends data to a model.
                  </small>
                </div>
                <div className="table-clip">
                  <table>
                    <thead>
                      <tr>
                        <th>Synthetic check</th>
                        <th>Baseline</th>
                        <th>Current</th>
                        <th>Target</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[
                        ['Pass rate', percent(base.passRate), percent(passRate), '≥ ' + a.target + '%'],
                        ['Data completeness', percent(base.coverage), percent(coverage), 'Diagnostic'],
                        [
                          'Unsafe inputs blocked',
                          unsafe ? percent(base.safetyRate) : 'Untested',
                          unsafe ? percent(safetyRate) : 'Untested',
                          '100%',
                        ],
                        [
                          'Review routing',
                          base.reviewCount ? base.reviewed + ' / ' + base.reviewCount : 'Untested',
                          output.reviewCount ? output.reviewed + ' / ' + output.reviewCount : 'Untested',
                          'All required',
                        ],
                        ['Service errors', percent(base.errorRate), percent(errorRate), '0%'],
                        ['P95 latency', time(base.p95), time(p95), '≤ ' + time(c.latency)],
                        ['Guardrails', 'On', c.guardrails ? 'On' : 'Off', 'On'],
                      ].map(([key, b, t, v]) => (
                        <tr key={key}>
                          <td>{key}</td>
                          <td>{b}</td>
                          <td>{t}</td>
                          <td>{v}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p>
                  Baseline uses this scenario’s original design with the same data seed, profile and
                  injected data conditions, with input rejection off. A correct refusal passes. Turn on
                  Reject invalid inputs to quarantine missing or shifted records before inference.
                </p>
                <details className="lab-note assertion-details">
                  <summary>Results by check</summary>
                  <p>
                    Each check counts eligible requests only. A single request can fail several checks. Open
                    the first failure to inspect its trace.
                  </p>
                  <div className="table-clip">
                    <table aria-label="Results by check">
                      <thead>
                        <tr>
                          <th>Check</th>
                          <th>Passed / tested</th>
                          <th>First failure</th>
                        </tr>
                      </thead>
                      <tbody>
                        {output.criteria.map((item) => (
                          <tr key={item.name}>
                            <td>{item.name}</td>
                            <td>{item.tested ? item.passed + ' / ' + item.tested : 'Untested'}</td>
                            <td>
                              {item.firstFailure ? (
                                <button
                                  className="trace-link"
                                  onClick={() => selectTrace(item.firstFailure!)}
                                >
                                  {item.firstFailure}
                                </button>
                              ) : (
                                '—'
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </details>
                <h3>{failed.length} failed checks</h3>
                {Array.from(new Set(failed.map((r) => r.reason))).map((reason) => (
                  <div key={reason} className="case-row">
                    <span>{reason}</span>
                    <b>{failed.filter((r) => r.reason === reason).length}</b>
                    <button
                      className="trace-link"
                      onClick={() => selectTrace(failed.find((r) => r.reason === reason)!.id)}
                    >
                      Inspect trace →
                    </button>
                  </div>
                ))}
                {!failed.length && (
                  <p>All sampled requests passed. Include unsafe cases to assess blocking.</p>
                )}
                <div className="lab-note">
                  <b>Risk to review</b>
                  <p>{s.risk}</p>
                </div>
              </>
            )}
            {mode === 'observe' && (
              <>
                <div className="run-heading">
                  <div>
                    <h2>Request traces</h2>
                    <p>
                      P50 {time(percentile(rows, 0.5))} · P95 {time(p95)} · P99{' '}
                      {time(percentile(rows, 0.99))}
                    </p>
                  </div>
                  <select aria-label="Trace ID" value={trace.id} onChange={(e) => mark(e.target.value)}>
                    {rows.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.id} · {time(r.latency)}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="lab-note">
                  <b>{graph.monitoring.signal}</b>
                  <p className={output.thresholdExceeded ? 'fail' : ''}>
                    {parts[graph.monitoring.node][0]} ·{' '}
                    {output.monitoredP95 === null ? 'No active spans' : time(output.monitoredP95) + ' P95'}{' '}
                    · Alert above {time(graph.monitoring.thresholdMs)}
                  </p>
                </div>
                <section className="lab-note" aria-label="Outage replay">
                  <div className="run-heading">
                    <b>Outage replay · {graph.byId[drillNode].label}</b>
                    <button
                      className="outline"
                      disabled={!comparison && !stats.parts[drillNode].demand}
                      onClick={() => {
                        set({ nodeFault: comparison ? undefined : drillNode })
                        mark('')
                      }}
                    >
                      {comparison ? 'Restore component' : 'Run outage'}
                    </button>
                  </div>
                  {comparison ? (
                    <p aria-live="polite">
                      <strong>{comparison.additionalFailures} additional failures</strong> across{' '}
                      {comparison.attempts} requests. {comparison.failuresWithOutage} failed with this
                      outage and {comparison.failuresWithoutOutage} without it. Both runs use seed {a.seed}{' '}
                      and the same workload.
                      {comparison.firstAffected && (
                        <>
                          {' '}
                          <button className="trace-link" onClick={() => mark(comparison.firstAffected!)}>
                            View {comparison.firstAffected}
                          </button>
                        </>
                      )}
                    </p>
                  ) : (
                    <p>
                      {stats.parts[drillNode].demand
                        ? 'Compare the same requests with this component offline. All other settings stay fixed.'
                        : 'No traffic reaches this component. Reduce cache hits or select an active component.'}
                    </p>
                  )}
                  {exercise?.node === drillNode && (
                    <p>
                      <b>Recovery check</b> · {exercise.recovery}
                    </p>
                  )}
                </section>
                <Timeline rows={rows} show={mark} mark={trace.id} />
                <div className="legend">
                  <span>Select a bar to inspect a slow request</span>
                  <span>Passed</span>
                  <span>Failed check</span>
                </div>
                <div className="run-heading">
                  <h3>
                    {trace.id} · {time(trace.latency)} · {fmt(trace.load, 2)}×
                  </h3>
                  <strong className={trace.passed ? 'pass' : 'fail'}>{trace.reason}</strong>
                </div>
                <p>
                  {trace.source} → {s.action} ·{' '}
                  {trace.quarantined
                    ? 'Rejected before inference'
                    : trace.blocked
                      ? 'Blocked'
                      : trace.failed
                        ? 'Failed'
                        : trace.spans.model
                          ? 'Model path'
                          : 'Cached response'}{' '}
                  · {'$' + fmt(trace.cost, 7)} allocated
                </p>
                <p>
                  Expected {trace.expected} · Observed {trace.decision}
                  {trace.needsReview ? ' · ' + graph.evaluation.action : ''}
                </p>
                {trace.stoppedAt && (
                  <p className="fail">
                    Failure at {parts[trace.stoppedAt][0]}. Dependent operations were skipped.
                  </p>
                )}
                <details className="sample-input">
                  <summary>Inspect synthetic input</summary>
                  <pre>{JSON.stringify(trace.input, null, 2)}</pre>
                </details>
                <h3>Trace waterfall</h3>
                <p>Highlighted spans form the critical path. Parallel branches overlap.</p>
                <div className="spans">
                  {partKeys.map((k) => (
                    <div className="span" key={k}>
                      <span title={parts[k][1]}>{parts[k][0]}</span>
                      <div>
                        <i
                          style={{
                            marginLeft: (100 * trace.starts[k]) / (trace.latency || 1) + '%',
                            backgroundColor:
                              trace.stoppedAt === k
                                ? 'var(--red)'
                                : trace.critical.includes(k)
                                  ? 'var(--accent)'
                                  : 'var(--subtle)',
                            width: (100 * trace.spans[k]) / (trace.latency || 1) + '%',
                          }}
                        />
                      </div>
                      <b>{trace.spans[k] ? time(trace.spans[k]) : 'Skipped'}</b>
                    </div>
                  ))}
                </div>
                <h3>Alerts and checks</h3>
                {alerts.length ? (
                  <ul>
                    {alerts.map((t) => (
                      <li key={t}>{t}</li>
                    ))}
                  </ul>
                ) : (
                  <p>No sample alerts.</p>
                )}
                <p>{stats.tips[0]}</p>
              </>
            )}
            {mode === 'cost' && (
              <>
                <div className="run-heading">
                  <div>
                    <h2>FinOps</h2>
                    <p>
                      Monthly planning uses sustained traffic and the configured peak. The sample profile
                      applies to traces and evaluations only.
                    </p>
                  </div>
                </div>
                <FinOps {...{ s, c, set }} />
              </>
            )}
          </div>
          <p className="muted lab-disclaimer">
            The simulator uses synthetic records and planning estimates.{' '}
            {import.meta.env.MODE !== 'pages' &&
              'Live model results appear separately when you request them.'}
          </p>
        </section>
      </div>
    </main>
  )
}

import { useState } from 'react'
import { Check, Download, Undo2 } from 'lucide-react'
import type { Scenario } from './catalog'
import { simulate, models, updateConfig, type Config } from './engine'
import { details, download, fmt, providers, time } from './design'
import './finops.css'

const money = (n: number) =>
  n.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: n > 0 && n < 0.1 ? 5 : 2,
  })
const delta = (n: number) => (Math.abs(n) < 0.005 ? '$0.00' : (n > 0 ? '+' : '−') + money(Math.abs(n)))
const scale = (n: number) => n.toLocaleString('en-US', { notation: 'compact', maximumFractionDigits: 2 })
const swatches = ['--accent', '--blue', '--green', '--amber', '--red', '--subtle', '--brand', '--muted']
// Bump this ID when the workshop price tables or service factors change.
const rateCard = 'workshop-usd-v1'
// A generated driver name is untrusted spreadsheet text, even inside a quoted CSV cell.
const driverLabel = (name: string) => (/^[=+@-]/.test(name.trimStart()) ? "'" + name : name)

type Props = { s: Scenario; c: Config; set: (patch: Partial<Config>) => void }

export function FinOps({ s, c, set }: Props) {
  const [previous, remember] = useState<Config | null>(null)
  const [message, say] = useState('')
  const demand = c.users * c.requests * c.load * 30
  const model = models.find((m) => m.name === c.model)!
  // Preview the same transition the studio applies. A changed graph can drop
  // the selected component or replace its driver with a different work unit.
  const preview = (patch: Partial<Config>) => simulate(s, updateConfig(s, c, patch))
  const quotes = providers.map((provider) => {
    const config = updateConfig(s, c, { provider })
    const result = simulate(s, config)
    // A stress estimate. No distribution of off-peak error rates is available.
    const successful = demand * Math.max(0, 1 - result.error / 100)
    return {
      provider,
      config,
      result,
      successful,
      unit: successful > 0 ? (1000 * result.cost) / successful : null,
    }
  })
  const current = quotes.find((x) => x.provider === c.provider)!
  const r = current.result
  const over = r.cost - c.budget
  const used = (r.cost / c.budget) * 100
  const max = Math.max(...quotes.map((x) => x.result.cost))
  const names = details(s, c)
  const partKeys = r.architecture.keys
  const driver = r.architecture.finops
  const parts = partKeys
    .filter((k) => r.parts[k].cost > 0)
    .sort((a, b) => r.parts[b].cost - r.parts[a].cost)
  const options: { title: string; note: string; patch: Partial<Config> }[] = []
  if (s.family !== 'ML' && c.output >= 80) {
    const output = Math.floor(c.output * 0.8)
    options.push({
      title: 'Limit output to ' + fmt(output) + ' tokens',
      patch: { output },
      note: 'Check that shorter responses still contain required facts.',
    })
  }
  if (s.family === 'RAG' && c.cache > 0 && c.cache < 60 && c.failure !== 'Cache offline') {
    const cache = Math.min(60, c.cache + 10)
    options.push({
      title: 'Test a ' + cache + '% cache hit rate',
      patch: { cache },
      note: 'Verify reuse within the same tenant and access scope.',
    })
  }
  const size = Math.max(
    1,
    Math.ceil(
      (Math.max(...partKeys.filter((k) => k !== 'model').map((k) => r.parts[k].util)) * c.replicas) / 80,
    ),
  )
  if (size < c.replicas)
    options.push({
      title: 'Run ' + size + ' service replica' + (size === 1 ? '' : 's'),
      patch: { replicas: size },
      note: 'Target at most 80% service use. Test failover before resizing.',
    })
  // Compare compatible billing profiles. A cheaper model still needs a quality review.
  const cheaper = models
    .filter((m) => m.ml === (s.family === 'ML') && m.name !== c.model)
    .map((m) => ({ model: m.name, result: preview({ model: m.name }) }))
    .filter((x) => x.result.error === 0 && x.result.latency <= c.latency)
    .sort((a, b) => a.result.cost - b.result.cost)[0]
  if (cheaper && c.model !== 'MobileNetV3' && cheaper.model !== 'MobileNetV3')
    options.push({
      title: 'Benchmark ' + cheaper.model,
      patch: { model: cheaper.model },
      note: 'Validate model suitability and quality on the same evaluation set.',
    })
  const savings = options
    .map((o) => ({ ...o, after: preview(o.patch) }))
    .filter(
      (o) =>
        o.after.cost < r.cost && o.after.error === 0 && o.after.util < 100 && o.after.latency <= c.latency,
    )
    .sort((a, b) => a.after.cost - b.after.cost)
    .slice(0, 2)

  function apply(patch: Partial<Config>) {
    const next = preview(patch)
    remember({ ...c })
    say('Design updated. Monthly change ' + delta(next.cost - r.cost) + '.')
    set(patch)
  }

  function exportCosts() {
    const columns = [...new Set(quotes.flatMap((q) => q.result.architecture.keys))]
    const fields = [
      'scenario',
      'deployment',
      'current',
      'model',
      'users_per_day',
      'requests_per_user_day',
      'peak_factor',
      'input_tokens_per_call',
      'output_tokens_per_call',
      'latency_target_ms',
      'demand_30d',
      'peak_error_percent',
      'expected_successes_30d_at_peak_error_rate',
      'usd_per_1000_successes',
      'monthly_usd',
      'budget_usd',
      'budget_used_percent',
      'over_budget_usd',
      'change_from_current_usd',
      'p95_ms',
      'peak_utilization_percent',
      'fault',
      'component_outage',
      'load',
      'cache_hit_percent',
      'replicas',
      'quota',
      'guardrails',
      'failover',
      'driver_node',
      'units_per_call',
      'monthly_units',
      'rate_basis',
      'rate_card',
      'period_days',
      'model_rate_source',
      'input_usd_per_million_tokens',
      'output_usd_per_million_tokens',
      'usd_per_million_predictions',
      'driver_label',
      'driver_units_source',
      'driver_rate_source',
      'service_factor_source',
      'driver_usd_per_million_units',
      'driver_fixed_usd_30d',
      ...columns.map((k) => k + '_usd'),
    ]
    const rows = quotes.map(({ provider, config, result: q, successful, unit }) => [
      s.id,
      provider,
      provider === c.provider,
      c.model,
      c.users,
      c.requests,
      c.peak,
      s.family === 'ML' ? '' : c.input,
      s.family === 'ML' ? '' : c.output,
      c.latency,
      demand,
      q.error.toFixed(6),
      successful.toFixed(3),
      unit?.toFixed(8) ?? '',
      q.cost,
      c.budget,
      ((q.cost / c.budget) * 100).toFixed(3),
      (q.cost - c.budget).toFixed(2),
      (q.cost - r.cost).toFixed(2),
      q.latency.toFixed(2),
      q.util.toFixed(2),
      c.failure,
      q.fault ?? '',
      c.load,
      c.cache,
      c.replicas,
      c.quota,
      c.guardrails,
      c.failover,
      q.architecture.finops.node,
      q.expense.units,
      q.expense.volume,
      'synthetic',
      rateCard,
      30,
      'src/engine.ts#models',
      model.ml ? '' : model.input,
      model.ml ? '' : model.output,
      model.ml ? model.input : '',
      driverLabel(q.architecture.finops.driver),
      config.driverUnits !== undefined ? 'override' : config.generated ? 'generated plan' : 'local plan',
      'src/architecture.ts#operations',
      'src/engine.ts#providerFactors',
      q.expense.rate,
      q.expense.setup,
      ...columns.map((k) => q.parts[k]?.cost ?? 0),
    ])
    const csv = [fields, ...rows]
      .map((row) => row.map((value) => '"' + String(value).replaceAll('"', '""') + '"').join(','))
      .join('\r\n')
    download(s.id + '-finops.csv', csv + '\r\n', 'text/csv;charset=utf-8')
  }

  return (
    <div className="finops">
      <div className="fo-heading">
        <div>
          <strong>{s.title}</strong>
          <small>
            {c.model} · {fmt(c.load, 2)}× load ·{' '}
            {[c.failure !== 'None' && c.failure, r.fault && r.architecture.byId[r.fault].label + ' offline']
              .filter(Boolean)
              .join(' · ') || 'Normal conditions'}
          </small>
        </div>
        <button className="outline" onClick={exportCosts}>
          <Download />
          Export CSV
        </button>
      </div>
      <div className="fo-summary">
        <div>
          <small>30-day estimate</small>
          <b>{money(r.cost)}</b>
          <small>
            {c.provider} · {scale(demand)} requests
          </small>
        </div>
        <div>
          <small>Budget used · ${fmt(c.budget, 0)}</small>
          <b className={over > 0 ? 'fo-negative' : ''}>{fmt(used)}%</b>
          <small>
            {money(Math.abs(over))} {over > 0 ? 'over budget' : 'remaining'}
          </small>
          <div className="fo-track">
            <i
              style={{
                width: Math.min(100, used) + '%',
                background: over > 0 ? 'var(--red)' : 'var(--green)',
              }}
            />
          </div>
        </div>
        <div>
          <small>Per 1,000 successes</small>
          <b>{current.unit === null ? 'Unavailable' : money(current.unit)}</b>
          <small>{scale(current.successful)} successful requests</small>
        </div>
      </div>
      <section className="lab-note">
        <p>
          Synthetic rates ({rateCard}) · {c.model} ·{' '}
          {model.ml
            ? money(model.input) + ' per million predictions'
            : money(model.input) +
              ' per million input tokens and ' +
              money(model.output) +
              ' per million output tokens'}
        </p>
        <h3>
          {driver.driver} · {names[driver.node][0]}
        </h3>
        <p>
          {fmt(r.expense.volume)} monthly units × {money(r.expense.rate)} per million +{' '}
          {money(r.expense.setup)} fixed = <b>{money(r.parts[driver.node].cost)}</b>
        </p>
        <div className="driver-row">
          <label>
            Work units per call{' '}
            <input
              key={driver.node + ':' + r.expense.units}
              className="lab-number"
              type="number"
              min="0.01"
              max="1000"
              step="any"
              defaultValue={r.expense.units}
              onBlur={(e) => {
                if (e.target.validity.valid && e.target.value) set({ driverUnits: e.target.valueAsNumber })
                else e.target.value = String(r.expense.units)
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') e.currentTarget.blur()
              }}
            />
          </label>
          <button className="outline" onClick={() => set({ driverUnits: undefined })}>
            Use plan estimate
          </button>
        </div>
      </section>
      {r.error > 0 && (
        <p className="fo-warning">
          Peak errors affect {fmt(r.error, 2)}% of requests. Unit costs assume this rate lasts all month.
          The estimate charges for all offered traffic.
        </p>
      )}
      <section>
        <h3>Deployment comparison</h3>
        <div className="fo-comparison">
          <div className="fo-row fo-labels">
            <span>Deployment</span>
            <span>Monthly</span>
            <span>Per 1k successes</span>
            <span>Change</span>
            <span />
          </div>
          {quotes.map(({ provider, result: q, unit }) => {
            const change = q.cost - r.cost
            const selected = c.provider === provider
            return (
              <div key={provider} className={'fo-row' + (selected ? ' fo-active' : '')}>
                <div className="fo-provider">
                  <strong>{provider}</strong>
                  <div className="fo-track">
                    <i style={{ width: (q.cost / max) * 100 + '%' }} />
                  </div>
                </div>
                <span>
                  <small>Monthly</small>
                  {money(q.cost)}
                </span>
                <span>
                  <small>Per 1k successes</small>
                  {unit === null ? 'Unavailable' : money(unit)}
                </span>
                <span className={change < 0 ? 'fo-positive' : change > 0 ? 'fo-negative' : ''}>
                  <small>Change</small>
                  {delta(change)}
                </span>
                {selected ? (
                  <strong className="fo-selected">
                    <Check size={15} />
                    Current
                  </strong>
                ) : (
                  <button
                    className="outline"
                    aria-label={'Use ' + provider}
                    onClick={() => apply({ provider })}
                  >
                    Use
                  </button>
                )}
              </div>
            )
          })}
        </div>
        <p>
          Each row uses the same workload and model. Change is relative to {c.provider}. Unit cost divides
          the monthly total by successful requests, then multiplies by 1,000.
          {quotes.some((q) => q.result.architecture.finops.node !== driver.node) &&
            ' A deployment with a different cost driver uses its own planned work units.'}
        </p>
      </section>
      {previous && (
        <div className="fo-update">
          <span role="status">{message}</span>
          <button
            className="ghost"
            onClick={() => {
              set(previous)
              remember(null)
            }}
          >
            <Undo2 />
            Undo
          </button>
        </div>
      )}
      <section>
        <h3>Cost breakdown</h3>
        <div className="fo-bar" aria-hidden="true">
          {parts.map((k, i) => (
            <i
              key={k}
              style={{
                width: (r.parts[k].cost / r.cost) * 100 + '%',
                background: 'var(' + swatches[i % swatches.length] + ')',
              }}
            />
          ))}
        </div>
        <div className="fo-legend">
          {parts.map((k, i) => (
            <div key={k}>
              <i style={{ background: 'var(' + swatches[i % swatches.length] + ')' }} />
              <span>{names[k][0]}</span>
              <b>{money(r.parts[k].cost)}</b>
            </div>
          ))}
        </div>
      </section>
      <section>
        <h3>Potential savings</h3>
        {savings.length > 0 ? (
          <div className="fo-options">
            {savings.map((o) => (
              <div key={o.title}>
                <strong>{o.title}</strong>
                <p>{o.note}</p>
                <small>
                  {money(o.after.cost)} per month · P95 {time(o.after.latency)}
                </small>
                <div className="fo-apply">
                  <b className="fo-positive">Save {money(r.cost - o.after.cost)}/mo</b>
                  <button
                    className="outline"
                    aria-label={'Apply ' + o.title}
                    onClick={() => apply(o.patch)}
                  >
                    Apply
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p>
            No tested adjustment lowered cost while meeting latency and capacity targets without errors.
            Compare deployment estimates above.
          </p>
        )}
        <p>
          These projections use illustrative rates. Savings are estimated independently and may change after
          each adjustment. Verify regional availability, contract terms, transition costs and quality before
          deployment.
        </p>
      </section>
    </div>
  )
}

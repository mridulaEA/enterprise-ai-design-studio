import type { Scenario } from './catalog'
import { fmt, time, usd } from './design'
import { models, simulate, type Config } from './engine'
import './model-review.css'

type Props = { s: Scenario; c: Config; set: (patch: Partial<Config>) => void }

const precise = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format
const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 2 })
const amount = (value: number) => value >= 100_000 ? '$' + compact.format(value) : usd(value)
const quantity = (value: number) => value >= 1_000_000 ? fmt(value / 1_000_000, 5) + 'M' : fmt(value, 3)

export function ModelReview({ s, c, set }: Props) {
  const options = models.filter(m => m.ml === (s.family === 'ML'))
  const model = options.find(m => m.name === c.model) ?? options[0]!
  const current = simulate(s, c)
  const total = current.parts.model.cost
  // Let the engine apply the provider factor and line-item rounding.
  const usage = c.failover ? simulate(s, { ...c, failover: false }).parts.model.cost : total
  const monthly = c.users * c.requests * c.load * 30
  const uncached = c.failure === 'Cache offline' ? 100 : 100 - c.cache
  const perRequest = s.family === 'Agents' ? 2 : 1
  const calls = monthly * uncached / 100 * perRequest
  const items: [string, number, number][] = model.ml
    ? [['Predictions', calls, model.input]]
    : [['Input tokens', calls * c.input, model.input], ['Output tokens', calls * c.output, model.output]]

  return (
    <section className="model-review" aria-label="Model pricing and alternatives">
      <div className="model-bill">
        <div className="model-bill-heading" aria-live="polite" aria-atomic="true">
          <strong>{model.name} · 30 days</strong>
          <strong>{precise(total)}</strong>
        </div>
        <div className="model-volume">
          {quantity(monthly)} requests × {uncached}% uncached
          {perRequest > 1 && ' × 2 calls per request'} = {quantity(calls)} {model.ml ? 'predictions' : 'calls'}
        </div>
        {items.map(([label, count, rate]) => (
          <div className="model-bill-line" key={label}>
            <span>{label}</span>
            <span title={fmt(count, 3)}>{quantity(count)} × {precise(rate)} / 1M</span>
            <b>{precise(count * rate / 1_000_000)}</b>
          </div>
        ))}
        <div className="model-bill-sum">
          <span>Usage <b>{precise(usage)}</b></span>
          <span>Standby <b>{precise(total - usage)}</b></span>
        </div>
      </div>
      <table>
        <caption>Compare total system cost</caption>
        <thead>
          <tr>
            <th scope="col">Model</th>
            <th scope="col">Monthly</th>
            <th scope="col">Change</th>
            <th scope="col">P95</th>
            <th scope="col" aria-label="Selection" />
          </tr>
        </thead>
        <tbody>
          {options.map(({ name }) => {
            const active = name === model.name
            const result = active ? current : simulate(s, { ...c, model: name })
            const diff = Math.round((result.cost - current.cost) * 100) / 100
            const sign = diff > 0 ? '+' : diff < 0 ? '−' : ''
            return (
              <tr key={name} className={active ? 'model-active' : undefined}>
                <th scope="row">{name}</th>
                <td title={precise(result.cost)}>{amount(result.cost)}</td>
                <td className={diff < 0 ? 'model-saving' : 'model-change'} title={sign + precise(Math.abs(diff))}>
                  {active ? '—' : sign + amount(Math.abs(diff))}
                </td>
                <td>{time(result.latency)}</td>
                <td>
                  <button
                    type="button"
                    aria-label={active ? `Current model ${name}` : `Use ${name}`}
                    aria-pressed={active}
                    onClick={() => { if (!active) set({ model: name }) }}
                  >
                    {active ? 'Current' : 'Use'}
                  </button>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <p>Change shows the difference from the current monthly estimate. Rates are illustrative. Check model availability and quality before switching.</p>
    </section>
  )
}

import { useState, type CSSProperties } from 'react'
import {
  ArrowUpRight,
  ChevronDown,
  Cloud,
  Cpu,
  Users,
  SlidersHorizontal,
  RotateCcw,
  TriangleAlert,
  Settings2,
  ChartNoAxesCombined,
  Timer,
  Activity,
  Coins,
} from 'lucide-react'
import { models, simulate, type Config } from './engine'
import { providers, failures, fmt, usd, time, fields, type Result } from './design'
import type { Scenario } from './catalog'
export type SetConfig = (v: Partial<Config>) => void
export type Settings = { c: Config; set: SetConfig; s: Scenario }

export function Input({
  c,
  set,
  k,
  icon = false,
}: {
  c: Config
  set: SetConfig
  k: keyof typeof fields
  icon?: boolean
}) {
  const [label, min, max] = fields[k]
  const [draft, update] = useState<string>()
  const apply = () => {
    if (draft !== undefined && draft.trim() && Number.isFinite(+draft)) {
      const n = Math.min(max, Math.max(min, +draft))
      set({ [k]: k === 'load' ? Math.round(n * 10) / 10 : Math.round(n) })
    }
    update(undefined)
  }
  return (
    <label className="input-stack">
      {label}
      <span className="field">
        {icon && <Users />}
        <input
          aria-label={label}
          type="text"
          inputMode={k === 'load' ? 'decimal' : 'numeric'}
          value={draft ?? fmt(c[k])}
          onFocus={(e) => {
            update(String(c[k]))
            e.target.select()
          }}
          onChange={(e) => update(e.target.value.replace(/,/g, ''))}
          onBlur={apply}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              e.currentTarget.blur()
            }
            if (e.key === 'Escape') update(undefined)
          }}
        />
      </span>
    </label>
  )
}
export function Choice({
  name,
  options,
  labels,
  value,
  change,
  icon,
}: {
  name: string
  options: readonly string[]
  labels?: readonly string[]
  value: string
  change: (v: string) => void
  icon?: React.ReactNode
}) {
  return (
    <label className="input-stack">
      {name}
      <span className="field">
        {icon}
        <select aria-label={name} value={value} onChange={(e) => change(e.target.value)}>
          {options.map((v, i) => (
            <option value={v} key={v}>
              {labels?.[i] ?? v}
            </option>
          ))}
        </select>
        <ChevronDown className="arrow" />
      </span>
    </label>
  )
}
export function ModelPicker({ c, s, set }: Settings) {
  return (
    <Choice
      name={s.family === 'ML' ? 'Prediction model' : 'Language model'}
      value={c.model}
      change={(v) => set({ model: v })}
      options={models.filter((m) => m.ml === (s.family === 'ML')).map((m) => m.name)}
      icon={<Cpu />}
    />
  )
}
export function Controls({
  s,
  c,
  set,
  reset,
  advanced,
}: Settings & { reset: () => void; advanced: () => void }) {
  return (
    <aside className="panel control-panel">
      <div className="section-heading">
        <SlidersHorizontal />
        <h2>Simulation controls</h2>
        <button aria-label="Reset settings" title="Reset settings" className="icon" onClick={reset}>
          <RotateCcw />
        </button>
      </div>
      <div className="form-body">
        <Input {...{ c, set }} k="users" icon />
        <div className="load">
          <div>
            <label htmlFor="load">Load multiplier</label>
            <output>{c.load.toFixed(1)}×</output>
          </div>
          <input
            type="range"
            id="load"
            aria-label="Load multiplier"
            min="0.1"
            max="20"
            step="0.1"
            value={c.load}
            style={{ '--fill': ((c.load - 0.1) / 19.9) * 100 + '%' } as CSSProperties}
            onChange={(e) => set({ load: +e.target.value })}
          />
          <div className="ticks">
            {[0.1, 5, 10, 15, 20].map((x) => (
              <button key={x} onClick={() => set({ load: x })}>
                {x}×
              </button>
            ))}
          </div>
        </div>
        <Choice
          name="Cloud provider"
          value={c.provider}
          change={(v) => set({ provider: v as Config['provider'] })}
          options={providers}
          icon={<Cloud />}
        />
        <ModelPicker {...{ s, c, set }} />
        <Choice
          name="Failure injection"
          value={c.failure}
          change={(v) => set({ failure: v as Config['failure'] })}
          options={failures}
          icon={<TriangleAlert />}
        />
        <button className="outline advanced" onClick={advanced}>
          <Settings2 />
          Advanced settings
        </button>
      </div>
    </aside>
  )
}
export function Toggle({ c, set, k }: { c: Config; set: SetConfig; k: 'failover' | 'guardrails' }) {
  return (
    <label className="switch">
      <span>{k === 'failover' ? 'Standby model failover' : 'Guardrails'}</span>
      <input
        type="checkbox"
        role="switch"
        checked={c[k]}
        onChange={(e) => set({ [k]: e.target.checked })}
      />
    </label>
  )
}
export function Advanced({ c, set, s }: Settings) {
  const keys = (Object.keys(fields) as (keyof typeof fields)[]).filter(
    (k) => s.family !== 'ML' || (k !== 'input' && k !== 'output'),
  )
  return (
    <>
      <p>
        Changes update the design immediately. Service replicas scale the application and its supporting
        services together.
      </p>
      <div className="two-grid">
        {keys.map((k) => (
          <Input {...{ c, set, k }} key={k} />
        ))}
      </div>
      <div className="paired">
        <Toggle {...{ c, set }} k="guardrails" />
        <Toggle {...{ c, set }} k="failover" />
      </div>
      <p className="muted">
        Peak traffic multiplies the daily average. One quota unit allows{' '}
        {s.family === 'ML' ? '24 predictions per second' : '1.2 million tokens per minute'}. Only cache
        responses that can be safely reused.
      </p>
    </>
  )
}
export const metrics = [
  { k: 'cost', name: 'Monthly cost', color: 'var(--accent)', icon: Coins, format: usd },
  { k: 'latency', name: 'P95 latency', color: 'var(--green)', icon: Timer, format: time },
  {
    k: 'rps',
    name: 'Peak demand',
    color: 'var(--blue)',
    icon: Activity,
    format: (x: number) => fmt(x, 2) + ' req/s',
  },
  {
    k: 'util',
    name: 'Peak utilization',
    color: 'var(--amber)',
    icon: ChartNoAxesCombined,
    format: (x: number) => fmt(x) + '%',
  },
] as const

// A shared 24-hour shape representing relative demand. Cost uses the
// variable hourly spend plus a pro-rata allocation of fixed monthly costs.
export const shape = [
  0.2, 0.24, 0.21, 0.19, 0.26, 0.23, 0.28, 0.21, 0.24, 0.22, 0.29, 0.31, 0.29, 0.33, 0.43, 0.42, 0.52, 0.57,
  0.54, 0.69, 0.64, 0.61, 0.76, 0.68, 0.84, 0.72, 0.67, 0.59, 0.61, 0.7, 0.68, 0.72, 0.85, 0.83, 0.92, 0.87,
  0.78, 0.81, 0.91, 1, 0.96, 0.84, 0.88, 0.79, 0.73, 0.75, 0.68, 0.59,
]
export function sweep(s: Scenario, c: Config) {
  return shape.map((f) => simulate(s, { ...c, load: c.load * f }))
}
export function Sparkline({ values }: { values: number[] }) {
  const lo = Math.min(...values),
    hi = Math.max(...values)
  const pts = values.map((v, i) => [(i * 128) / (values.length - 1), 36 - ((v - lo) / (hi - lo || 1)) * 30])
  const d = 'M' + pts.map(([x, y]) => x.toFixed(1) + ',' + y.toFixed(1)).join(' L')
  return (
    <svg className="spark" viewBox="0 0 130 44" preserveAspectRatio="none" aria-hidden>
      <path d={d + ' V44 H0Z'} fill="currentColor" opacity=".09" />
      <path
        d={d}
        stroke="currentColor"
        strokeWidth="1.7"
        fill="none"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}
export function Metrics({
  s,
  c,
  r,
  open,
}: {
  s: Scenario
  c: Config
  r: Result
  open: (i: number) => void
}) {
  const samples = sweep(s, c)
  return (
    <section aria-label="Modeled performance" className="metrics">
      {metrics.map(({ k, name, color, icon: Icon, format }, i) => (
        <button
          key={k}
          className="panel metric"
          onClick={() => open(i)}
          style={{ '--ink': color } as CSSProperties}
        >
          <span className="metric-label">
            <Icon />
            {name}
            <ArrowUpRight />
          </span>
          <span className="metric-content">
            <strong>{format(r[k])}</strong>
            <Sparkline values={samples.map((x) => x[k])} />
          </span>
        </button>
      ))}
    </section>
  )
}

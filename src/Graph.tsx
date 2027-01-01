import { useState, useRef, useEffect } from 'react'
import {
  Activity,
  BrainCircuit,
  Database,
  Frame,
  KeyRound,
  Layers3,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  ShieldCheck,
  Users,
  Waypoints,
  Workflow,
} from 'lucide-react'
import { details, fmt, usd, partKeys, type Result } from './design'
import type { Config, Part } from './engine'
import type { Scenario } from './catalog'

export const icons = {
  client: Users,
  gateway: Waypoints,
  identity: KeyRound,
  guard: ShieldCheck,
  app: Workflow,
  model: BrainCircuit,
  cache: Layers3,
  data: Database,
  monitor: Activity,
}
export const colors = {
  client: '#80a7f8',
  gateway: '#52baff',
  identity: '#f6b760',
  guard: '#3cdaa7',
  app: '#ab8aff',
  model: '#38d8be',
  cache: '#f48b96',
  data: '#71a4ff',
  monitor: '#f39bc9',
}
const wide: Record<Part, [number, number]> = {
  client: [120, 234],
  gateway: [373, 234],
  identity: [373, 74],
  cache: [373, 394],
  app: [626, 234],
  guard: [626, 74],
  data: [626, 394],
  model: [879, 234],
  monitor: [879, 394],
}
const wideEdges: [Part, Part, string][] = [
  ['client', 'gateway', 'M221 234H272'],
  ['gateway', 'app', 'M474 234H525'],
  ['app', 'model', 'M727 234H778'],
  ['gateway', 'identity', 'M373 193V115'],
  ['gateway', 'cache', 'M373 275V353'],
  ['app', 'guard', 'M626 193V115'],
  ['app', 'data', 'M626 275V353'],
  ['app', 'monitor', 'M685 275V300Q685 314 699 314H865Q879 314 879 328V353'],
]
const portrait: typeof wide = {
  client: [117, 57],
  gateway: [117, 180],
  identity: [361, 180],
  cache: [361, 57],
  app: [117, 303],
  guard: [361, 303],
  model: [117, 426],
  data: [361, 426],
  monitor: [239, 549],
}
const portraitEdges: typeof wideEdges = [
  ['client', 'gateway', 'M117 98V139'],
  ['gateway', 'app', 'M117 221V262'],
  ['app', 'model', 'M117 344V385'],
  ['gateway', 'identity', 'M218 180H260'],
  ['gateway', 'cache', 'M183 139V129Q183 119 193 119H351Q361 119 361 109V98'],
  ['app', 'guard', 'M218 303H260'],
  ['app', 'data', 'M188 344V346Q188 352 196 352H355Q361 352 361 360V385'],
  ['app', 'monitor', 'M66 344V357Q66 371 80 371H225Q239 371 239 385V508'],
]
type GraphProps = {
  s: Scenario
  c: Config
  r: Result
  open: (p: Part) => void
  running?: boolean
  focus?: Part[]
  print?: boolean
}
export function Graph({ s, c, r, open, running, focus, print }: GraphProps) {
  const query = '(max-width:600px)'
  const [compact, arrange] = useState(() => !print && matchMedia(query).matches)
  const positions = compact ? portrait : wide,
    edges = compact ? portraitEdges : wideEdges
  useEffect(() => {
    const list = matchMedia(query)
    const respond = () => {
      arrange(!print && list.matches)
      fit()
    }
    list.addEventListener('change', respond)
    return () => list.removeEventListener('change', respond)
  }, [])
  const [zoom, setZoom] = useState(1)
  const [prices, togglePrices] = useState(false)
  const [full, setFull] = useState(false)
  const [pan, setPan] = useState([0, 0])
  const drag = useRef<number[] | null>(null)
  const map = details(s, c)
  const fit = () => {
    setZoom(1)
    setPan([0, 0])
  }
  useEffect(() => {
    const close = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.querySelector('dialog[open]')) setFull(false)
    }
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [])
  const changeZoom = (z: number) => {
    setZoom(Math.max(0.6, Math.min(2.4, z)))
    if (z <= 1) setPan([0, 0])
  }
  const bypass = (k: Part) =>
    (k === 'guard' && !c.guardrails) || (k === 'cache' && (c.cache === 0 || c.failure === 'Cache offline'))
  const danger = (k: Part) => r.parts[k].util >= 100
  return (
    <section
      className={'canvas' + (full ? ' expanded' : '') + (running ? ' running' : '')}
      aria-label="System diagram"
    >
      <div className="canvas-header">
        <button className={'state ' + (r.healthy ? 'good' : 'bad')} onClick={() => open(r.bottleneck)}>
          <i />
          {running ? 'Simulating' : r.healthy ? 'Healthy' : r.error ? 'Overloaded' : 'Review needed'}
        </button>
        <button className="price-switch" aria-pressed={prices} onClick={() => togglePrices(!prices)}>
          {prices ? 'Show utilization' : 'Show costs'}
        </button>
        <button
          className="icon"
          aria-label={full ? 'Exit full screen' : 'Full screen'}
          onClick={() => {
            fit()
            setFull(!full)
          }}
        >
          {full ? <Minimize2 /> : <Maximize2 />}
        </button>
      </div>
      <div className="svg-box">
        <svg
          data-architecture=""
          viewBox={compact ? '0 0 478 606' : '0 0 1000 468'}
          className="diagram"
          role="group"
          aria-label="Interactive component map"
          onPointerDown={(e) => {
            if (zoom > 1 && !(e.target as Element).closest('[role="button"]')) {
              drag.current = [e.clientX - pan[0], e.clientY - pan[1]]
              e.currentTarget.setPointerCapture(e.pointerId)
            }
          }}
          onPointerMove={(e) => {
            if (drag.current) {
              const [x, y] = drag.current
              setPan([
                Math.max(-480, Math.min(480, e.clientX - x)),
                Math.max(-240, Math.min(240, e.clientY - y)),
              ])
            }
          }}
          onPointerUp={() => (drag.current = null)}
          onPointerCancel={() => (drag.current = null)}
          style={{ cursor: zoom > 1 ? 'grab' : 'default', touchAction: zoom > 1 ? 'none' : 'auto' }}
        >
          <g
            style={{
              transform: 'translate(' + pan[0] + 'px,' + pan[1] + 'px) scale(' + zoom + ')',
              transformOrigin: 'center',
            }}
          >
            {edges.map(([from, to, path], i) => {
              const color = danger(to) ? 'var(--red)' : i < 3 ? 'var(--wirehot)' : 'var(--wire)'
              const active = !focus || focus.includes(to) || focus.includes(from)
              return (
                <g key={to} opacity={bypass(to) || !active ? 0.22 : 1}>
                  <defs>
                    <marker
                      id={'arrow-' + to + (focus ? 'walk' : '')}
                      markerWidth="7"
                      markerHeight="7"
                      refX="6"
                      refY="3.5"
                      orient="auto"
                    >
                      <path
                        d="M1.5 1L5 3.5L1.5 6"
                        fill="none"
                        stroke={color}
                        strokeWidth="1.2"
                        strokeLinecap="round"
                      />
                    </marker>
                  </defs>
                  <path
                    d={path}
                    fill="none"
                    stroke={color}
                    strokeWidth="2"
                    strokeDasharray={i === 7 ? '5 4' : undefined}
                    markerEnd={'url(#arrow-' + to + (focus ? 'walk' : '') + ')'}
                  />
                  {!bypass(to) && (
                    <circle
                      className="packet"
                      r={running ? 4 : 2.7}
                      fill={danger(to) ? 'var(--red)' : i < 3 ? 'var(--packet)' : 'var(--muted)'}
                    >
                      <animateMotion
                        path={path}
                        dur={running ? '.65s' : '2.8s'}
                        repeatCount="indefinite"
                        begin={-i * 0.37 + 's'}
                      />
                    </circle>
                  )}
                </g>
              )
            })}
            {partKeys.map((k) => {
              const Icon = icons[k],
                [x, y] = positions[k],
                [label, service] = map[k]
              const util = r.parts[k].util
              const accent = danger(k) ? 'var(--red)' : colors[k]
              const highlight = focus ? focus.includes(k) : k === 'app'
              return (
                <g
                  key={k}
                  className={'node' + (highlight ? ' highlight' : '') + (danger(k) ? ' danger' : '')}
                  transform={'translate(' + (x - 101) + ' ' + (y - 41) + ')'}
                  opacity={focus && !focus.includes(k) ? 0.43 : 1}
                  tabIndex={0}
                  role="button"
                  aria-label={label + ' · ' + service + ' · ' + fmt(util) + '%'}
                  onClick={() => open(k)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      open(k)
                    }
                  }}
                >
                  <title>
                    {label +
                      ' · ' +
                      (bypass(k) ? 'Bypassed' : fmt(util) + '% capacity') +
                      ' · Click to inspect'}
                  </title>
                  <rect width="202" height="82" rx="12" className="shell" />
                  <rect x="13" y="14" width="38" height="38" rx="10" fill={accent} fillOpacity=".13" />
                  <Icon x={21} y={22} width={22} height={22} strokeWidth={1.9} color={accent} />
                  <text
                    x="61"
                    y="29"
                    fontSize={label.length > 15 ? 14 : 15.7}
                    fontWeight="620"
                    letterSpacing="-.35"
                    fill="var(--text)"
                  >
                    {label}
                  </text>
                  <text
                    x="61"
                    y="48"
                    fontSize={service.length > 19 ? 10.7 : service.length > 17 ? 11.5 : 13.2}
                    fill="var(--muted)"
                  >
                    {service}
                  </text>
                  {prices ? (
                    <text x="14" y="71" fontSize="13" fill={accent}>
                      {usd(r.parts[k].cost)} / mo
                    </text>
                  ) : (
                    <>
                      <rect x="14" y="64" width="131" height="4.5" rx="2" fill="var(--track)" />
                      <rect
                        x="14"
                        y="64"
                        width={1.31 * Math.min(100, util)}
                        height="4.5"
                        rx="2"
                        fill={util > 85 ? 'var(--amber)' : accent}
                        style={{ fill: danger(k) ? 'var(--red)' : undefined }}
                      />
                      <text
                        x="188"
                        y="70"
                        fontSize="12"
                        fontWeight="500"
                        textAnchor="end"
                        fill={danger(k) ? 'var(--red)' : 'var(--muted)'}
                      >
                        {bypass(k) ? 'Off' : util > 999 ? '999%+' : fmt(util, 0) + '%'}
                      </text>
                    </>
                  )}
                </g>
              )
            })}
          </g>
        </svg>
      </div>
      <div className="canvas-footer">
        <div className="zoom">
          <button
            className="icon"
            aria-label="Zoom out"
            onClick={() => changeZoom(zoom - 0.2)}
            disabled={zoom <= 0.6}
          >
            <Minus />
          </button>
          <button className="zoom-val" onClick={fit} aria-label="Reset zoom">
            {Math.round(zoom * 100)}%
          </button>
          <button
            className="icon"
            aria-label="Zoom in"
            onClick={() => changeZoom(zoom + 0.2)}
            disabled={zoom >= 2.4}
          >
            <Plus />
          </button>
          <button className="icon" aria-label="Fit view" onClick={fit}>
            <Frame />
          </button>
        </div>
        <span className="hint">{zoom > 1 ? 'Drag to pan' : 'Select a component to inspect'}</span>
      </div>
    </section>
  )
}

// Serialize a clean, non-interactive copy. The browser theme and all icons
// are embedded so the SVG can be opened in a slide editor without the app.
export function exportDiagram(s: Scenario, c: Config, r: Result) {
  const svg = document
    .querySelector<SVGSVGElement>('.export-frame .diagram')!
    .cloneNode(true) as SVGSVGElement
  svg.querySelectorAll('.packet,title').forEach((e) => e.remove())
  svg.querySelectorAll('[tabindex]').forEach((e) => {
    e.removeAttribute('tabindex')
    e.removeAttribute('role')
  })
  const root = getComputedStyle(document.documentElement)
  const token = (prop: string) => root.getPropertyValue('--' + prop).trim()
  const NS = 'http://www.w3.org/2000/svg'
  const text = (value: string, x: number, y: number, size: number) => {
    const node = document.createElementNS(NS, 'text')
    node.textContent = value
    node.setAttribute('x', String(x))
    node.setAttribute('y', String(y))
    node.setAttribute('font-size', String(size))
    node.setAttribute('fill', token(size === 22 ? 'text' : 'muted'))
    svg.append(node)
  }
  svg.setAttribute('viewBox', '0 -80 1000 580')
  svg.setAttribute('width', '1500')
  svg.setAttribute('height', '870')
  svg.setAttribute('font-family', 'Arial, sans-serif')
  const rect = document.createElementNS(NS, 'rect')
  rect.setAttribute('y', '-80')
  rect.setAttribute('height', '580')
  rect.setAttribute('width', '1000')
  rect.setAttribute('fill', token('field'))
  svg.prepend(rect)
  svg.querySelectorAll('.shell').forEach((el) => {
    const isDanger = el.closest('.danger'),
      active = el.closest('.highlight')
    el.setAttribute('fill', token(active ? 'active' : 'node'))
    el.setAttribute('stroke', token(isDanger ? 'red' : active ? 'accent' : 'border'))
    el.setAttribute('stroke-width', '1.5')
  })
  text(s.title, 22, -40, 22)
  text(
    [s.family, c.provider, c.model, c.load + '×', c.failure === 'None' ? 'Normal traffic' : c.failure].join(
      '   ·   ',
    ),
    22,
    -13,
    15,
  )
  text(
    'Modeled estimates    ' +
      usd(r.cost) +
      ' / month    ·    ' +
      fmt(r.latency, 0) +
      ' ms P95    ·    ' +
      fmt(r.util) +
      '% peak capacity used',
    22,
    480,
    14,
  )
  return new XMLSerializer().serializeToString(svg).replace(/var\(--([a-z-]+)\)/g, (_, name) => token(name))
}

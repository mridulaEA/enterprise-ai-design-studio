import { useState, useRef, useEffect, useMemo, useId, useLayoutEffect } from 'react'
import {
  Activity,
  ArrowDownToLine,
  Layers,
  RadioTower,
  ListFilter,
  EyeOff,
  Network,
  ListOrdered,
  BadgeCheck,
  BookCheck,
  Archive,
  Send,
  Bell,
  GitBranch,
  Search,
  FileScan,
  AudioLines,
  GitMerge,
  Box,
  Scale,
  ChartNoAxesCombined,
  Calculator,
  Factory,
  Wrench,
  type LucideIcon,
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
import { details, fmt, usd, type Result } from './design'
import { card, layout } from './layout'
import './graph.css'
import type { Config, Part } from './engine'
import type { Scenario } from './catalog'

export const icons: Record<string, LucideIcon> = {
  client: Users,
  gateway: Waypoints,
  identity: KeyRound,
  guard: ShieldCheck,
  app: Workflow,
  model: BrainCircuit,
  cache: Layers3,
  data: Database,
  monitor: Activity,
  ingest: ArrowDownToLine,
  queue: Layers,
  stream: RadioTower,
  transform: ListFilter,
  redact: EyeOff,
  embed: Network,
  rerank: ListOrdered,
  feature: Layers3,
  rules: Scale,
  tool: Wrench,
  approval: BadgeCheck,
  audit: BookCheck,
  delivery: Send,
  archive: Archive,
  training: BrainCircuit,
  registry: Archive,
  evaluate: BadgeCheck,
  router: GitBranch,
  index: ListFilter,
  ocr: FileScan,
  transcribe: AudioLines,
  reconcile: GitMerge,
  batch: Layers,
  notify: Bell,
  vector: Box,
  graph: Network,
  search: Search,
  ledger: Calculator,
  twin: Factory,
  enrich: Layers3,
  forecast: ChartNoAxesCombined,
}
export const colors: Record<string, string> = {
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
// Reserve the full label in the tooltip and constrain only the rendered line.
function caption(value: string, width: number, size: number) {
  const narrow = /[ilI1|.:,!' ]/
  const weight = (ch: string) =>
    narrow.test(ch) ? 0.33 : /[WM@%]/.test(ch) ? 0.94 : /[A-Z]/.test(ch) ? 0.72 : 0.59
  const limit = width / size
  let length = 0
  for (let i = 0; i < value.length; i++) {
    length += weight(value[i])
    if (length > limit) return value.slice(0, Math.max(1, i - 1)).trimEnd() + '…'
  }
  return value
}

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
  const box = useRef<HTMLDivElement>(null)
  const prefix = 'link-' + useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const [aspect, resize] = useState(2.2)
  const [rowHeight, resizeRow] = useState(90)
  const { nodes, edges: links } = r.architecture
  const signature = JSON.stringify([nodes.map((n) => n.id), links])
  const { width, height, positions, edges } = useMemo(
    () =>
      layout(
        nodes.map((n) => n.id),
        links,
        aspect,
      ),
    [signature, aspect],
  )
  const compact = aspect < 1.05
  useLayoutEffect(() => {
    if (print || !box.current) return
    const el = box.current
    const measure = () => {
      if (!el.clientWidth || !el.clientHeight) return
      // Base the two-column breakpoint on width only. Using the tall phone
      // layout's height here would trap a tablet in portrait after rotation.
      if (el.clientWidth < 505) {
        resize(0.7)
        resizeRow(Math.round(Math.min(120, Math.max(74, el.clientWidth * 0.255))))
      } else {
        resize(Math.max(1.1, Math.round((100 * el.clientWidth) / el.clientHeight) / 100))
      }
    }
    const observer = new ResizeObserver(measure)
    measure()
    observer.observe(el)
    return () => observer.disconnect()
  }, [print])
  useEffect(() => {
    fit()
  }, [signature, aspect])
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
    setZoom(Math.max(0.6, Math.min(3.6, Math.round(z * 10) / 10)))
    if (z <= 1) setPan([0, 0])
  }
  const bypass = (k: Part) =>
    (k === 'guard' && !c.guardrails) || (k === 'cache' && (c.cache === 0 || c.failure === 'Cache offline'))
  const danger = (k: Part) => r.parts[k].util >= 100
  return (
    <section
      style={
        !print && !full
          ? {
              minHeight: compact
                ? Math.ceil(nodes.length / 2) * rowHeight + 104
                : Math.max(350, Math.ceil(nodes.length / 4) * 107 + 86),
            }
          : undefined
      }
      className={'canvas adaptive' + (full ? ' expanded' : '') + (running ? ' running' : '')}
      aria-label="System diagram"
    >
      <div className="canvas-header">
        <button
          className={'state ' + (r.healthy ? 'good' : 'bad')}
          onClick={() => open(r.fault ?? r.bottleneck)}
        >
          <i />
          {running
            ? 'Simulating'
            : r.healthy
              ? 'Healthy'
              : r.fault
                ? 'Component offline'
                : r.error
                  ? 'Overloaded'
                  : 'Review needed'}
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
      <div className="svg-box" ref={box}>
        <svg
          data-architecture=""
          viewBox={'0 0 ' + width + ' ' + height}
          className="diagram"
          role="group"
          aria-label="Interactive component map"
          onPointerDown={(e) => {
            if (zoom > 1 && !(e.target as Element).closest('[role="button"]')) {
              const scale = e.currentTarget.getScreenCTM()?.a || 1
              drag.current = [e.clientX / scale - pan[0], e.clientY / scale - pan[1], scale]
              e.currentTarget.setPointerCapture(e.pointerId)
            }
          }}
          onPointerMove={(e) => {
            if (drag.current) {
              const [x, y, scale] = drag.current,
                dx = (width * (zoom - 1)) / 2,
                dy = (height * (zoom - 1)) / 2
              setPan([
                Math.max(-dx, Math.min(dx, e.clientX / scale - x)),
                Math.max(-dy, Math.min(dy, e.clientY / scale - y)),
              ])
            }
          }}
          onPointerUp={() => (drag.current = null)}
          onPointerCancel={() => (drag.current = null)}
          onLostPointerCapture={() => (drag.current = null)}
          style={{ cursor: zoom > 1 ? 'grab' : 'default', touchAction: zoom > 1 ? 'none' : 'auto' }}
        >
          <g
            style={{
              transform: 'translate(' + pan[0] + 'px,' + pan[1] + 'px) scale(' + zoom + ')',
              transformOrigin: 'center',
            }}
          >
            {edges.map(({ from, to, path }, i) => {
              const marker = prefix + '-' + i
              const hot = focus
                ? focus.includes(from) && focus.includes(to)
                : from === 'app' || to === 'app' || to === 'model'
              const off = bypass(from) || bypass(to)
              const color = danger(to) ? 'var(--red)' : hot ? 'var(--wirehot)' : 'var(--wire)'
              const active = !focus || focus.includes(to) || focus.includes(from)
              return (
                <g key={marker} data-edge={from + '→' + to} opacity={off || !active ? 0.3 : 1}>
                  <defs>
                    <marker id={marker} markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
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
                    strokeDasharray={to === 'monitor' || off ? '5 4' : undefined}
                    markerEnd={'url(#' + marker + ')'}
                  />
                  {!off && !print && (
                    <circle
                      className="packet"
                      r={running ? 4 : 2.7}
                      fill={danger(to) ? 'var(--red)' : hot ? 'var(--packet)' : 'var(--muted)'}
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
            {nodes.map(({ id: k, role }) => {
              const Icon = icons[k] ?? icons[role] ?? Workflow,
                [x, y] = positions.get(k)!,
                [label, service] = map[k]
              const util = r.parts[k].util
              // Keep the catalog labels intact. Condense only the longest lines,
              // then use an ellipsis for unusually long custom component names.
              const titleSize = label.length > 16 ? 15 : label.length > 13 ? 17 : 18.5
              const title = label.length > 24 ? caption(label, 193, titleSize) : label
              const subtitleSize = service.length > 22 ? 13.5 : 15.5
              const accent = danger(k) ? 'var(--red)' : colors[role]
              const highlight = focus ? focus.includes(k) : k === 'app'
              return (
                <g
                  key={k}
                  data-node={k}
                  className={'node' + (highlight ? ' highlight' : '') + (danger(k) ? ' danger' : '')}
                  transform={'translate(' + (x - card.width / 2) + ' ' + (y - card.height / 2) + ')'}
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
                      service +
                      ' · ' +
                      (bypass(k) ? 'Bypassed' : fmt(util) + '% capacity') +
                      (print ? '' : ' · Click to inspect')}
                  </title>
                  <rect width={card.width} height={card.height} rx="12" className="shell" />
                  <rect x="9" y="7" width="29" height="29" rx="8" fill={accent} fillOpacity=".13" />
                  <Icon x={13} y={11} width={21} height={21} strokeWidth={1.9} color={accent} />
                  <text
                    x="45"
                    y="27"
                    fontSize={titleSize}
                    textLength={label.length > 18 ? 154 : undefined}
                    lengthAdjust="spacingAndGlyphs"
                    fontWeight="620"
                    letterSpacing="-.35"
                    fill="var(--text)"
                  >
                    {title}
                  </text>
                  <text x="13" y="52" fontSize={subtitleSize} fill="var(--muted)">
                    {caption(service, 185, subtitleSize)}
                  </text>
                  {prices ? (
                    <text x="14" y="76" fontSize="15" fill={accent}>
                      {usd(r.parts[k].cost)} / mo
                    </text>
                  ) : (
                    <>
                      <rect x="14" y="69" width="124" height="4.5" rx="2" fill="var(--track)" />
                      <rect
                        x="14"
                        y="69"
                        width={1.24 * Math.min(100, util)}
                        height="4.5"
                        rx="2"
                        fill={util > 85 ? 'var(--amber)' : accent}
                        style={{ fill: danger(k) ? 'var(--red)' : undefined }}
                      />
                      <text
                        x="197"
                        y="76"
                        fontSize="15"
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
            disabled={zoom >= 3.6}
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
  svg.querySelectorAll('.packet').forEach((e) => e.remove())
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
  const { width, height } = svg.viewBox.baseVal
  const barHeight = 80,
    totalHeight = height + barHeight + 38
  svg.setAttribute('viewBox', [0, -barHeight, width, totalHeight].join(' '))
  svg.setAttribute('width', String(width * 1.5))
  svg.setAttribute('height', String(totalHeight * 1.5))
  svg.setAttribute('font-family', 'Arial, sans-serif')
  const rect = document.createElementNS(NS, 'rect')
  rect.setAttribute('y', '-80')
  rect.setAttribute('height', String(totalHeight))
  rect.setAttribute('width', String(width))
  rect.setAttribute('fill', token('field'))
  svg.prepend(rect)
  svg.querySelectorAll('.shell').forEach((el) => {
    const isDanger = el.closest('.danger'),
      active = el.closest('.highlight')
    el.setAttribute('fill', token(active ? 'active' : 'node'))
    el.setAttribute('stroke', token(isDanger ? 'red' : active ? 'accent' : 'border'))
    el.setAttribute('stroke-width', '1.5')
  })
  text(caption(s.title, width - 44, 22), 22, -40, 22)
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
    height + 11,
    14,
  )
  return new XMLSerializer().serializeToString(svg).replace(/var\(--([a-z-]+)\)/g, (_, name) => token(name))
}

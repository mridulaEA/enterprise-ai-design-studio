import type { Scenario } from './catalog'

type Origin = 'Local planner' | 'Live agent'
export type Custom = Scenario & { origin: Origin; review: string }
export const storageKey = 'forma-1:created'

export function readCustom(raw: unknown): Custom {
  if (!raw || typeof raw !== 'object') throw Error('Expected a custom scenario')
  const src = raw as Custom
  const plain = (v: unknown, max: number) => {
    if (typeof v !== 'string' || v.length > max || !v.trim()) throw Error('Invalid generated text')
    return v.replace(/[\u0000-\u001f\u007f]/g, ' ').trim()
  }
  const integer = (n: number, max: number) => {
    if (!Number.isSafeInteger(n) || n < 1 || n > max) throw Error('Invalid design target')
    return n
  }
  if (
    !/^custom-[a-z0-9-]{12,50}$/.test(plain(src.id, 60)) ||
    !Array.isArray(src.stages) ||
    src.stages.length !== 4 ||
    !['Local planner', 'Live agent'].includes(src.origin) ||
    !['RAG', 'Agents', 'ML', 'Multimodal', 'Platform', 'Generative AI'].includes(src.family)
  )
    throw Error('Unsupported scenario')
  return {
    id: src.id,
    title: plain(src.title, 150),
    industry: plain(src.industry, 80),
    family: src.family,
    level: ['Foundation', 'Intermediate', 'Advanced'].includes(src.level) ? src.level : 'Intermediate',
    brief: plain(src.brief, 2500),
    users: integer(src.users, 1e9),
    requests: integer(src.requests, 1e6),
    budget: integer(src.budget, 1e9),
    latency: integer(src.latency, 86400000),
    source: plain(src.source, 180),
    action: plain(src.action, 180),
    metric: plain(src.metric, 1000),
    risk: plain(src.risk, 1000),
    test: plain(src.test, 1000),
    stages: src.stages.map((t) => plain(t, 3000)) as Custom['stages'],
    origin: src.origin,
    review: plain(src.review, 3000),
  }
}
export function customScenarios(): Custom[] {
  try {
    const entries = JSON.parse(localStorage.getItem(storageKey) || '[]')
    if (!Array.isArray(entries)) return []
    return entries.flatMap((x) => {
      try {
        return [readCustom(x)]
      } catch {
        return []
      }
    })
  } catch {
    return []
  }
}
export function remember(s: Custom, all: Scenario[]) {
  if (!all.some((item) => item.id === s.id)) {
    all.unshift(s)
    try {
      localStorage.setItem(storageKey, JSON.stringify(all.filter((item) => item.id.startsWith('custom-'))))
    } catch {
      return false
    }
  }
  return true
}

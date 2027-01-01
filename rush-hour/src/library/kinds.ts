import { SAY } from './patterns.ts'
import type { Kind } from '../engine/types.ts'

const NAMES: Record<Kind, string> = {
  channel: 'Where work comes from', edge: 'Front door', identity: 'Sign-in', app: 'Application', model: 'Language model', modelgw: 'AI gateway', embed: 'Embedding model', rerank: 'Reranker', vector: 'Search index', guard: 'Guardrails', cache: 'Cache', db: 'Database', files: 'File store', queue: 'Queue', worker: 'Workers', workflow: 'Durable workflow', ocr: 'Document reader',
  stt: 'Speech to text', tts: 'Voice', tools: 'Tool server', policy: 'Policy check', approval: 'Human approval', sandbox: 'Sandbox', monitor: 'Monitoring', trace: 'Traces', evals: 'Release tests', secrets: 'Key vault', stream: 'Event stream', warehouse: 'Data warehouse', features: 'Latest facts', scorer: 'Prediction model', trainer: 'Training', edgebox: 'On-site computer', graph: 'Knowledge graph', external: 'System of record', browser: 'Sealed browser', image: 'Picture model', video: 'Video model',
}
export const kindWords = Object.fromEntries((Object.keys(NAMES) as Kind[]).map((k) => [k, { name: NAMES[k], why: SAY[k][0], without: SAY[k][1] }])) as Record<Kind, { name: string; why: string; without: string }>

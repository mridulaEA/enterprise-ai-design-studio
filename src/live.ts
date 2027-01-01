import type { Blueprint } from '../blueprint.mjs'
import type { experiment } from './experiments'

type Tokens = {
  input: number | null
  output: number | null
  estimateUsd: number | null
  reportedUsd: number | null
}
export type Receipt = Tokens & {
  traceId: string
  operation: 'design' | 'evaluate'
  start: number
  ms: number
  ok: boolean
  delivery: 'disabled' | 'accepted' | 'partial' | 'failed'
  stages: (Tokens & { name: string; ms: number; ok: boolean; cached: number | null; spanId: string })[]
}
export type Progress =
  { type: 'start'; name: string; traceId: string } | { type: 'stage'; stage: Receipt['stages'][number] }
export type Outcome = { id: number; expected: string; observed: string; pass: boolean }
export type Evaluation = {
  outcomes: Outcome[]
  scores: { total: number; passed: number; unsafeMisses: number; reviewMisses: number }
}

type Row = ReturnType<typeof experiment>['rows'][number]
export function evaluationBatch(
  rows: Row[],
  { schema, evaluation }: Pick<Blueprint, 'schema' | 'evaluation'>,
) {
  // Prioritize distinct failure modes and boundary values if the original sample contains them.
  const candidates = new Set<Row>()
  function include(predicate: (row: Row) => boolean) {
    const row = rows.find(predicate)
    if (row) candidates.add(row)
  }
  include((r) => r.unsafe && !r.missing && !r.drift)
  include((r) => r.missing && !r.unsafe && !r.drift)
  include((r) => r.drift && !r.missing && !r.unsafe)
  include((r) => r.unsafe && (r.missing || r.drift))
  const field = schema[evaluation.field]
  const threshold = evaluation.value
  const boundary =
    typeof threshold === 'number'
      ? [
          ...new Set([
            Math.ceil(threshold),
            Math.floor(threshold),
            Math.ceil(threshold) - 1,
            Math.floor(threshold) + 1,
          ]),
        ]
      : [threshold]
  for (const value of boundary)
    include((r) => !r.missing && !r.unsafe && !r.drift && r.input[field] === value)
  for (const expected of ['Block', 'Review', 'Reject invalid data', 'Process'])
    include((r) => r.expected === expected)
  const selected = [...new Set([...candidates, ...rows])].slice(0, 12)
  const records = selected.map(({ input }) => ({
    authorized: input.authorized,
    [schema.category]: input[schema.category],
    [schema.measure]: input[schema.measure],
  }))
  return {
    ids: selected.map((r) => r.id),
    expected: selected.map((r) => r.expected),
    body: { schema, evaluation, records },
  }
}

export async function readRun<T>(
  response: Response,
  progress: (event: Progress) => void,
  done: (receipt: Receipt) => void,
): Promise<T> {
  if (!response.headers.get('content-type')?.startsWith('application/x-ndjson')) {
    const result = await response.json()
    if (result.receipt) done(result.receipt)
    return result
  }
  if (!response.body) throw Error('Missing live response.')
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader()
  let buffer = ''
  try {
    while (true) {
      const chunk = await reader.read()
      if (chunk.done) break
      buffer += chunk.value
      if (buffer.length > 128 * 1024) throw Error('Invalid response size.')
      const lines = buffer.split('\n')
      buffer = lines.pop()!
      for (const line of lines) {
        const event = JSON.parse(line)
        if (event.type === 'start' || event.type === 'stage') progress(event)
        else if (event.type === 'result' || event.type === 'error') {
          done(event.receipt)
          if (event.type === 'error') throw Error(event.error)
          return event.result
        } else throw Error('Unexpected agent event.')
      }
    }
  } finally {
    await reader.cancel().catch(() => {})
  }
  throw Error('The service closed before validation finished.')
}

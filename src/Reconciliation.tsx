import { useRef, useState } from 'react'

const byteLimit = 256 * 1024
const scale = 1_000_000_000
const maxTotal = 1_000_000 * scale
const trace = /^(?!0{32}$)[a-f0-9]{32}$/
const lineKey = /^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,95}$/
const tooLarge = 'Select a billing JSON file up to 256 KiB.'
const usd = new Intl.NumberFormat('en-US', {
  currency: 'USD',
  style: 'currency',
  maximumFractionDigits: 9,
})

type Props = { traceId: string; estimateUsd: number | null }
type Summary = { matchedLines: number; totalUsd: number }

function exact(value: unknown, fields: string[]): value is Record<string, unknown> {
  return (
    value !== null &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    Object.keys(value).length === fields.length &&
    fields.every((field) => Object.hasOwn(value, field))
  )
}

/** Validate the entire statement, retaining only the current trace's count and sum. */
export function reconcileBilling(text: string, traceId: string): Summary {
  if (text.length > byteLimit || new TextEncoder().encode(text).length > byteLimit) throw Error(tooLarge)
  if (!trace.test(traceId)) throw Error('This run has no valid trace ID.')
  let statement: unknown
  try {
    statement = JSON.parse(text)
  } catch {
    throw Error('The billing file must be valid JSON.')
  }
  if (!exact(statement, ['version', 'currency', 'lines']) || statement.version !== 1)
    throw Error('Use version 1 with only version, currency and lines.')
  if (statement.currency !== 'USD') throw Error('Only USD billing statements are supported.')
  if (!Array.isArray(statement.lines) || !statement.lines.length || statement.lines.length > 1000)
    throw Error('Include between 1 and 1,000 billing lines.')

  const seen = new Set<string>()
  let matchedLines = 0
  let total = 0
  for (const line of statement.lines) {
    if (
      !exact(line, ['traceId', 'lineId', 'amountUsd']) ||
      typeof line.traceId !== 'string' ||
      !trace.test(line.traceId) ||
      typeof line.lineId !== 'string' ||
      !lineKey.test(line.lineId)
    )
      throw Error('Each line needs a valid traceId, lineId and amountUsd only.')
    if (seen.has(line.lineId)) throw Error('Duplicate line ID. Check the billing file.')
    seen.add(line.lineId)
    const amount = line.amountUsd
    if (typeof amount !== 'number' || !Number.isFinite(amount) || amount < 0 || amount > maxTotal / scale)
      throw Error('Each amount must be a number from 0 to 1,000,000 USD.')
    // Sum integer billionths to preserve small charges without rounding each line to cents.
    const units = Math.round(amount * scale)
    if (units / scale !== amount) throw Error('Use up to nine decimal places per charge.')
    if (line.traceId !== traceId) continue
    total += units
    if (total > maxTotal) throw Error('The total for this trace exceeds 1,000,000 USD.')
    matchedLines++
  }
  if (!matchedLines) throw Error('No billing lines match this trace ID.')
  return { matchedLines, totalUsd: total / scale }
}

export function varianceUsd(total: number, estimate: number | null) {
  if (estimate === null || !Number.isFinite(estimate) || estimate < 0) return null
  return Math.round((total - estimate) * scale) / scale || 0
}

export function Reconciliation(props: Props) {
  // A different run gets fresh state even if a previous file read is still pending.
  return <Statement key={props.traceId} {...props} />
}

function Statement({ traceId, estimateUsd }: Props) {
  const picker = useRef<HTMLInputElement>(null)
  const [summary, setSummary] = useState<Summary>()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const difference = summary ? varianceUsd(summary.totalUsd, estimateUsd) : null

  async function read(file: File) {
    setSummary(undefined)
    setError('')
    if (file.size > byteLimit) return setError(tooLarge)
    setPending(true)
    try {
      const text = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer())
      try {
        setSummary(reconcileBilling(text, traceId))
      } catch (problem) {
        setError(problem instanceof Error ? problem.message : 'Invalid billing statement.')
      }
    } catch {
      setError('Could not read this file. Choose a UTF-8 JSON file.')
    } finally {
      setPending(false)
    }
  }

  return (
    <section aria-label="Billing reconciliation" style={{ marginTop: 14 }}>
      <strong>Billing reconciliation</strong>
      <p className="muted">
        Match final USD charges to this trace. The file is read locally and discarded.
      </p>
      <input
        ref={picker}
        type="file"
        accept=".json,application/json"
        aria-label="Billing JSON file"
        hidden
        disabled={pending}
        onChange={(e) => {
          const file = e.currentTarget.files?.[0]
          e.currentTarget.value = ''
          if (file) void read(file)
        }}
      />
      <button type="button" className="outline" disabled={pending} onClick={() => picker.current?.click()}>
        {pending ? 'Reading…' : 'Import billing JSON'}
      </button>
      {summary && (
        <button type="button" className="ghost" onClick={() => setSummary(undefined)}>
          Clear total
        </button>
      )}
      {error && (
        <p role="alert" style={{ color: 'var(--red)' }}>
          {error}
        </p>
      )}
      <div role="status" aria-atomic="true">
        {summary && (
          <>
            <div className="fact-grid">
              <div>
                <small>Reconciled total</small>
                <b>{usd.format(summary.totalUsd)}</b>
              </div>
              <div>
                <small>Variance vs estimate</small>
                <b>
                  {difference === null
                    ? 'Unavailable'
                    : (difference > 0 ? '+' : '') + usd.format(difference)}
                </b>
              </div>
            </div>
            <small>
              {summary.matchedLines} matching {summary.matchedLines === 1 ? 'line' : 'lines'} ·{' '}
              {difference === null
                ? 'No run estimate available.'
                : 'Variance is billed total minus estimate.'}
            </small>
          </>
        )}
      </div>
      <details style={{ marginTop: 10 }}>
        <summary>Billing file format</summary>
        <p className="muted">
          Use unique line IDs and omit account or customer details. Up to 1,000 lines and 256 KiB.
        </p>
        <pre style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
          {JSON.stringify(
            { version: 1, currency: 'USD', lines: [{ traceId, lineId: 'line-1', amountUsd: 0.0012 }] },
            null,
            2,
          )}
        </pre>
      </details>
    </section>
  )
}

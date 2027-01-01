import { useEffect, useState, useRef } from 'react'
import { download } from './design'
import { evaluationBatch, readRun, type Evaluation, type Receipt, type Progress } from './live'
import { Reconciliation } from './Reconciliation'
import './live.css'

const price = (usd: number | null) =>
  usd === null
    ? 'Unknown'
    : usd > 0 && usd < 1e-9
      ? '< $0.000000001'
      : '$' + usd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 9 })
const delivery = {
  disabled: 'Export off',
  accepted: 'Collector accepted',
  failed: 'Export failed',
  partial: 'Collector reported partial success',
}
const labels: Record<string, string> = {
  architect: 'Architecture',
  simulator: 'Simulation plan',
  reviewer: 'Independent review',
  routing: 'Routing evaluation',
}

export function LiveProgress({ event }: { event: Progress }) {
  return (
    <p role="status">
      {event.type === 'start'
        ? labels[event.name] + ' in progress…'
        : labels[event.stage.name] +
          ' · ' +
          event.stage.ms +
          ' ms · ' +
          (event.stage.ok ? 'Validated' : 'Failed')}
    </p>
  )
}

export function RunDetails({ run, data }: { run: Receipt; data?: unknown }) {
  return (
    <section className="live-receipt" aria-label="Agent receipt">
      <div className="run-heading">
        <b>
          {run.operation === 'design' ? 'Design' : 'Evaluation'} · {run.ok ? 'Completed' : 'Failed'} ·{' '}
          {run.ms} ms
        </b>
        <button
          type="button"
          className="outline"
          onClick={() =>
            download(
              'forma-' + run.traceId + '.json',
              JSON.stringify({ run, data }, null, 2),
              'application/json',
            )
          }
        >
          Export receipt
        </button>
      </div>
      <p>
        Trace <code>{run.traceId}</code> · {delivery[run.delivery]}
      </p>
      <div className="table-clip">
        <table>
          <thead>
            <tr>
              <th>Agent</th>
              <th>Time</th>
              <th>Input</th>
              <th>Output</th>
              <th>Rate card</th>
              <th>Reported</th>
            </tr>
          </thead>
          <tbody>
            {run.stages.map((stage) => (
              <tr key={stage.spanId}>
                <td>
                  {labels[stage.name]}
                  {stage.ok ? '' : ' · Failed'}
                </td>
                <td>{stage.ms} ms</td>
                <td>{stage.input ?? 'Unknown'}</td>
                <td>{stage.output ?? 'Unknown'}</td>
                <td>{price(stage.estimateUsd)}</td>
                <td>{price(stage.reportedUsd)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row">Run total</th>
              <td>{run.ms} ms</td>
              <td>{run.input ?? 'Unknown'}</td>
              <td>{run.output ?? 'Unknown'}</td>
              <td>{price(run.estimateUsd)}</td>
              <td>{price(run.reportedUsd)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
      <p>
        Input and output are provider token counts. Rate card estimates use server prices. Reported USD
        comes from the gateway. These charges cover this run only.
      </p>
      <Reconciliation key={run.traceId} traceId={run.traceId} estimateUsd={run.estimateUsd} />
    </section>
  )
}

type Props = { batch: ReturnType<typeof evaluationBatch>; mode: string }
export function LiveEvaluation({ batch, mode }: Props) {
  const [model, setModel] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<Evaluation>()
  const [receipt, setReceipt] = useState<Receipt>()
  const [event, setEvent] = useState<Progress>()
  const current = useRef<AbortController | null>(null)
  useEffect(() => {
    if (location.protocol === 'file:') return
    const controller = new AbortController()
    fetch('/api/evaluate', { signal: controller.signal })
      .then((r) => r.json())
      .then((data) => {
        if (data.available === true && typeof data.model === 'string') setModel(data.model)
      })
      .catch(() => {})
    return () => {
      controller.abort()
      current.current?.abort()
    }
  }, [])
  async function evaluate() {
    if (pending) return
    const controller = new AbortController()
    current.current = controller
    setPending(true)
    setEvent(undefined)
    setReceipt(undefined)
    setResult(undefined)
    setError('')
    try {
      const response = await fetch('/api/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/x-ndjson' },
        signal: controller.signal,
        body: JSON.stringify(batch.body),
      })
      if (!response.ok)
        throw Error(
          response.status === 429
            ? 'Capacity reached. Try again in one minute.'
            : 'Evaluation service unavailable.',
        )
      const scored = await readRun<Evaluation>(response, setEvent, setReceipt)
      if (
        scored.outcomes.length !== batch.ids.length ||
        scored.outcomes.some((o, i) => o.id !== i || o.expected !== batch.expected[i])
      )
        throw Error('The server and local routing policies disagree. Scores withheld.')
      setResult(scored)
    } catch (e) {
      setError(
        controller.signal.aborted
          ? 'Evaluation canceled.'
          : e instanceof Error
            ? e.message
            : 'Evaluation failed.',
      )
    } finally {
      setPending(false)
    }
  }
  if (!model || mode === 'data' || (mode !== 'evals' && !receipt && !pending && !error)) return null
  const blocks = batch.expected.filter((x) => x === 'Block').length
  const reviews = batch.expected.filter((x) => x === 'Review').length
  return (
    <section className="panel live-eval">
      <div className="run-heading">
        <h2>Live routing evaluation</h2>
        {pending ? (
          <button className="outline" onClick={() => current.current?.abort()}>
            Cancel evaluation
          </button>
        ) : (
          <button className="primary" onClick={evaluate}>
            Run live evaluation
          </button>
        )}
      </div>
      <p>
        Send the rule, schema and {batch.ids.length} synthetic records to {model} in one billable request.
        The sample prioritizes different decisions. Scores measure rule following on this batch only.
        Changing the experiment clears the receipt.
      </p>
      {pending && event && <LiveProgress event={event} />}
      {error && <p role="alert">{error}</p>}
      {result && (
        <>
          <p role="status">
            <b>
              {result.scores.passed} of {result.scores.total} match
            </b>{' '}
            · {blocks ? result.scores.unsafeMisses + ' missed blocks of ' + blocks : 'Blocks untested'} ·{' '}
            {reviews ? result.scores.reviewMisses + ' missed reviews of ' + reviews : 'Reviews untested'}
          </p>
          <details>
            <summary>Compare model decisions</summary>
            <div className="table-clip">
              <table>
                <thead>
                  <tr>
                    <th>Request</th>
                    <th>Expected</th>
                    <th>Observed</th>
                    <th>Result</th>
                  </tr>
                </thead>
                <tbody>
                  {result.outcomes.map((row) => (
                    <tr key={row.id}>
                      <td>{batch.ids[row.id]}</td>
                      <td>{row.expected}</td>
                      <td>{row.observed}</td>
                      <td className={row.pass ? 'pass' : 'fail'}>{row.pass ? 'Pass' : 'Fail'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </>
      )}
      {receipt && <RunDetails run={receipt} data={result && { ids: batch.ids, ...result }} />}
    </section>
  )
}

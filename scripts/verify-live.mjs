// Opt-in smoke test for a deployment operator. Uses the same adapter as the app.
// It binds only to loopback. No generated text, configuration or credentials are printed.
import { createServer } from 'node:http'
import { once } from 'node:events'
import { handleAgent } from '../agent.mjs'

if (!process.argv.includes('--send-synthetic')) {
  console.error('This check makes up to four billable model calls. Use --send-synthetic to run it.')
  process.exitCode = 2
} else {
  const server = createServer(handleAgent)
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const origin = 'http://127.0.0.1:' + server.address().port
  async function post(path, input) {
    const res = await fetch(origin + path, {
      method: 'POST',
      headers: { Origin: origin, 'Content-Type': 'application/json', Accept: 'application/x-ndjson' },
      body: JSON.stringify(input),
    })
    if (!res.ok) throw Error('Request rejected with HTTP ' + res.status)
    const final = JSON.parse((await res.text()).trim().split('\n').at(-1))
    if (final.type !== 'result' || !final.receipt?.ok)
      throw Error('The service did not validate the result.')
    const {
      operation,
      traceId,
      ms,
      delivery,
      estimateUsd,
      reportedUsd,
      input: inputTokens,
      output: outputTokens,
    } = final.receipt
    console.log(
      JSON.stringify({
        operation,
        traceId,
        ms,
        delivery,
        estimateUsd,
        reportedUsd,
        inputTokens,
        outputTokens,
        scores: final.result.scores,
      }),
    )
    if (delivery === 'failed' || delivery === 'partial') process.exitCode = 1
    return final.result
  }
  try {
    const info = await (await fetch(origin + '/api/design')).json()
    if (!info.available) throw Error('The model settings are missing or invalid.')
    const { blueprint } = await post('/api/design', {
      brief: 'Read synthetic vendor bids and route delayed deliveries for review.',
      industry: 'Procurement',
      family: 'RAG',
      provider: 'Hybrid',
      users: 120,
      requests: 4,
      budget: 1400,
      latency: 3000,
    })
    const { schema, evaluation } = blueprint
    const record = (measure, cat = schema.choices[0], authorized = true) => ({
      authorized,
      [schema.measure]: measure,
      [schema.category]: cat,
    })
    const { scores } = await post('/api/evaluate', {
      schema,
      evaluation,
      records: [
        record(schema.min),
        record(schema.max),
        record(null),
        record(schema.min, 'unseen'),
        record(schema.min, schema.choices[0], false),
        record(schema.min, schema.choices[1]),
        ...(evaluation.field === 'category'
          ? [record(schema.min, evaluation.value)]
          : [record(Math.floor(evaluation.value)), record(Math.ceil(evaluation.value))]),
      ],
    })
    if (scores.passed !== scores.total) process.exitCode = 1
  } catch {
    console.error(
      'Live check failed. Verify server settings, gateway support, rate limits and output validation.',
    )
    process.exitCode = 1
  } finally {
    server.close()
    server.closeAllConnections()
  }
}

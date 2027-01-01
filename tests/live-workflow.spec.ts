import { expect, test } from '@playwright/test'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { readFile } from 'node:fs/promises'
import { createServer, type Server } from 'node:http'
import { fileURLToPath } from 'node:url'
import type { Blueprint } from '../blueprint.mjs'

const scenario = {
  title: 'Scanned policy assistant',
  brief: 'Identify the current policy revision and cite the authorized page.',
  source: 'Synthetic policy scans',
  action: 'Return an answer with a page reference',
  metric: 'All answers cite the current revision.',
  risk: 'A rescanned policy can supersede a cached answer.',
  test: 'Replace a page and verify the answer links to the new revision.',
  stages: ['Check the reader role.', 'Read scanned pages.', 'Cite the page.', 'Audit citations.'],
}
const nodes: Blueprint['nodes'] = [
  { id: 'client', label: 'Policy reader', after: [] },
  { id: 'guard', label: 'Reader access', after: ['client'] },
  { id: 'cache', label: 'Revision cache', after: ['guard'] },
  { id: 'app', label: 'Policy request', after: ['cache'] },
  { id: 'data', label: 'Signed policies', after: ['app'] },
  { id: 'ocr', label: 'Policy scan OCR', after: ['data'] },
  { id: 'model', label: 'Page citation', after: ['ocr'] },
  { id: 'monitor', label: 'Citation audit', after: ['model'] },
]
const simulation: Omit<Blueprint, 'nodes'> = {
  schema: { category: 'scan_lane', choices: ['new', 'amended'], measure: 'scan_depth', min: 1, max: 20 },
  evaluation: { name: 'Long policy', field: 'measure', operator: 'gte', value: 10, action: 'Review scan' },
  finops: { node: 'ocr', driver: 'Policy pages', units: 4 },
  monitoring: { node: 'ocr', signal: 'Scan latency', thresholdMs: 200 },
}

async function listen(server: Server) {
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const address = server.address()
  if (!address || typeof address === 'string') throw Error('Loopback listener unavailable')
  return address.port
}

test('apply a live three-agent plan and retain its graph, data fields and traces after reload', async ({
  page,
}) => {
  // Local model and collector fixtures. The browser uses the built app and its same-origin API.
  const inputs: unknown[] = []
  const headers: string[] = []
  const traces: string[] = []
  const replies = [
    { scenario, nodes },
    simulation,
    { review: 'Verify the scanned revision before rollout.' },
  ]
  const model = createServer(async (req, res) => {
    if (req.url === '/v1/traces' && req.headers.authorization === 'Bearer trace-only') {
      let data = ''
      for await (const chunk of req) data += chunk
      traces.push(data)
      return res.writeHead(200, { 'Content-Type': 'application/json' }).end('{}')
    }
    if (req.url !== '/v1/chat/completions' || req.headers.authorization !== 'Bearer loopback-only')
      return res.writeHead(403).end()
    let body = ''
    for await (const chunk of req) body += chunk
    const request = JSON.parse(body)
    const payload = JSON.parse(request.messages[1].content)
    const content = JSON.stringify(
      payload.records
        ? { decisions: payload.records.map((_: unknown, id: number) => ({ id, decision: 'Process' })) }
        : replies[inputs.length],
    )
    inputs.push(payload)
    headers.push(String(req.headers.traceparent))
    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(
      JSON.stringify({
        usage: { prompt_tokens: 100, completion_tokens: 20, cost_usd: 0.004 },
        choices: [{ finish_reason: 'stop', message: { role: 'assistant', content } }],
      }),
    )
  })
  const modelPort = await listen(model)
  const reservation = createServer()
  const port = await listen(reservation)
  await new Promise<void>((resolve) => reservation.close(() => resolve()))
  const origin = 'http://127.0.0.1:' + port
  const app = spawn(process.execPath, [fileURLToPath(new URL('../server.mjs', import.meta.url))], {
    env: {
      HOST: '127.0.0.1',
      PORT: String(port),
      FORMA_AGENT_MODEL: 'loopback-workflow',
      FORMA_AGENT_URL: 'http://127.0.0.1:' + modelPort + '/v1/chat/completions',
      FORMA_AGENT_KEY: 'loopback-only',
      FORMA_INPUT_USD_PER_MILLION: '10',
      FORMA_OUTPUT_USD_PER_MILLION: '50',
      FORMA_OTLP_TRACES_URL: 'http://127.0.0.1:' + modelPort + '/v1/traces',
      FORMA_OTLP_TOKEN: 'trace-only',
    },
    stdio: 'ignore',
  })
  try {
    await expect
      .poll(async () => {
        try {
          return await (await fetch(origin + '/api/design')).json()
        } catch {
          return null
        }
      })
      .toEqual({ available: true, model: 'loopback-workflow' })

    await page.goto(origin + '/#/studio/knowledge')
    const diagram = page.locator('.diagram .node')
    await expect(diagram.first()).toBeVisible()
    expect(await diagram.count()).not.toBe(nodes.length)
    await page.getByRole('button', { name: 'Design agents', exact: true }).click()
    const dialog = page.getByRole('dialog')
    await dialog.getByRole('button', { name: 'Live agent', exact: true }).click()
    const send = dialog.getByRole('button', { name: 'Send to live agent', exact: true })
    await expect(send).toBeEnabled()
    expect(inputs).toHaveLength(0)
    const result = page.waitForResponse(
      (r) => r.url() === origin + '/api/design' && r.request().method() === 'POST',
    )
    await send.click()
    expect((await result).status()).toBe(200)
    await expect(dialog).toContainText('Collector accepted')
    await expect(dialog).toContainText('$0.006')
    await expect(dialog).toContainText('$0.012')
    const spans = JSON.parse(traces[0]).resourceSpans[0].scopeSpans[0].spans
    expect(spans).toHaveLength(4)
    const traceId = spans[0].traceId
    expect(traceId).toMatch(/^[0-9a-f]{32}$/)
    for (const [i, span] of spans.slice(1).entries()) {
      expect(span.parentSpanId).toBe(spans[0].spanId)
      expect(headers[i]).toBe('00-' + traceId + '-' + span.spanId + '-01')
    }
    await dialog.getByLabel('Billing JSON file').setInputFiles({
      name: 'billing.json',
      mimeType: 'application/json',
      buffer: Buffer.from(
        JSON.stringify({
          version: 1,
          currency: 'USD',
          lines: [{ lineId: 'local', traceId, amountUsd: 0.007 }],
        }),
      ),
    })
    await expect(dialog).toContainText('$0.007')
    await expect(dialog).toContainText('$0.001')
    expect(inputs).toHaveLength(3)
    expect(inputs[0]).toMatchObject({ context: { title: 'Enterprise knowledge assistant' } })
    expect(inputs[1]).toEqual({ constraints: inputs[0], scenario, nodes })
    expect(inputs[2]).toEqual({ constraints: inputs[0], scenario, blueprint: { nodes, ...simulation } })
    await dialog.getByRole('button', { name: 'Apply architecture', exact: true }).click()

    const verifyDiagram = async () => {
      await expect(diagram).toHaveCount(nodes.length)
      await expect(page.locator('.diagram [data-node="ocr"]')).toHaveAccessibleName(/Policy scan OCR/)
    }
    await verifyDiagram()
    await page.reload()
    await verifyDiagram()
    await page.getByRole('link', { name: 'View brief' }).click()
    await expect(dialog).toContainText('Verify the scanned revision before rollout.')

    await page.goto(origin + '/#/lab/knowledge/data')
    const downloading = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Run JSON', exact: true }).click()
    const run = JSON.parse(await readFile(await (await downloading).path(), 'utf8'))
    expect(run.scenario).toBe('knowledge')
    expect(run.source).toBe(scenario.source)
    expect(run.test).toBe(scenario.test)
    expect(run.architecture.finops).toEqual(simulation.finops)
    expect(run.architecture.evaluation).toEqual(simulation.evaluation)
    expect(run.architecture.monitoring).toEqual(simulation.monitoring)
    expect(run.rows.length).toBeGreaterThan(0)
    type Row = {
      input: Record<string, unknown>
      spans: Record<string, number>
      missing: boolean
      drift: boolean
    }
    const rows: Row[] = run.rows
    const normal = rows.find((r) => !r.missing && !r.drift && r.spans.ocr > 0)!
    expect(normal).toBeDefined()
    expect(simulation.schema.choices).toContain(normal.input.scan_lane)
    expect(normal.input.scan_depth).toBeGreaterThanOrEqual(simulation.schema.min)
    expect(normal.input.scan_depth).toBeLessThanOrEqual(simulation.schema.max)
    const expected = nodes.map((n) => n.id).sort()
    expect(Object.keys(normal.spans).sort()).toEqual(expected)
    expect(rows.every((row) => Object.hasOwn(row.input, 'scan_depth'))).toBe(true)
    expect(inputs).toHaveLength(3)
    await page.goto(origin + '/#/lab/knowledge/evals')
    await page.getByRole('button', { name: 'Run live evaluation' }).click()
    const panel = page.locator('.live-eval')
    await expect(panel).toContainText('of 12 match')
    await expect(panel).toContainText(/[1-9][0-9]* missed blocks/)
    await expect(panel).toContainText('Collector accepted')
    await panel.getByText('Compare model decisions').click()
    await expect(panel.locator('details tbody tr')).toHaveCount(12)
    expect(inputs).toHaveLength(4)
    expect(JSON.stringify(inputs[3])).not.toMatch(/expected|Review scan|example|REQ-|decision/)
    expect(traces).toHaveLength(2)
    expect(traces.join('')).not.toMatch(
      /scan_depth|loopback-only|trace-only|Synthetic policy|Enterprise knowledge|review the|Verify the scanned/i,
    )
    await page.goto(origin + '/#/lab/knowledge/cost')
    await expect(panel).toContainText('Collector accepted')
    await page.goto(origin + '/#/lab/knowledge/observe')
    await expect(panel).toContainText('Collector accepted')
    await page.goto(origin + '/#/lab/supply/evals')
    await expect(page.getByRole('button', { name: 'Run live evaluation' })).toBeVisible()
    await expect(page.locator('.live-receipt')).toHaveCount(0)
  } finally {
    model.close()
    model.closeAllConnections()
    if (app.exitCode === null && app.signalCode === null) {
      const stopped = once(app, 'exit')
      app.kill()
      await stopped
    }
  }
})

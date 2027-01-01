import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createServer, type RequestListener, type ServerResponse } from 'node:http'
import test, { type TestContext } from 'node:test'

const input = {
  brief: 'Compare synthetic bids and flag delivery risks.',
  industry: 'Procurement',
  family: 'RAG',
  provider: 'Hybrid',
  users: 150,
  requests: 5,
  budget: 1500,
  latency: 3000,
}
const draft = {
  title: 'Supplier review',
  brief: 'Help an analyst review supplier delivery commitments.',
  source: 'Synthetic bids',
  action: 'Produce a cited comparison.',
  metric: 'Every quoted date has a source.',
  risk: 'An old revision can hide an amendment.',
  test: 'Replace one delivery date and verify the latest version.',
  stages: ['Check reviewer role.', 'Index the latest bids.', 'Cite each date.', 'Sample citations.'],
}
const { stages: _stages, brief: _brief, ...context } = draft
const nodes = [
  { id: 'client', label: 'Bid reviewer', after: [] },
  { id: 'guard', label: 'Supplier access check', after: ['client'] },
  { id: 'app', label: 'Comparison service', after: ['guard'] },
  { id: 'data', label: 'Bid packets', after: ['app'] },
  { id: 'ocr', label: 'Extract bid pages', after: ['data'] },
  { id: 'model', label: 'Compare delivery dates', after: ['app', 'ocr'] },
  { id: 'monitor', label: 'Audit citation coverage', after: ['model'] },
]
const architecture = { scenario: draft, nodes }
const simulation = {
  schema: {
    category: 'bid_class',
    choices: ['service', 'hardware'],
    measure: 'delay_days',
    min: 0,
    max: 90,
  },
  evaluation: {
    name: 'Late delivery',
    field: 'measure',
    operator: 'gte',
    value: 10,
    action: 'Notify buyer',
  },
  finops: { node: 'ocr', driver: 'Bid pages processed', units: 3 },
  monitoring: { node: 'model', signal: 'Bid comparison latency', thresholdMs: 1200 },
}
const hybridNodes = [
  ...nodes.slice(0, 2),
  { id: 'gateway', label: 'Private gateway', after: ['guard'] },
  { ...nodes[2], after: ['gateway'] },
  ...nodes.slice(3),
]
const blueprint = { nodes: hybridNodes, ...simulation }
const review = 'Verify that the private link and supplier region are approved before testing.'
const fakeKey = 'local-fixture-only'
type Call = {
  path: string | undefined
  authorized: boolean
  body: { model: string; messages: { role: string; content: string }[] }
}

async function listen(t: TestContext, handler: RequestListener) {
  const server = createServer(handler)
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(async () => {
    const closed = once(server, 'close')
    server.close()
    server.closeAllConnections()
    await closed
  })
  const address = server.address()
  assert.ok(address && typeof address !== 'string')
  return 'http://127.0.0.1:' + address.port
}

function complete(res: ServerResponse, content: unknown) {
  res.setHeader('Content-Type', 'application/json')
  res.end(
    JSON.stringify({ choices: [{ finish_reason: 'stop', message: { content: JSON.stringify(content) } }] }),
  )
}

async function fixture(t: TestContext, respond?: (res: ServerResponse, index: number) => void) {
  const calls: Call[] = []
  const mock = await listen(t, async (req, res) => {
    let data = ''
    for await (const chunk of req) data += chunk
    calls.push({
      path: req.url,
      authorized: req.headers.authorization === 'Bearer ' + fakeKey,
      body: JSON.parse(data),
    })
    if (respond) respond(res, calls.length)
    else complete(res, [architecture, simulation, { review }][(calls.length - 1) % 3])
  })
  process.env.FORMA_AGENT_URL = mock + '/v1/chat/completions'
  process.env.FORMA_AGENT_MODEL = 'workshop-model'
  process.env.FORMA_AGENT_KEY = fakeKey
  t.after(() => {
    delete process.env.FORMA_AGENT_URL
    delete process.env.FORMA_AGENT_MODEL
    delete process.env.FORMA_AGENT_KEY
  })
  // A distinct module instance per fixture isolates the process-level rate window.
  const { handleAgent } = await import(
    new URL('../agent.mjs?case=' + encodeURIComponent(t.name), import.meta.url).href
  )
  const origin = await listen(t, handleAgent)
  const url = origin + '/api/design'
  const post = (body: unknown = input, headers: Record<string, string> = {}) =>
    fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: origin, ...headers },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    })
  return { calls, url, post, origin }
}

test('a missing secret or invalid endpoint disables generation without contacting the provider', async (t) => {
  const { url, post, calls } = await fixture(t)
  delete process.env.FORMA_AGENT_KEY
  assert.deepEqual(await (await fetch(url)).json(), { available: false, model: '' })
  assert.equal((await post()).status, 503)
  process.env.FORMA_AGENT_KEY = fakeKey
  for (const endpoint of [
    '',
    'invalid',
    'file:///example',
    'http://user@127.0.0.1:1/v1/chat/completions',
    'http://example.invalid/v1/chat/completions',
  ]) {
    process.env.FORMA_AGENT_URL = endpoint
    assert.deepEqual(await (await fetch(url)).json(), { available: false, model: '' })
  }
  assert.equal(calls.length, 0)
})

test('architect, simulation and reviewer use distinct roles and validated outputs from earlier calls', async (t) => {
  const { url, post, calls } = await fixture(t)
  const info = await fetch(url)
  assert.equal(info.headers.get('cache-control'), 'no-store')
  assert.deepEqual(await info.json(), { available: true, model: 'workshop-model' })
  assert.equal(calls.length, 0)
  const constraints = { ...input, context }
  const response = await post(constraints)
  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), { scenario: draft, blueprint, review })
  assert.equal(calls.length, 3)
  for (const call of calls) {
    assert.equal(call.authorized, true)
    assert.equal(call.path, '/v1/chat/completions')
    assert.equal(call.body.model, 'workshop-model')
    assert.deepEqual(
      call.body.messages.map((m) => m.role),
      ['system', 'user'],
    )
    assert.equal(JSON.stringify(call.body).includes(fakeKey), false)
  }
  assert.equal(new Set(calls.map((call) => call.body.messages[0].content)).size, 3)
  assert.match(calls[1].body.messages[0].content, /Allowed cost components: ocr$/)
  assert.deepEqual(JSON.parse(calls[0].body.messages[1].content), constraints)
  assert.deepEqual(JSON.parse(calls[1].body.messages[1].content), {
    constraints,
    scenario: draft,
    nodes: hybridNodes,
  })
  assert.deepEqual(JSON.parse(calls[2].body.messages[1].content), {
    constraints,
    scenario: draft,
    blueprint,
  })
})

test('a new brief can select a category review rule without existing context', async (t) => {
  const evaluation = { ...simulation.evaluation, field: 'category', operator: 'equals', value: 'hardware' }
  const { post, calls } = await fixture(t, (res, n) =>
    complete(res, [architecture, { ...simulation, evaluation }, { review }][n - 1]),
  )
  const response = await post()
  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), {
    scenario: draft,
    blueprint: { ...blueprint, evaluation },
    review,
  })
  assert.deepEqual(JSON.parse(calls[0].body.messages[1].content), input)
})

test('same-origin JSON requests are required and malformed inputs never reach a model', async (t) => {
  const { url, post, calls, origin } = await fixture(t)
  assert.equal((await fetch(url, { method: 'OPTIONS' })).status, 405)
  assert.equal((await fetch(url, { method: 'POST', body: '{}' })).status, 403)
  assert.equal((await post(input, { Origin: 'null' })).status, 403)
  assert.equal((await post(input, { Origin: origin.replace('http:', 'https:') })).status, 403)
  assert.equal((await post(input, { 'Sec-Fetch-Site': 'cross-site' })).status, 403)
  assert.equal((await post(input, { 'Content-Type': 'text/plain' })).status, 415)
  assert.equal((await post('x'.repeat(16385))).status, 413)
  for (const bad of [
    '{}',
    'not JSON',
    { ...input, url: origin },
    { ...input, model: 'new-model' },
    { ...input, family: 'unknown' },
    { ...input, provider: 'unknown' },
    { ...input, brief: ' ' },
    { ...input, brief: 'a'.repeat(2001) },
    { ...input, requests: 0 },
    { ...input, users: 1.5 },
    { ...input, latency: '1' },
    { ...input, budget: 1_000_000_001 },
    { ...input, context: null },
    { ...input, context: { ...context, source: 'X'.repeat(181) } },
    { ...input, context: { ...context, risk: '' } },
    { ...input, context: { ...context, endpoint: origin } },
    { ...input, context: { title: 'Missing fields' } },
  ])
    assert.equal((await post(bad)).status, 400)
  assert.equal(calls.length, 0)
})

test('invalid drafts and reviewer failures return no partial result, secret or upstream diagnostics', async (t) => {
  const { post, calls } = await fixture(t, (res, n) => {
    if (n === 1) return complete(res, { nodes, scenario: { ...draft, stages: ['incomplete'] } })
    if (n === 2) return complete(res, { nodes, scenario: { ...draft, title: 'x'.repeat(101) } })
    if (n === 3) return complete(res, { nodes, scenario: { ...draft, extra: true } })
    if (n === 4) return complete(res, { nodes, scenario: { ...draft, brief: fakeKey } })
    if (n === 5) return complete(res, architecture)
    if (n === 6) return complete(res, simulation)
    if (n === 7) return complete(res, { review: 'x'.repeat(901) })
    if (n === 8) return res.writeHead(503).end(fakeKey)
    if (n === 9) return res.end('x'.repeat(65537))
    if (n === 10) return res.writeHead(302, { Location: '/forbidden' }).end()
    res.writeHead(500).end()
  })
  for (let i = 0; i < 8; i++) {
    const result = await post()
    assert.equal(result.status, 502)
    assert.deepEqual(await result.json(), {
      error: 'The design service did not return a valid reviewed design.',
    })
  }
  assert.equal(calls.length, 10)
})

test('a malformed graph cannot reach either downstream agent', async (t) => {
  const bad = [
    nodes.slice(0, -1),
    [...nodes, nodes[2]],
    [{ ...nodes[0], after: ['app'] }, ...nodes.slice(1)],
    [...nodes.slice(0, 4), { ...nodes[4], after: ['model'] }, ...nodes.slice(5)],
    [...nodes, { id: 'approval', after: ['monitor'], label: '<script>invalid</script>' }],
  ]
  const { post, calls } = await fixture(t, (res, n) =>
    complete(res, { scenario: draft, nodes: bad[n - 1] }),
  )
  for (const _ of bad) assert.equal((await post()).status, 502)
  assert.equal(calls.length, bad.length)
})

test('simulation must refer to the approved graph, use valid data domains and preserve the original nodes', async (t) => {
  const bad = [
    { nodes },
    { schema: { ...simulation.schema, category: 'prototype' } },
    { schema: { ...simulation.schema, choices: ['repeat', 'repeat'] } },
    { evaluation: { ...simulation.evaluation, value: 1000 } },
    { evaluation: { ...simulation.evaluation, field: 'category', operator: 'equals', value: 'unknown' } },
    { finops: { ...simulation.finops, node: 'app' } },
    { finops: { ...simulation.finops, node: 'training' } },
    { finops: { ...simulation.finops, units: -1 } },
    { monitoring: { ...simulation.monitoring, node: 'unknown' } },
    { monitoring: { ...simulation.monitoring, thresholdMs: 0 } },
    { monitoring: { ...simulation.monitoring, thresholdMs: 1.5 } },
    { monitoring: { ...simulation.monitoring, signal: fakeKey } },
  ]
  const { post, calls } = await fixture(t, (res, n) =>
    complete(res, n % 2 ? architecture : { ...simulation, ...bad[n / 2 - 1] }),
  )
  for (const _ of bad) assert.equal((await post()).status, 502)
  assert.equal(calls.length, bad.length * 2)
})

test('the three model calls share a bounded deadline', async (t) => {
  const { post } = await fixture(t, () => {})
  const timeout = AbortSignal.timeout.bind(AbortSignal)
  t.mock.method(AbortSignal, 'timeout', (ms: number) => timeout(ms === 90000 ? 50 : ms))
  const result = await post()
  assert.equal(result.status, 504)
  assert.deepEqual(await result.json(), { error: 'The design service timed out.' })
})

test(
  'concurrency stays bounded and releases capacity on provider failure',
  { timeout: 5000 },
  async (t) => {
    const waiting: ServerResponse[] = []
    let ready!: () => void
    const occupied = new Promise<void>((resolve) => {
      ready = resolve
    })
    const { post, calls } = await fixture(t, (res, n) => {
      if (n > 2) return res.writeHead(503).end()
      waiting.push(res)
      if (waiting.length === 2) ready()
    })
    const two = Promise.all([post(), post()])
    await occupied
    const rejected = await post()
    for (const res of waiting) res.writeHead(503).end()
    assert.equal(rejected.status, 429)
    assert.deepEqual(
      (await two).map((res) => res.status),
      [502, 502],
    )
    assert.equal((await post()).status, 502)
    assert.equal(calls.length, 3)
  },
)

test('the rolling rate cap prevents new provider calls after twelve accepted designs', async (t) => {
  const { calls, post } = await fixture(t)
  for (let i = 0; i < 12; i++) {
    const response = await post()
    assert.equal(response.status, 200)
    await response.json()
  }
  const response = await post()
  assert.equal(response.status, 429)
  assert.equal(response.headers.get('retry-after'), '60')
  assert.equal(calls.length, 36)
})

test('reverse-proxy origins, chained x-forwarded-proto and distinct gateway principals work safely', async (t) => {
  const { post, calls } = await fixture(t)
  process.env.FORMA_ALLOWED_ORIGIN = 'https://studio.enterprise.example'
  t.after(() => {
    delete process.env.FORMA_ALLOWED_ORIGIN
  })
  const okProxy = await post(input, {
    Origin: 'https://studio.enterprise.example',
    'X-Forwarded-Proto': 'https, http',
    'X-Auth-Request-User': 'architect-a',
  })
  assert.equal(okProxy.status, 200)
  for (let i = 1; i < 12; i++) {
    const res = await post(input, {
      Origin: 'https://studio.enterprise.example',
      'X-Auth-Request-User': 'architect-a',
    })
    assert.equal(res.status, 200)
  }
  const cappedA = await post(input, {
    Origin: 'https://studio.enterprise.example',
    'X-Auth-Request-User': 'architect-a',
  })
  assert.equal(cappedA.status, 429)
  const independentB = await post(input, {
    Origin: 'https://studio.enterprise.example',
    'X-Auth-Request-User': 'architect-b',
  })
  assert.equal(independentB.status, 200)
  assert.equal(calls.length, 39)
})

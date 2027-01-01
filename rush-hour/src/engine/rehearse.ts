import type { Assessment } from './model.ts'
import type { Run } from './simulate.ts'

/**
 * Takes the storm out of the studio. It writes a small stand-in model server that is slow, full or down at the same
 * moments as the run on screen, so people can practise with their real application and pay nothing for a model.
 */
export function rehearsal(a: Assessment, run: Run, minutes = 5): string {
  const main = [...a.parts.values()].find((p) => p.spec.model === 'main') ?? [...a.parts.values()].find((p) => p.kind === 'model'), id = main?.id ?? 'llm'
  const faults = run.faults.filter((f) => f.part === id).map((f) => ({ kind: f.kind, from: +f.from.toFixed(3), to: +f.to.toFixed(3), by: f.by ?? (f.kind === 'slow' ? 5 : f.kind === 'limit' ? 4 : 0.3) }))
  const plan = { minutes, firstWordMs: Math.round(main?.vars.ttft ?? 500), tokensPerSecond: Math.round(main?.vars.tps ?? 100), spread: main?.product.cv ?? 0.4, errorRate: 0.003, tokensPerMinute: Number.isFinite(main?.tokens?.now ?? Infinity) ? Math.round(main!.tokens!.now) : 0, typicalAnswerTokens: Math.round(main?.vars.out ?? 300), faults }
  return `#!/usr/bin/env node
// A stand-in model server for: ${a.scenario.title.replace(/[\r\n]/g, ' ')}
// It behaves like ${(main?.product.name ?? 'the model').replace(/[\r\n]/g, ' ')} did in the run you were looking at. It never calls a real model and costs nothing.
//
//   node rehearsal.mjs            starts on port 8787 and plays the ${faults.length ? 'storm' : 'day'} over ${minutes} minutes, again and again
//   node rehearsal.mjs 9000 20    on port 9000, over 20 minutes
//
// Then point your application at it, in a test environment only:
//   OPENAI_BASE_URL=http://localhost:8787/v1      or      ANTHROPIC_BASE_URL=http://localhost:8787
// Watch what your retries, time limits and fallbacks really do. It needs Node 20 or newer, and no packages.
import { createServer } from 'node:http'

const plan = ${JSON.stringify(plan, null, 2).replace(/\n/g, '\n')}
const port = Number(process.argv[2]) || 8787, length = (Number(process.argv[3]) || plan.minutes) * 60_000, began = Date.now()
const seen = { calls: 0, ok: 0, full: 0, failed: 0, down: 0 }
const place = () => ((Date.now() - began) % length) / length
const now = (kind) => plan.faults.find((f) => f.kind === kind && place() >= f.from && place() < f.to)
/** A bucket of tokens that refills at a steady pace, as a vendor's limit does. */
let level = plan.tokensPerMinute / 3, last = Date.now()
function room(tokens) {
  if (!plan.tokensPerMinute) return true
  const cut = now('limit'), rate = plan.tokensPerMinute / 60_000 / (cut ? cut.by : 1)
  level = Math.min(plan.tokensPerMinute / 3, level + (Date.now() - last) * rate); last = Date.now()
  if (level < tokens) return false
  level -= tokens
  return true
}
const wait = (ms) => new Promise((go) => setTimeout(go, ms))
/** Uneven, like the real thing: most calls are near the average, and a few are far slower. */
const uneven = (ms) => ms * Math.exp(plan.spread * Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random()) - plan.spread ** 2 / 2)
const words = 'This is a practice answer from a stand-in model. It is not real, and nobody should act on it.'.split(' ')

createServer(async (req, res) => {
  const send = (status, body, head = {}) => { if (!res.headersSent) { res.writeHead(status, { 'content-type': 'application/json', ...head }); res.end(JSON.stringify(body)) } }
  if (req.method === 'GET') return send(200, { running: true, place: +place().toFixed(3), now: plan.faults.filter((f) => now(f.kind) === f).map((f) => f.kind), seen })
  let text = ''
  for await (const part of req) { text += part; if (text.length > 20_000_000) return send(413, { error: { message: 'Too large' } }) }
  let ask = {}
  try { ask = JSON.parse(text) } catch { return send(400, { error: { type: 'invalid_request_error', message: 'That was not JSON.' } }) }
  seen.calls++
  const claude = req.url.includes('/messages'), fail = (status, type, message, head) => send(status, claude ? { type: 'error', error: { type, message } } : { error: { type, message, code: type } }, head)
  if (now('down')) { seen.down++; await wait(400 + Math.random() * 800); return fail(503, 'overloaded_error', 'The model is not answering.') }
  const long = Math.min(ask.max_tokens ?? ask.max_completion_tokens ?? 1e9, Math.max(8, Math.round(uneven(plan.typicalAnswerTokens)))), input = Math.ceil(text.length / 4)
  if (!room(input + long)) { seen.full++; return fail(429, 'rate_limit_error', 'Too many tokens this minute.', { 'retry-after': '5' }) }
  const slow = now('slow'), bad = now('errors')
  if (Math.random() < plan.errorRate + (bad ? bad.by : 0)) { seen.failed++; await wait(uneven(plan.firstWordMs)); return fail(500, 'api_error', 'Something went wrong.') }
  const by = slow ? slow.by : 1, answer = Array.from({ length: Math.min(4000, Math.ceil(long * 0.75)) }, (_, i) => words[i % words.length]), each = (1000 / plan.tokensPerSecond) * (long / answer.length) * by, id = 'practice-' + seen.calls, model = ask.model ?? 'practice'
  await wait(uneven(plan.firstWordMs) * by)
  if (!ask.stream) {
    await wait(each * answer.length); seen.ok++
    return send(200, claude ? { id, type: 'message', role: 'assistant', model, content: [{ type: 'text', text: answer.join(' ') }], stop_reason: 'end_turn', usage: { input_tokens: input, output_tokens: long } }
      : { id, object: 'chat.completion', model, choices: [{ index: 0, message: { role: 'assistant', content: answer.join(' ') }, finish_reason: 'stop' }], usage: { prompt_tokens: input, completion_tokens: long, total_tokens: input + long } })
  }
  res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache' })
  const put = (data, event) => res.write((event ? 'event: ' + event + '\\n' : '') + 'data: ' + (typeof data === 'string' ? data : JSON.stringify(data)) + '\\n\\n')
  if (claude) { put({ type: 'message_start', message: { id, type: 'message', role: 'assistant', model, content: [], usage: { input_tokens: input, output_tokens: 0 } } }, 'message_start'); put({ type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } }, 'content_block_start') }
  for (let i = 0; i < answer.length; i += 4) {
    if (res.destroyed) return
    const piece = answer.slice(i, i + 4).join(' ') + ' '
    if (claude) put({ type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: piece } }, 'content_block_delta'); else put({ id, object: 'chat.completion.chunk', model, choices: [{ index: 0, delta: { content: piece }, finish_reason: null }] })
    await wait(each * 4)
  }
  if (claude) { put({ type: 'content_block_stop', index: 0 }, 'content_block_stop'); put({ type: 'message_delta', delta: { stop_reason: 'end_turn' }, usage: { output_tokens: long } }, 'message_delta'); put({ type: 'message_stop' }, 'message_stop') }
  else { put({ id, object: 'chat.completion.chunk', model, choices: [{ index: 0, delta: {}, finish_reason: 'stop' }] }); put('[DONE]') }
  seen.ok++; res.end()
}).listen(port, '127.0.0.1', () => console.log('Practice model on http://localhost:' + port + '. ' + (plan.faults.length ? plan.faults.map((f) => f.kind + ' from ' + Math.round(f.from * length / 1000) + ' s to ' + Math.round(f.to * length / 1000) + ' s').join(', ') + '.' : 'No faults are planned.') + ' Open it in a browser to see the count.'))
`
}

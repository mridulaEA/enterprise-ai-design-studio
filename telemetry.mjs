// Keep the trace schema closed. Never pass raw requests, responses, exceptions or model text here.
import { randomBytes } from 'node:crypto'
import { setTimeout as sleep } from 'node:timers/promises'

function rate(value) {
  if (!/^\d{1,7}(?:\.\d{1,12})?$/.test(value ?? '')) return null
  return Number(value)
}

function count(value) {
  return Number.isSafeInteger(value) && value >= 0 && value <= 1e10 ? value : null
}

export function meter(usage, env = process.env) {
  const input = count(usage?.prompt_tokens)
  const output = count(usage?.completion_tokens)
  const cached = count(usage?.prompt_tokens_details?.cached_tokens)
  const inRate = rate(env.FORMA_INPUT_USD_PER_MILLION)
  const outRate = rate(env.FORMA_OUTPUT_USD_PER_MILLION)
  const cachedRate = rate(env.FORMA_CACHED_USD_PER_MILLION)
  const split = env.FORMA_CACHED_USD_PER_MILLION !== undefined
  const consistent = cached === null || (input !== null && cached <= input)
  const priced =
    consistent &&
    input !== null &&
    output !== null &&
    inRate !== null &&
    outRate !== null &&
    (!split || (cached !== null && cachedRate !== null))
  const discounted = split ? cached : 0
  const estimateUsd = priced
    ? ((input - discounted) * inRate + discounted * (cachedRate ?? 0) + output * outRate) / 1e6
    : null
  // This extension is accepted only when the gateway explicitly specifies USD.
  const reportedUsd =
    Number.isFinite(usage?.cost_usd) && usage.cost_usd >= 0 && usage.cost_usd <= 1e9 ? usage.cost_usd : null
  return { input, output, cached: consistent ? cached : null, estimateUsd, reportedUsd }
}

function total(stages, key) {
  return stages.length && stages.every((stage) => stage[key] !== null)
    ? stages.reduce((sum, stage) => sum + stage[key], 0)
    : null
}
const nano = (ms) => String(BigInt(ms) * 1000000n)
const id = (n) => randomBytes(n).toString('hex')
const stringAttr = (key, stringValue) => ({ key, value: { stringValue } })

const retryable = new Set([429, 502, 503, 504])
const exportBudgetMs = 2000

function retryDelay(value) {
  if (value && /^\d+$/.test(value)) return Number(value) * 1000
  const date = value?.endsWith('GMT') ? Date.parse(value) : NaN
  if (Number.isFinite(date)) return Math.max(0, date - Date.now())
  return 100 + Math.floor(Math.random() * 100)
}

async function publish(spans, callerSignal) {
  if (!process.env.FORMA_OTLP_TRACES_URL) return 'disabled'
  try {
    const url = new URL(process.env.FORMA_OTLP_TRACES_URL)
    const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
    if (
      url.username ||
      url.password ||
      url.hash ||
      url.search ||
      !(url.protocol === 'https:' || (local && url.protocol === 'http:'))
    )
      return 'failed'
    const token = process.env.FORMA_OTLP_TOKEN?.trim()
    const deadline = performance.now() + exportBudgetMs
    const timeout = AbortSignal.timeout(exportBudgetMs)
    const signal = callerSignal ? AbortSignal.any([callerSignal, timeout]) : timeout
    const request = {
      method: 'POST',
      redirect: 'error',
      signal,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: 'Bearer ' + token } : {}),
      },
      body: JSON.stringify({
        resourceSpans: [
          {
            resource: { attributes: [stringAttr('service.name', 'forma')] },
            scopeSpans: [{ scope: { name: 'forma.agent' }, spans }],
          },
        ],
      }),
    }
    // Replay the same spans once only on an explicit transient response. A transport
    // error leaves acceptance unknown, and partial success must never be replayed.
    let response = await fetch(url, request)
    if (retryable.has(response.status)) {
      const delay = retryDelay(response.headers.get('retry-after'))
      await response.body?.cancel()
      if (signal.aborted || performance.now() + delay >= deadline) return 'failed'
      await sleep(delay, undefined, { signal })
      if (signal.aborted || performance.now() >= deadline) return 'failed'
      response = await fetch(url, request)
    }
    if (!response.ok) {
      await response.body?.cancel()
      return 'failed'
    }
    let buffer = ''
    if (response.body)
      for await (const chunk of response.body) {
        buffer += Buffer.from(chunk).toString()
        if (buffer.length > 8192) return 'failed'
      }
    const partial = buffer.trim() && JSON.parse(buffer).partialSuccess
    return partial && (Number(partial.rejectedSpans) > 0 || partial.errorMessage) ? 'partial' : 'accepted'
  } catch {
    return 'failed'
  }
}

export function beginRun(operation, emit, callerSignal) {
  const traceId = id(16),
    rootId = id(8),
    start = Date.now()
  const stages = []
  let pending
  function complete(ok) {
    if (!pending) return
    const stage = { ...pending, ms: Math.max(0, Date.now() - pending.start), ok }
    stages.push(stage)
    pending = undefined
    emit({ type: 'stage', stage })
  }
  return {
    start(name) {
      complete(true)
      pending = { name, start: Date.now(), spanId: id(8), ...meter(null) }
      emit({ type: 'start', name, traceId })
      return '00-' + traceId + '-' + pending.spanId + '-01'
    },
    usage(data) {
      Object.assign(pending, meter(data))
    },
    async finish(ok, scores) {
      complete(ok)
      const ms = Math.max(0, Date.now() - start)
      const root = {
        traceId,
        spanId: rootId,
        name: 'forma.' + operation,
        kind: 2,
        startTimeUnixNano: nano(start),
        endTimeUnixNano: nano(start + ms),
        status: { code: ok ? 1 : 2 },
        attributes: [],
      }
      if (scores)
        for (const [key, value] of Object.entries(scores))
          root.attributes.push({ key: 'forma.eval.' + key, value: { intValue: String(value) } })
      const spans = stages.map((stage) => {
        const attributes = []
        for (const [field, key] of [
          ['input', 'gen_ai.usage.input_tokens'],
          ['output', 'gen_ai.usage.output_tokens'],
          ['cached', 'gen_ai.usage.cache_read.input_tokens'],
          ['estimateUsd', 'forma.estimate.usd'],
          ['reportedUsd', 'forma.reported.usd'],
        ]) {
          if (stage[field] !== null)
            attributes.push({
              key,
              value: field.endsWith('Usd')
                ? { doubleValue: stage[field] }
                : { intValue: String(stage[field]) },
            })
        }
        return {
          traceId,
          parentSpanId: rootId,
          spanId: stage.spanId,
          name: 'forma.' + stage.name,
          kind: 3,
          startTimeUnixNano: nano(stage.start),
          endTimeUnixNano: nano(stage.start + stage.ms),
          status: { code: stage.ok ? 1 : 2 },
          attributes,
        }
      })
      const delivery = await publish([root, ...spans], callerSignal)
      return {
        operation,
        traceId,
        start,
        ms,
        ok,
        delivery,
        stages,
        input: total(stages, 'input'),
        output: total(stages, 'output'),
        estimateUsd: total(stages, 'estimateUsd'),
        reportedUsd: total(stages, 'reportedUsd'),
      }
    },
  }
}

// One contract for untrusted model replies, JSON import and the local generator.
const required = ['client', 'app', 'model', 'data', 'guard', 'monitor']
export const specialists = Object.freeze(
  'ingest queue stream transform redact embed rerank feature rules tool approval audit delivery archive training registry evaluate router index ocr transcribe reconcile batch notify vector graph search ledger twin enrich forecast'.split(
    ' ',
  ),
)
const kinds = new Set([...required, 'identity', 'cache', 'gateway', ...specialists])
function check(condition, what) {
  if (!condition) throw new Error('Invalid architecture: ' + what)
}
function object(v, fields) {
  const keys = fields.split(' ')
  check(
    v &&
      typeof v === 'object' &&
      !Array.isArray(v) &&
      keys.length === Object.keys(v).length &&
      keys.every((k) => Object.hasOwn(v, k)),
    fields,
  )
  return v
}
function text(v, limit = 100) {
  check(
    typeof v === 'string' && v.trim().length && v.length <= limit && !/[\u0000-\u001f\u007f]/.test(v),
    'plain text',
  )
  return v.trim()
}
const number = (v, min, max) => Number.isFinite(v) && v >= min && v <= max

export function readGraph(raw) {
  check(Array.isArray(raw) && number(raw.length, 7, 18), '7 to 18 components')
  const seen = new Set()
  const nodes = raw.map((v, i) => {
    const { id, label, after } = object(v, 'id label after')
    check(kinds.has(id) && !seen.has(id), 'duplicate or unknown component')
    check(
      Array.isArray(after) &&
        new Set(after).size === after.length &&
        after.every((p) => seen.has(p)) &&
        (i === 0 ? id === 'client' && !after.length : number(after.length, 1, 3)),
      'dependencies for ' + id,
    )
    seen.add(id)
    return { id, label: text(label, 36), after: [...after] }
  })
  check(
    required.every((k) => seen.has(k)) && specialists.some((k) => seen.has(k)),
    'missing essential component',
  )
  return nodes
}

export function readBlueprint(raw) {
  const plan = object(raw, 'nodes schema evaluation finops monitoring')
  const nodes = readGraph(plan.nodes)
  const policy = readPolicy(plan)
  const f = object(plan.finops, 'node driver units')
  const m = object(plan.monitoring, 'node signal thresholdMs')
  check(
    specialists.includes(f.node) && nodes.some((n) => n.id === f.node) && number(f.units, 0.01, 1000),
    'cost driver',
  )
  check(
    nodes.some((n) => n.id === m.node) &&
      Number.isInteger(m.thresholdMs) &&
      number(m.thresholdMs, 1, 86400000),
    'monitoring threshold',
  )
  return {
    nodes,
    ...policy,
    finops: { node: f.node, driver: text(f.driver), units: f.units },
    monitoring: { node: m.node, signal: text(m.signal), thresholdMs: m.thresholdMs },
  }
}

export function readPolicy(plan) {
  const { category, choices, measure, min, max } = object(plan.schema, 'category choices measure min max')
  for (const key of [category, measure])
    check(
      typeof key === 'string' &&
        /^[a-z][a-z0-9_]{0,31}$/.test(key) &&
        !['example', 'authorized', 'constructor', 'prototype'].includes(key),
      'record field',
    )
  check(category !== measure && Array.isArray(choices) && number(choices.length, 2, 6), 'categories')
  const values = choices.map((x) => text(x, 32))
  check(new Set(values).size === values.length && !values.includes('unseen'), 'category values')
  check(
    Number.isInteger(min) && Number.isInteger(max) && min >= -1e9 && max <= 1e9 && min < max,
    'measurement range',
  )
  const { name, field, operator, value, action } = object(
    plan.evaluation,
    'name field operator value action',
  )
  check(
    field === 'measure'
      ? ['gte', 'lte'].includes(operator) && number(value, min, max)
      : field === 'category' && operator === 'equals' && values.includes(value),
    'review condition',
  )
  return {
    schema: { category, choices: values, measure, min, max },
    evaluation: { name: text(name), field, operator, value, action: text(action) },
  }
}

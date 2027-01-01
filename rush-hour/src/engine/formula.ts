/**
 * A small, safe formula reader. Prices and capacities are written as formulas in the catalogue,
 * so every figure on screen can show how it was worked out. Nothing is ever passed to eval.
 */
export type Vars = Record<string, number>
type Node =
  | { t: 'num'; v: number }
  | { t: 'var'; n: string }
  | { t: 'bin'; op: string; a: Node; b: Node }
  | { t: 'fn'; n: string; args: Node[] }

const FN: Record<string, (...a: number[]) => number> = {
  min: Math.min, max: Math.max, ceil: Math.ceil, round: Math.round,
}
const cache = new Map<string, Node>()

export function parse(source: string): Node {
  const hit = cache.get(source)
  if (hit) return hit
  const tokens = source.match(/\d+\.?\d*(?:e[+-]?\d+)?|\.\d+|[A-Za-z_]\w*|[-+*/(),]/g) ?? []
  if (tokens.join('') !== source.replace(/\s+/g, '')) throw new Error(`Cannot read formula: ${source}`)
  let i = 0
  const eat = (t: string) => { if (tokens[i] !== t) throw new Error(`Expected "${t}" in: ${source}`); i++ }
  const atom = (): Node => {
    const t = tokens[i++]
    if (t === undefined) throw new Error(`Formula ends early: ${source}`)
    if (t === '(') { const e = sum(); eat(')'); return e }
    if (t === '-') return { t: 'bin', op: '-', a: { t: 'num', v: 0 }, b: atom() }
    if (/^[\d.]/.test(t)) return { t: 'num', v: Number(t) }
    if (!/^[A-Za-z_]/.test(t)) throw new Error(`Unexpected "${t}" in: ${source}`)
    if (tokens[i] !== '(') return { t: 'var', n: t }
    if (!Object.hasOwn(FN, t)) throw new Error(`Unknown function ${t}`)
    i++
    const args = [sum()]
    while (tokens[i] === ',') { i++; args.push(sum()) }
    eat(')')
    return { t: 'fn', n: t, args }
  }
  const chain = (next: () => Node, ops: string[]) => (): Node => {
    let a = next()
    while (ops.includes(tokens[i]!)) { const op = tokens[i++]!; a = { t: 'bin', op, a, b: next() } }
    return a
  }
  const product = chain(atom, ['*', '/'])
  const sum: () => Node = chain(product, ['+', '-'])
  const tree = sum()
  if (i !== tokens.length) throw new Error(`Cannot read the end of: ${source}`)
  cache.set(source, tree)
  return tree
}

const run = (n: Node, v: Vars): number => {
  switch (n.t) {
    case 'num': return n.v
    case 'var': {
      const x = v[n.n]
      if (x === undefined) throw new Error(`Formula needs "${n.n}", which is not set`)
      return x
    }
    case 'fn': return FN[n.n]!(...n.args.map((a) => run(a, v)))
    case 'bin': {
      const a = run(n.a, v), b = run(n.b, v)
      return n.op === '+' ? a + b : n.op === '-' ? a - b : n.op === '*' ? a * b : b === 0 ? 0 : a / b
    }
  }
}
export const evaluate = (source: string, vars: Vars) => run(parse(source), vars)

export const short = (x: number) => {
  const a = Math.abs(x)
  if (a >= 1e9) return `${+(x / 1e9).toPrecision(3)} billion`
  if (a >= 1e6) return `${+(x / 1e6).toPrecision(3)} million`
  if (a >= 1000) return Math.round(x).toLocaleString('en-US')
  return String(+x.toPrecision(3))
}

/** The formula with its numbers filled in, in plain words: "720,000 calls × 1,200 input tokens". */
export function explain(source: string, vars: Vars, names: Record<string, string>): string {
  const rank = (n: Node) => (n.t === 'bin' ? ('+-'.includes(n.op) ? 1 : 2) : 3)
  const say = (n: Node): string => {
    if (n.t === 'num') return short(n.v)
    if (n.t === 'var') return `${short(vars[n.n] ?? 0)} ${names[n.n] ?? n.n}`
    if (n.t === 'fn') return n.n === 'max' ? `the larger of ${n.args.map(say).join(' and ')}` : n.n === 'min' ? `the smaller of ${n.args.map(say).join(' and ')}` : `${say(n.args[0]!)} rounded up`
    const wrap = (c: Node, right = false) => (rank(c) < rank(n) || (right && rank(c) === rank(n) && '-/'.includes(n.op)) ? `(${say(c)})` : say(c))
    const op = { '*': '×', '/': '÷', '+': '+', '-': '−' }[n.op]
    return `${wrap(n.a)} ${op} ${wrap(n.b, true)}`
  }
  return say(parse(source))
}

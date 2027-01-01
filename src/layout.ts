// Layout is independent of simulation measurements so movement only occurs on
// a topology or viewport change. Inputs are already in topological order.
type Point = [number, number]
type Link = [string, string]
export const card = { width: 210, height: 88 }
const stepX = card.width + 54,
  stepY = card.height + 52
const point = (col: number, row: number): Point => [10 + (col * stepX) / 2, 10 + (row * stepY) / 2]

function columns(count: number, aspect: number) {
  if (aspect < 1.05) return Math.min(2, count)
  let best = 1,
    score = 0
  for (let cols = 2; cols <= Math.min(7, count); cols++) {
    const rows = Math.ceil(count / cols)
    const scale = Math.min(aspect / (cols * stepX), 1 / (rows * stepY))
    const fill = count / (rows * cols)
    const fit = scale * (0.92 + 0.08 * fill)
    if (fit > score) {
      score = fit
      best = cols
    }
  }
  return best
}

// Start with folded reading orders. Move nearby branches beside their join
// by exchanging grid positions, including any unused cells.
function arrange(ids: string[], links: Link[], cols: number, rows: number) {
  const n = cols * rows
  const xs = Array.from({ length: n }, (_, i) => i % cols)
  const ys = xs.map((_, i) => Math.floor(i / cols))
  const pairs = links.map(([a, b]) => [ids.indexOf(a), ids.indexOf(b)])
  const score = (pos: number[]) => {
    let total = (xs[pos[0]] + ys[pos[0]]) * 20
    for (const [a, b] of pairs) {
      const dx = xs[pos[b]] - xs[pos[a]],
        dy = ys[pos[b]] - ys[pos[a]]
      const d = Math.abs(dx) + Math.abs(dy)
      // Prefer clear one-segment links and discourage backtracking up a page.
      total +=
        5 * (d - 1) ** 2 + (d > 1 && (!dx || !dy) ? 3 : 0) + Math.abs(dy) * 0.35 + Math.max(0, -dy) * 1.8
      if (b === a + 1) total += Math.max(0, d - 1) * 1.5
    }
    return total
  }
  let best: number[] = [],
    min = Infinity
  for (const style of [0, 1, 2]) {
    const pos = xs.map((x, i) => {
      if (style === 0) return ys[i] * cols + (ys[i] % 2 ? cols - 1 - x : x)
      if (style === 1) return i
      const col = Math.floor(i / rows)
      return (col % 2 ? rows - 1 - (i % rows) : i % rows) * cols + col
    })
    let cost = score(pos)
    for (let round = 0; round < 8; round++) {
      let move: Point | undefined
      for (let a = 0; a < ids.length; a++)
        for (let b = a + 1; b < n; b++) {
          const u = pos[a],
            v = pos[b]
          pos[a] = v
          pos[b] = u
          const value = score(pos)
          if (value < cost - 0.001) {
            cost = value
            move = [a, b]
          }
          pos[a] = u
          pos[b] = v
        }
      if (!move) break
      const [a, b] = move
      ;[pos[a], pos[b]] = [pos[b], pos[a]]
    }
    if (cost < min) {
      best = pos
      min = cost
    }
  }
  return best
}

function rounded(points: Point[]) {
  let path = 'M' + points[0].join(' ')
  for (let i = 1; i < points.length - 1; i++) {
    const [x, y] = points[i],
      [px, py] = points[i - 1],
      [nx, ny] = points[i + 1]
    const radius = Math.min(
      10,
      (Math.abs(x - px) + Math.abs(y - py)) / 2,
      (Math.abs(x - nx) + Math.abs(y - ny)) / 2,
    )
    path += 'L' + (x + Math.sign(px - x) * radius) + ' ' + (y + Math.sign(py - y) * radius)
    path +=
      'Q' + x + ' ' + y + ' ' + (x + Math.sign(nx - x) * radius) + ' ' + (y + Math.sign(ny - y) * radius)
  }
  return path + 'L' + points.at(-1)!.join(' ')
}

export function layout(ids: string[], links: Link[], aspect = 2.2) {
  const cols = columns(ids.length, aspect),
    rows = Math.ceil(ids.length / cols)
  const grid = arrange(ids, links, cols, rows)
  const width = cols * stepX + 20,
    height = rows * stepY + 20
  // Alternating lines represent card centers and the corridors between cards.
  // Even a long route can turn around a filled row via the outer corridors.
  const stride = cols * 2 + 1,
    cells = stride * (rows * 2 + 1)
  const cell = (slot: number) => (2 * Math.floor(slot / cols) + 1) * stride + 2 * (slot % cols) + 1
  const xy = (k: number) => point(k % stride, Math.floor(k / stride))
  const occupied = new Set(grid.slice(0, ids.length).map(cell))
  const byId = new Map(ids.map((id, i) => [id, cell(grid[i])]))
  const positions = new Map([...byId].map(([id, k]) => [id, xy(k)]))
  const strokes = new Map<number, number>()
  const visits = new Uint8Array(cells)
  const key = (a: number, b: number) => Math.min(a, b) * cells + Math.max(a, b)
  // Reserve direct links before routing branches so an early join cannot
  // force an adjacent pair of cards to take a long detour.
  const distance = ([a, b]: Link) => {
    const [x, y] = positions.get(a)!,
      [u, v] = positions.get(b)!
    return Math.abs(x - u) / stepX + Math.abs(y - v) / stepY
  }
  const ordered = links.map((pair, i) => ({ pair, i })).sort((a, b) => distance(a.pair) - distance(b.pair))
  const edges = ordered.map(({ pair: [from, to], i: index }) => {
    const start = byId.get(from)!,
      end = byId.get(to)!
    // State includes the incoming axis, so adding a bend has a real cost.
    const cost = new Float64Array(2 * cells).fill(Infinity)
    const parent = new Int32Array(2 * cells).fill(-1)
    const queue = [2 * start, 2 * start + 1]
    cost[2 * start] = cost[2 * start + 1] = 0
    for (let i = 0; i < queue.length; i++) {
      const state = queue[i],
        k = state >> 1
      if (k === end) continue
      for (const d of [-1, 1, -stride, stride]) {
        const next = k + d
        if (next < 0 || next >= cells || (next !== end && occupied.has(next))) continue
        const vertical = Math.abs(d) === stride
        if (!vertical && Math.floor(next / stride) !== Math.floor(k / stride)) continue
        const target = 2 * next + Number(vertical)
        const overlap = strokes.get(key(k, next)) ?? 0
        const distance =
          cost[state] +
          (vertical ? 10 : 13) +
          ((state & 1) !== Number(vertical) ? 20 : 0) +
          overlap * 80 +
          visits[next] * 12
        if (distance >= cost[target]) continue
        parent[target] = state
        cost[target] = distance
        queue.push(target)
      }
    }
    let state = 2 * end + Number(cost[2 * end + 1] < cost[2 * end])
    const path: number[] = []
    for (; state !== -1; state = parent[state]) path.unshift(state >> 1)
    if (path.length < 2) throw Error('Unroutable diagram link ' + from + ' → ' + to)
    for (let i = 1; i < path.length; i++) {
      const segment = key(path[i - 1], path[i])
      strokes.set(segment, (strokes.get(segment) ?? 0) + 1)
      if (i < path.length - 1) visits[path[i]]++
    }
    const points = path
      .filter((k, i) => !i || i === path.length - 1 || k - path[i - 1] !== path[i + 1] - k)
      .map(xy)
    const trim = ([x, y]: Point, [a, b]: Point): Point => [
      x + (Math.sign(a - x) * card.width) / 2,
      y + (Math.sign(b - y) * card.height) / 2,
    ]
    points[0] = trim(points[0], points[1])
    points[points.length - 1] = trim(points.at(-1)!, points.at(-2)!)
    return { from, to, points, path: rounded(points), index }
  })
  return { width, height, positions, edges: edges.sort((a, b) => a.index - b.index), cols, rows }
}

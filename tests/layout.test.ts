import assert from 'node:assert/strict'
import { test } from 'node:test'
import { scenarios } from '../src/catalog'
import { architecture } from '../src/architecture'
import { defaults } from '../src/engine'
import { card, layout } from '../src/layout'

function checkLayout(ids: string[], links: [string, string][], aspect: number) {
  const { positions, width, height, edges } = layout(ids, links, aspect)
  assert.deepEqual([...positions.keys()], ids)
  assert.deepEqual(
    edges.map((e) => [e.from, e.to]),
    links,
  )
  for (const [key, [x, y]] of positions) {
    assert(
      x >= card.width / 2 &&
        x <= width - card.width / 2 &&
        y >= card.height / 2 &&
        y <= height - card.height / 2,
    )
    for (const [other, [a, b]] of positions) {
      if (key !== other) assert(Math.abs(x - a) > card.width || Math.abs(y - b) > card.height)
    }
  }
  for (const { points, path, from, to } of edges) {
    assert.doesNotMatch(path, /NaN|Infinity|undefined/)
    for (const [id, offset] of [
      [from, 0],
      [to, -1],
    ] as const) {
      const [x, y] = positions.get(id)!
      const [a, b] = points.at(offset)!
      assert.equal(Math.max((Math.abs(x - a) * 2) / card.width, (Math.abs(y - b) * 2) / card.height), 1)
    }
    for (let i = 1; i < points.length; i++) {
      const [x, y] = points[i - 1],
        [a, b] = points[i]
      assert(x === a || y === b)
      assert(x >= 0 && x <= width && y >= 0 && y <= height)
      for (const [key, [cx, cy]] of positions) {
        if (key === from || key === to) continue
        // Ten units of clearance also cover the rounded SVG elbows.
        const dx = Math.max(cx - Math.max(a, x), Math.min(a, x) - cx)
        const dy = Math.max(cy - Math.max(b, y), Math.min(b, y) - cy)
        assert(
          dx >= card.width / 2 + 10 || dy >= card.height / 2 + 10,
          from + ' → ' + to + ' crosses ' + key,
        )
      }
    }
  }
}
test('each catalog diagram fits at portrait, tablet and desktop ratios with clear node boundaries', () => {
  for (const s of scenarios) {
    const graph = architecture(s, defaults(s))
    for (const aspect of [0.65, 1.45, 2.25]) checkLayout(graph.keys, graph.edges, aspect)
  }
})

test('split and join paths are deterministic with different branch counts', () => {
  for (let n = 7; n <= 20; n++) {
    const ids = Array.from({ length: n }, (_, i) => 'step-' + i)
    const links: [string, string][] = []
    ids.slice(1).forEach((id, i) => {
      links.push([ids[i], id])
      if (i >= 3 && i % 2 === 0) links.push([ids[i - 3], id])
    })
    for (const aspect of [0.55, 1.8, 3.1]) checkLayout(ids, links, aspect)
    assert.deepEqual(layout(ids, links), layout(ids, links))
  }
})

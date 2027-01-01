import { describe, expect, it } from 'vitest'
import { EXPORTS } from '../src/engine/exports.ts'
import { crc32, zip } from '../src/engine/zip.ts'
import { patterns } from '../src/library/patterns.ts'
import { scenarios } from '../src/library/scenarios.ts'
import { evidence, plain, TARGETS } from './helpers.ts'

/** Splits one CSV line the way a spreadsheet does. */
const cells = (line: string) => { const out: string[] = []; let now = '', quoted = false; for (const c of line) { if (c === '"') quoted = !quoted; else if (c === ',' && !quoted) { out.push(now); now = ''; continue } now += c } return [...out, now] }
const pack = (id: string, target: (typeof TARGETS)[number]) => ({ ...evidence(id, plain(id, target), new Set(['owner']), { requests: 200 }), declared: new Set(['owner']) })
/** Brackets that open must close, outside strings and comments. */
function balanced(text: string): boolean {
  const open: string[] = []; const ends: Record<string, string> = { '}': '{', ')': '(', ']': '[' }
  for (const line of text.split('\n')) { const bare = line.replace(/"(?:[^"\\]|\\.)*"/g, '').replace(/(^|\s)(#|\/\/).*$/, ''); for (const c of bare) { if ('{(['.includes(c)) open.push(c); else if (c in ends && open.pop() !== ends[c]) return false } }
  return open.length === 0
}
describe('what you take away', () => {
  it.each(patterns.map((p) => [p.id, scenarios.find((s) => s.pattern === p.id)!.id] as const))('%s: every file is complete and readable by the tool it is for', (_, id) => {
    const p = pack(id, 'aws')
    for (const e of EXPORTS) for (const f of e.files(p)) {
      expect(f.text.length, f.name).toBeGreaterThan(60); expect(f.text.match(/.{0,60}(undefined|NaN|\[object Object\]).{0,40}/)?.[0], f.name).toBeUndefined()
      if (f.name.endsWith('.json') || f.name.endsWith('.sarif')) expect(() => JSON.parse(f.text), f.name).not.toThrow()
      if (f.name.endsWith('.jsonl')) for (const l of f.text.trim().split('\n')) expect(JSON.parse(l).target_percent).toBeGreaterThan(0)
      if (f.kind === 'csv') { const rows = f.text.trim().split('\n').map(cells); for (const r of rows) expect(r.length, `${f.name}: ${r[0]}`).toBe(rows[0]!.length) }
    }
  })
  it('the bill in the spreadsheet adds up to the bill on the page', () => { const p = pack('bank-dispute', 'azure'), rows = EXPORTS.find((e) => e.id === 'bill')!.files(p)[0]!.text.trim().split('\n').slice(1).map(cells); expect(rows.reduce((n, r) => n + Number(r[7]), 0)).toBeCloseTo(p.a.total, 0) })
  it('the findings use the format that scanners read', () => { const f = EXPORTS.find((e) => e.id === 'materials')!.files(pack('bank-dispute', 'aws'))[1]!, j = JSON.parse(f.text); expect(j.version).toBe('2.1.0'); for (const r of j.runs[0].results) expect(j.runs[0].tool.driver.rules.some((x: { id: string }) => x.id === r.ruleId)).toBe(true) })
  it('the diagram names every part', () => { const p = pack('bank-dispute', 'gcp'), t = EXPORTS.find((e) => e.id === 'map')!.files(p)[0]!.text; expect(t).toMatch(/^(flowchart|graph) /m); for (const x of p.a.parts.values()) expect(t, x.name).toContain(x.name) })
})
describe('infrastructure code', () => {
  const infra = (id: string, t: (typeof TARGETS)[number]) => EXPORTS.find((e) => e.id === 'infra')!.files(pack(id, t))
  it.each(TARGETS)('on %s it closes every block, tags what it makes and holds no secrets', (t) => {
    for (const p of patterns) { const files = infra(scenarios.find((s) => s.pattern === p.id)!.id, t); if (files.some((f) => f.kind === 'hcl')) { const all = files.map((f) => f.text).join(); expect(all.includes('required_version'), p.id).toBe(true); expect(all.includes('cost_center'), p.id).toBe(true) } for (const f of files) {
      if (f.kind === 'hcl') expect(balanced(f.text), `${p.id} ${f.name}`).toBe(true)
      if (f.kind === 'yaml') { const docs = f.text.split(/^---$/m).filter((d) => d.trim() && !/^\s*(#.*\n?)*\s*$/.test(d)); for (const d of docs) { expect(d, f.name).toMatch(/^apiVersion: /m); expect(d, f.name).toMatch(/^kind: /m) } if (/^kind: (Deployment|StatefulSet)$/m.test(f.text)) expect(f.text, p.id).toMatch(/runAsNonRoot: true/); expect(f.text, p.id).toMatch(/pod-security.kubernetes.io\/enforce: restricted/) }
      expect(/(password|secret|api_?key)\s*[=:]\s*"[^"$]{6,}"/i.test(f.text), `${p.id} ${f.name}`).toBe(false)
    } }
  })
  it('uses the cloud that was chosen', () => { expect(infra('bank-dispute', 'aws').map((f) => f.text).join()).toMatch(/hashicorp\/aws/); expect(infra('bank-dispute', 'azure').map((f) => f.text).join()).toMatch(/hashicorp\/azurerm/); expect(infra('bank-dispute', 'gcp').map((f) => f.text).join()).toMatch(/hashicorp\/google/); expect(infra('bank-dispute', 'neutral').every((f) => f.kind === 'yaml')).toBe(true); expect(new Set(infra('bank-dispute', 'hybrid').map((f) => f.kind))).toEqual(new Set(['hcl', 'yaml'])) })
})
describe('the zip', () => {
  const view = (z: Uint8Array) => new DataView(z.buffer, z.byteOffset, z.byteLength)
  it('uses the checksum every zip reader expects', () => expect(crc32(new TextEncoder().encode('123456789'))).toBe(0xcbf43926))
  it('lists each file once, and points at where it starts', () => {
    const files = [{ name: 'a/main.tf', text: 'resource {}\n' }, { name: 'résumé.md', text: 'Déjà vu — ok' }, { name: 'empty.txt', text: '' }], z = zip(files, new Date(2027, 0, 1, 12)), v = view(z), end = z.length - 22
    expect(v.getUint32(end, true)).toBe(0x06054b50); expect(v.getUint16(end + 10, true)).toBe(3)
    let at = v.getUint32(end + 16, true)
    for (const f of files) {
      expect(v.getUint32(at, true)).toBe(0x02014b50); const size = v.getUint32(at + 24, true), n = v.getUint16(at + 28, true), from = v.getUint32(at + 42, true)
      expect(new TextDecoder().decode(z.subarray(at + 46, at + 46 + n))).toBe(f.name); expect(v.getUint32(from, true)).toBe(0x04034b50)
      expect(new TextDecoder().decode(z.subarray(from + 30 + n, from + 30 + n + size))).toBe(f.text); at += 46 + n
    }
    expect(at).toBe(end)
  })
})

import { execFileSync } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { flows } from '../src/engine/c4.ts'
import { brief, EXPORTS } from '../src/engine/exports.ts'
import { answers, asks } from '../src/engine/intake.ts'
import { unzip } from '../src/engine/reader.ts'
import { crc32, zip } from '../src/engine/zip.ts'
import { patterns } from '../src/library/patterns.ts'
import { SAMPLE_BRIEF } from '../src/library/sample-brief.ts'
import { scenarios } from '../src/library/scenarios.ts'
import { evidence, plain, TARGETS } from './helpers.ts'

/** Splits one CSV line the way a spreadsheet does. */
const cells = (line: string) => { const out: string[] = []; let now = '', quoted = false; for (const c of line) { if (c === '"') quoted = !quoted; else if (c === ',' && !quoted) { out.push(now); now = ''; continue } now += c } return [...out, now] }
const pack = (id: string, target: (typeof TARGETS)[number], knobs: Parameters<typeof plain>[2] = {}) => ({ ...evidence(id, plain(id, target, knobs), new Set(['owner']), { requests: 200 }), declared: new Set(['owner']), asks: asks(SAMPLE_BRIEF.doc) })
const from = (id: string, p: ReturnType<typeof pack>) => EXPORTS.find((e) => e.id === id)!.files(p)
/** Brackets that open must close, outside strings and comments. */
function balanced(text: string): boolean {
  const open: string[] = []; const ends: Record<string, string> = { '}': '{', ')': '(', ']': '[' }
  for (const line of text.split('\n')) { const bare = line.replace(/"(?:[^"\\]|\\.)*"/g, '').replace(/(^|\s)(#|\/\/).*$/, ''); for (const c of bare) { if ('{(['.includes(c)) open.push(c); else if (c in ends && open.pop() !== ends[c]) return false } }
  return open.length === 0
}
describe('what you take away', () => {
  it.each(patterns.map((p) => [p.id, scenarios.find((s) => s.pattern === p.id)!.id] as const))('%s: every file is complete and readable by the tool it is for', (_, id) => {
    for (const p of [pack(id, 'aws'), pack(id, 'azure', { links: true, reserve: 0.6, checkFirst: true })]) for (const e of EXPORTS.filter((x) => !x.when || x.when(p))) for (const f of e.files(p)) {
      expect(f.text.length, f.name).toBeGreaterThan(60); expect(f.text.match(/.{0,60}(undefined|NaN|\[object Object\]).{0,40}/)?.[0], f.name).toBeUndefined()
      if (f.name.endsWith('.json') || f.name.endsWith('.sarif')) expect(() => JSON.parse(f.text), f.name).not.toThrow()
      if (f.name.endsWith('.jsonl')) for (const l of f.text.trim().split('\n')) expect(JSON.parse(l).target_percent).toBeGreaterThan(0)
      if (f.kind === 'csv') { const rows = f.text.trim().split('\n').map(cells); for (const r of rows) expect(r.length, `${f.name}: ${r[0]}`).toBe(rows[0]!.length) }
    }
  })
  it('the bill in the spreadsheet adds up to the bill on the page', () => { const p = pack('bank-dispute', 'azure'), rows = EXPORTS.find((e) => e.id === 'bill')!.files(p)[0]!.text.trim().split('\n').slice(1).map(cells); expect(rows.reduce((n, r) => n + Number(r[7]), 0)).toBeCloseTo(p.a.total, 0) })
  it('the findings use the format that scanners read', () => { const f = EXPORTS.find((e) => e.id === 'materials')!.files(pack('bank-dispute', 'aws'))[1]!, j = JSON.parse(f.text); expect(j.version).toBe('2.1.0'); for (const r of j.runs[0].results) expect(j.runs[0].tool.driver.rules.some((x: { id: string }) => x.id === r.ruleId)).toBe(true) })
  it('claims nothing about a run in which nothing arrived', () => {
    const e = evidence('corp-hr', plain('corp-hr', 'aws'), new Set(), { requests: 0, seconds: 0 }), p = { ...e, declared: new Set<string>(), asks: asks(SAMPLE_BRIEF.doc) }, all = [brief(p), EXPORTS.find((x) => x.id === 'pack')!.files(p)[0]!.text]
    expect(e.run.requests).toBe(0); for (const text of all) { expect(text).toMatch(/untested/i); expect(text).not.toMatch(/0\.0+% worked|within 0/) }
    expect(answers(p.asks, p.a, p.run).find((x) => x.ask.topic === 'speed')!.met).toBe('part')
  })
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
describe('the same design in other languages', () => {
  const each = patterns.map((p) => [p.id, scenarios.find((s) => s.pattern === p.id)!.id] as const)
  it('offers Bicep only where there is an Azure half, and requirements only where there was a brief', () => {
    const offered = (p: ReturnType<typeof pack>) => EXPORTS.filter((e) => !e.when || e.when(p)).map((e) => e.id)
    expect(offered(pack('bank-dispute', 'azure'))).toContain('bicep'); expect(offered(pack('bank-dispute', 'aws'))).not.toContain('bicep'); expect(offered({ ...pack('bank-dispute', 'aws'), asks: [] })).not.toContain('asks')
  })
  it.each(each)('%s in Bicep: names what it uses, tags everything and holds no secret', (_, id) => {
    const t = from('bicep', pack(id, 'azure', { links: true, reserve: 0.6 }))[0]!.text, made = [...t.matchAll(/^resource (\w+) '/gm)].map((m) => m[1]!)
    expect(t).toContain("targetScope = 'resourceGroup'"); expect(new Set(made).size).toBe(made.length); expect(t).not.toMatch(/(password|secret|apiKey)\s*[:=]\s*'[^'$]{6,}'/i); for (const m of t.matchAll(/privateLinkServiceId: (\w+)\.id/g)) expect(made).toContain(m[1])
    for (const w of ['owner', 'cost-center', 'data-classification']) expect(t).toContain(w)
  })
  it.each(each)('%s as a Helm chart: every part has its own settings, limits and a closed network', (_, id) => {
    const f = from('helm', pack(id, 'neutral')), one = (n: string) => f.find((x) => x.name.endsWith(n))!.text; expect(one('Chart.yaml')).toMatch(/^apiVersion: v2$/m); expect(one('values.yaml')).not.toContain('latest"'); expect(one('workloads.yaml')).toContain('runAsNonRoot: true'); expect(one('workloads.yaml')).toContain('drop: [ALL]'); expect(one('network.yaml')).toContain('policyTypes: [Ingress, Egress]')
  })
  it.each(each)('%s as diagrams: every line joins two boxes that are drawn', (_, id) => {
    const p = pack(id, 'hybrid'), f = from('map', p), box = f.find((x) => x.name === 'c4-containers.mmd')!.text, drawn = new Set([...box.matchAll(/^\s*(?:Person|System_Ext|Container(?:Db|Queue)?)\((\w+),/gm)].map((m) => m[1]))
    expect(f.map((x) => x.name)).toEqual(['map.mmd', 'one-request.mmd', 'c4-context.mmd', 'c4-containers.mmd', 'data-flow.mmd']); const rel = [...box.matchAll(/Rel\((\w+), (\w+),/g)]; expect(rel.length).toBe(flows(p.a).length); for (const r of rel) { expect(drawn).toContain(r[1]); expect(drawn).toContain(r[2]) }
  })
})
describe('the workbook', () => {
  const open = async (data: Uint8Array<ArrayBuffer>) => new Map(await Promise.all(unzip(data).map(async (e) => [e.path, new TextDecoder().decode(await e.read())] as const)))
  it.each(['bank-dispute', 'corp-invoices', 'gov-sovereign'])('%s: the formulas add up to the bill, and point at the right rows', async (id) => {
    const p = pack(id, 'aws'), file = from('excel', p)[0]!, x = await open(file.data!), bill = x.get('xl/worksheets/sheet2.xml')!, cell = (at: string) => new RegExp(`<c r="${at}"[^>]*>(?:<f>([^<]*)</f>)?<v>([^<]*)</v>`).exec(bill), names = [...x.get('xl/workbook.xml')!.matchAll(/<sheet name="([^"]+)"/g)].map((m) => m[1])
    expect(names).toEqual(['Summary', 'Bill', 'Limits', 'Cash flow', 'Safeguards'])
    const sums = [...bill.matchAll(/<f>SUM\(H(\d+):H(\d+)\)<\/f><v>([^<]*)<\/v>/g)].map((m) => { let n = 0; for (let r = +m[1]!; r <= +m[2]!; r++) { const e = Number(cell(`E${r}`)![2]), g = Number(cell(`G${r}`)![2]); expect(cell(`H${r}`)![1]).toBe(`E${r}*G${r}`); n += e * g } return [n, Number(m[3])] as const })
    expect(sums[0]![0]).toBeCloseTo(p.a.tech, 0); expect(sums[0]![1]).toBeCloseTo(p.a.tech, 2); if (p.a.people > 0) expect(sums[1]![0]).toBeCloseTo(p.a.people, 0)
  })
})
describe('the rehearsal server', () => {
  it('is a program that runs as it is', () => {
    const dir = mkdtempSync(join(tmpdir(), 'rehearsal-')), path = join(dir, 'rehearsal.mjs'); writeFileSync(path, from('rehearsal', pack('bank-dispute', 'aws'))[0]!.text); expect(() => execFileSync(process.execPath, ['--check', path])).not.toThrow()
  })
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

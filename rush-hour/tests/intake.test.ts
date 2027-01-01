import { describe as group, expect, it } from 'vitest'
import { describe } from '../src/engine/describe.ts'
import { answers, asks, gather, gist, inOrder, monthly, readRepo, wanted, type Met } from '../src/engine/intake.ts'
import { assess, newDesign } from '../src/engine/model.ts'
import { simulate } from '../src/engine/simulate.ts'
import type { Design } from '../src/engine/types.ts'
import { patternById } from '../src/library/patterns.ts'
import { SAMPLE_BRIEF } from '../src/library/sample-brief.ts'

const list = asks(SAMPLE_BRIEF.doc), read = describe(gist(SAMPLE_BRIEF.doc)), s = { ...read.scenario, id: 'mine-t' }, p = patternById.get(s.pattern)!
const met = (knobs: Partial<Design['knobs']> = {}, removed: string[] = []) => { const b = newDesign(s, p, 'azure', 'eu', 'aws'), d = { ...b, removed, knobs: { ...b.knobs, ...knobs } }; return new Map(answers(list, assess(s, p, d), simulate(s, p, d, { requests: 300 })).map((x) => [x.ask.id, x.met] as [string, Met])) }

group('a brief', () => {
  it('keeps the numbers the document gives, and the page each one is on', () => {
    expect(list.map((x) => x.id)).toEqual(['N1', 'R1', 'R2', 'R3', 'R4', 'R5', 'R6', 'R7', 'R8', 'R9', 'R10', 'R11', 'R12', 'R13']); expect(list.find((x) => x.id === 'R3')!.page).toBe(2); expect(list.find((x) => x.id === 'R13')!.page).toBe(3)
  })
  it('keeps a numbered line whole, and leaves headings out', () => { expect(list.find((x) => x.id === 'R5')!.text).toMatch(/own claims\. Staff sign in/); expect(list.some((x) => /^What we/.test(x.text))).toBe(false) })
  it('tells a duty from a wish', () => { expect(list.filter((x) => !x.must).map((x) => x.id)).toEqual(['N1', 'R10', 'R11', 'R12']) })
  it('knows what each one is about', () => { expect(Object.fromEntries(list.map((x) => [x.id, x.topic]))).toMatchObject({ R1: 'speed', R2: 'uptime', R3: 'people', R4: 'privacy', R5: 'access', R6: 'quality', R7: 'action', R8: 'record', R9: 'openness', R10: 'language', R11: 'cost', R12: 'uptime', R13: 'people' }) })
  it('finds the system in it, not the paperwork around it', () => { expect(s.title).toBe('Claims assistant'); expect(s.line).toMatch(/^An assistant that answers questions about open claims/); expect(s.pattern).toBe('agent'); expect(s.load.perDay).toBe(18000); expect(s.slo).toEqual({ p95: 8, ok: 99.9 }); expect(read.target).toBe('azure'); expect(read.area).toBe('eu'); expect(s.systems).toContain('Claims system') })
  it('changes its answers when the design changes', () => {
    const before = met(), after = met({ idempotent: true, spare: true, regional: true }), without = met({}, Object.keys(p.parts).filter((k) => ['approval', 'trace', 'monitor', 'identity'].includes(p.parts[k]!.kind)))
    expect([before.get('R7'), before.get('R12'), before.get('R4')]).toEqual(['no', 'part', 'part']); expect([after.get('R7'), after.get('R12'), after.get('R4')]).toEqual(['yes', 'yes', 'yes'])
    expect([without.get('R3'), without.get('R8'), without.get('R5')]).toEqual(['no', 'no', 'no']); expect(met({ checkFirst: true }).get('R7')).toBe('yes')
  })
  it('never claims what only a person can promise', () => expect(met().get('R9')).toBe('ask'))
  it.each([['below 40,000 euros a month', 40000], ['a budget of 1.2 million dollars a year', 100000], ['no more than 25k per month', 25000], ['40.000 € im Monat, per month', 40000], ['within 5 seconds', undefined], ['99.9% each month', undefined]])('reads “%s” as a limit for a month', (text, n) => { const m = monthly(text); if (n === undefined) expect(m).toBeUndefined(); else expect(m).toBeCloseTo(n, 0) })
  it('copes with long and empty documents', () => { expect(asks({ kind: 'Text', pages: [] })).toEqual([]); const many = { kind: 'Text' as const, pages: Array.from({ length: 300 }, (_, i) => ({ n: i + 1, text: `The system must do thing number ${i} every day.\nIt shall also keep record ${i} for later.` })) }; expect(asks(many)).toHaveLength(400); expect(gist(many).length).toBeLessThan(14500) })
})

const KEY = 'sk-ant-api03-abcdefghijklmnopqrstuvwxyz0123456789'
const REPO = [
  { path: 'helper/README.md', text: '# Claims helper\n\nAnswers questions about open claims from the handbook, and updates the claim.\n\nIt does not use openai or langchain.' },
  { path: 'helper/requirements.txt', text: 'anthropic>=0.60\nqdrant-client==1.12\n' },
  { path: 'helper/app/main.py', text: 'from anthropic import Anthropic\nfrom qdrant_client import QdrantClient\nclient = Anthropic()\nwhile True:\n    r = client.messages.create(model="claude-latest", tools=T, messages=m)\n' },
  { path: 'helper/app/keys.py', text: `API_KEY = "${KEY}"\n` },
  { path: 'helper/tests/test_app.py', text: `from openai import OpenAI\nkey = "${KEY}"\n` },
  { path: 'helper/infra/main.tf', text: 'provider "aws" {\n  region = "eu-central-1"\n}\n' },
]
group('a repository', () => {
  const r = readRepo(REPO, 3)
  it('says what it is, in its own words', () => { expect(r.name).toBe('Claims helper'); expect(r.about).toMatch(/^Answers questions/); expect(r.target).toBe('aws'); expect(r.pattern).toBe('agent'); expect(r.files).toBe(9); expect(r.read).toBe(6) })
  it('points at the file and the line, and prefers code to a list of packages', () => { const m = r.pieces.find((x) => x.kind === 'model')!; expect(`${m.path}:${m.line}`).toBe('app/main.py:1'); expect(m.files).toBe(2); expect(r.sure).toBe(true) })
  it('puts the worst first, and takes tests less seriously', () => { expect(r.smells[0]!.severity).toBe('high'); const keys = r.smells.filter((x) => /key/i.test(x.title)); expect(keys.find((x) => x.path === 'app/keys.py')!.severity).toBe('high'); expect(keys.find((x) => x.path.startsWith('tests/'))?.severity ?? 'low').toBe('low') })
  it('never repeats a key', () => expect(JSON.stringify(r)).not.toContain(KEY.slice(8, 30)))
  it('does not take words in a readme for parts', () => expect(readRepo([REPO[0]!]).pieces).toEqual([]))
  it('leaves out what was installed or built, but not because of the folder everything is in', () => {
    expect([wanted('node_modules/x/index.js', 10), wanted('dist/app.js', 10), wanted('app/main.py', 0), wanted('app/logo.png', 10), wanted('app/main.py', 10)]).toEqual([false, false, false, false, true])
    expect(inOrder([{ path: 'build/app/main.py', size: 5 }, { path: 'build/README.md', size: 5 }, { path: 'build/node_modules/a.js', size: 5 }]).map((f) => f.path)).toEqual(['build/README.md', 'build/app/main.py'])
  })
  it('reads what it was given and counts the rest', async () => { const g = await gather([{ path: 'a.py', size: 3, read: async () => new TextEncoder().encode('x=1') }, { path: 'b.png', size: 3, read: async () => new Uint8Array(3) }]); expect(g).toEqual({ files: [{ path: 'a.py', text: 'x=1' }], skipped: 1 }) })
})

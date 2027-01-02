import { readFileSync } from 'node:fs'
import { deflateRawSync, deflateSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import { asks, gather, MOST, readRepo } from '../src/engine/intake.ts'
import { readCode } from '../src/engine/codeimport.ts'
import { describe as reading } from '../src/engine/describe.ts'
import { readDocument, Unreadable, unzip } from '../src/engine/reader.ts'
import { zip } from '../src/engine/zip.ts'
import { SAMPLE_BRIEF } from '../src/library/sample-brief.ts'

const bytes = (s: string): Uint8Array<ArrayBuffer> => { const b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i) & 255; return b }
const file = (...f: [string, string][]) => zip(f.map(([name, text]) => ({ name, text })))
const all = (d: { pages: { text: string }[] }) => d.pages.map((p) => p.text).join('\n')

/** A small PDF, written by hand. Each page is one list of lines, packed or plain. */
function pdf(pages: string[][], packed: boolean): Uint8Array<ArrayBuffer> {
  const objects: string[] = [], streams: number[] = []
  pages.forEach((lines, i) => {
    const text = `BT /F1 12 Tf 72 720 Td 16 TL ${lines.map((l) => `(${l.replace(/[\\()]/g, '\\$&')}) Tj T*`).join(' ')} ET`, body = packed ? deflateSync(Buffer.from(text, 'latin1')).toString('latin1') : text
    streams.push(4 + i * 2); objects[4 + i * 2] = `<< /Length ${body.length}${packed ? ' /Filter /FlateDecode' : ''} >>\nstream\n${body}\nendstream`
    objects[5 + i * 2] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R >> >> /Contents ${4 + i * 2} 0 R >>`
  })
  objects[1] = '<< /Type /Catalog /Pages 2 0 R >>'; objects[2] = `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${5 + i * 2} 0 R`).join(' ')}] >>`; objects[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'
  let out = '%PDF-1.4\n'; const at: number[] = []
  objects.forEach((o, n) => { if (!o) return; at[n] = out.length; out += `${n} 0 obj\n${o}\nendobj\n` })
  const from = out.length; out += `xref\n0 ${objects.length}\n0000000000 65535 f \n`
  for (let n = 1; n < objects.length; n++) out += `${String(at[n] ?? 0).padStart(10, '0')} 00000 n \n`
  return bytes(`${out}trailer\n<< /Size ${objects.length} /Root 1 0 R >>\nstartxref\n${from}\n%%EOF\n`)
}

/** The same sentence in two saves of one file. The second save adds its copy at the end, inside a packed object. */
function saved(first: string, second: string): Uint8Array<ArrayBuffer> {
  const page = (text: string) => `BT /F1 12 Tf 72 720 Td (${text}) Tj ET`, stream = (n: number, body: string) => `${n} 0 obj\n<< /Length ${body.length} >>\nstream\n${body}\nendstream\nendobj\n`
  const packed = (page: string) => { const head = '5 0 ', body = `${head}${page}`; return `<< /Type /ObjStm /N 1 /First ${head.length} /Length ${body.length} >>\nstream\n${body}\nendstream\nendobj\n` }
  const at = (n: number) => `<< /Type /Page /Parent 2 0 R /Resources << /Font << /F1 3 0 R >> >> /Contents ${n} 0 R >>`
  return bytes(`%PDF-1.5\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n2 0 obj\n<< /Type /Pages /Count 1 /Kids [5 0 R] >>\nendobj\n3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n${stream(4, page(first))}7 0 obj\n${packed(at(4))}trailer\n<< /Root 1 0 R >>\n%%EOF\n${stream(6, page(second))}8 0 obj\n${packed(at(6))}trailer\n<< /Root 1 0 R >>\n%%EOF\n`)
}
/** How long something takes, in seconds. */
const timed = async (f: () => unknown) => { const t = performance.now(); await f(); return (performance.now() - t) / 1000 }

describe('PDF', () => {
  it('reads the newest text of a file that was edited and saved again', async () => { const d = await readDocument('a.pdf', saved('It must answer within 30 seconds.', 'It must answer within 5 seconds.')); expect(all(d)).toBe('It must answer within 5 seconds.') })
  it('says when a document is too long to read to the end', async () => {
    const d = await readDocument('long.pdf', pdf(Array.from({ length: 1040 }, (_, i) => [`The system must do thing number ${i + 1}.`]), false))
    expect(d.pages).toHaveLength(1000); expect(d.note).toMatch(/first 1,000 pages/); expect(asks(d)).toHaveLength(MOST)
  })
  it('comes to an end with a file made to be slow', async () => {
    const o = (n: number, s: string) => `${n} 0 obj\n${s}\nendobj\n`, stream = (n: number, dict: string, s: string) => o(n, `<< ${dict} /Length ${s.length} >>\nstream\n${s}\nendstream`), base = o(1, '<< /Type /Catalog /Pages 2 0 R >>') + o(2, '<< /Type /Pages /Count 1 /Kids [4 0 R] >>') + o(3, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'), text = 'BT /F1 12 Tf (The assistant must answer.) Tj ET'
    const page = (res: string) => o(4, `<< /Type /Page /Parent 2 0 R /Resources << ${res} >> /Contents 5 0 R >>`), plain = page('/Font << /F1 3 0 R >>') + stream(5, '', text)
    // Forms that each draw the next one forty times, six deep.
    const forms = page('/XObject << /X 10 0 R >>') + stream(5, '', '/X Do') + Array.from({ length: 7 }, (_, i) => stream(10 + i, `/Type /XObject /Subtype /Form /Resources << /XObject << /X ${11 + i} 0 R >> >>`, '/X Do '.repeat(40))).join('')
    const wide = `beginbfrange\n${'<0000> <ffff> <0041>\n'.repeat(4000)}endbfrange`, ranges = page('/Font << /F1 9 0 R >>') + stream(5, '', text) + o(9, '<< /Type /Font /Subtype /Type1 /ToUnicode 8 0 R >>') + stream(8, '', wide)
    for (const body of [base + plain + stream(6, '/Type /ObjStm /N 1000000000000 /First 4', '7 0 null'), base + forms, base + ranges, `${base}${plain}${'1'.repeat(1_000_000)}`, `${base}${plain}${'1 0 obj ['.repeat(20_000)}`, base + plain + stream(6, '/Type /ObjStm /N 9000 /First 90000', `${Array.from({ length: 9000 }, (_, i) => `${i + 100} 0`).join(' ').padEnd(90_000)}[${'1 '.repeat(50_000)}]`)]) {
      // How long it takes depends on the machine, so the time limit of the whole test is the only one. What counts is that it ends, and how.
      const d = await readDocument('a.pdf', bytes(`%PDF-1.5\n${body}`)).catch((e: unknown) => e); if (d instanceof Error) expect(d).toBeInstanceOf(Unreadable); else expect(all(d as Awaited<ReturnType<typeof readDocument>>)).toContain('The assistant must answer.')
    }
  })
  it.each([[true], [false]])('reads each page in order, packed %s', async (packed) => {
    const d = await readDocument('brief.pdf', pdf([['The assistant must answer in 8 seconds.', 'It costs (about) 5 \\ 6.'], ['Second page.']], packed))
    expect(d.kind).toBe('PDF'); expect(d.pages.map((p) => p.n)).toEqual([1, 2]); expect(d.pages[0]!.text).toContain('The assistant must answer in 8 seconds.'); expect(d.pages[0]!.text).toContain('(about) 5 \\ 6'); expect(d.pages[1]!.text.trim()).toBe('Second page.')
  })
  it('reads a PDF printed by a browser, and finds the same requirements as in the text', async () => {
    const d = await readDocument('brief.pdf', new Uint8Array(readFileSync(new URL('fixtures/brief.pdf', import.meta.url)))), tell = (x: ReturnType<typeof asks>) => x.map((a) => `${a.id} p${a.page} ${a.topic} ${a.must} ${a.text}`)
    expect(d.pages).toHaveLength(3); expect(tell(asks(d))).toEqual(tell(asks(SAMPLE_BRIEF.doc)))
  })
  it('says so when there is nothing to read', async () => { await expect(readDocument('scan.pdf', pdf([[]], true))).rejects.toThrow(/no text/); await expect(readDocument('broken.pdf', bytes('%PDF-1.7\nnothing here'))).rejects.toThrow(Unreadable) })
})
describe('Office files', () => {
  it('reads Word, with headings, lists and tables', async () => {
    const p = (t: string, style = '') => `<w:p>${style}<w:r><w:t xml:space="preserve">${t}</w:t></w:r></w:p>`
    const d = await readDocument('a.docx', file(['word/document.xml', `<w:document><w:body>${p('Scope', '<w:pPr><w:pStyle w:val="Heading1"/></w:pPr>')}${p('It must run in the EU &amp; stay there.')}${p('First item', '<w:pPr><w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr></w:pPr>')}<w:tbl><w:tr><w:tc>${p('Uptime')}</w:tc><w:tc>${p('99.9%')}</w:tc></w:tr></w:tbl></w:body></w:document>`]))
    expect(d.kind).toBe('Word'); expect(all(d)).toContain('# Scope'); expect(all(d)).toContain('It must run in the EU & stay there.'); expect(all(d)).toContain('- First item'); expect(all(d)).toMatch(/Uptime[\s\S]*99\.9%/)
  })
  it.each(['docx', 'pptx', 'html', 'rtf', 'csv', 'xlsx'])('keeps the number of a requirement with its text in a table in %s', async (kind) => {
    const rows = [['ID', 'Owner', 'Requirement'], ['REQ-7', '', 'It must answer within 8 seconds'], ['REQ-8', 'IT', 'Data must stay in the EU, always.']]
    const cell = (x: string, p: string) => `<${p}:tc><${p}:p><${p}:r><${p}:t>${x}</${p}:t></${p}:r></${p}:p></${p}:tc>`, xml = (p: string) => `<${p}:tbl>${rows.map((r) => `<${p}:tr>${r.map((x) => cell(x, p)).join('')}</${p}:tr>`).join('')}</${p}:tbl>`
    const before = 'The assistant should help our brokers.', made: Record<string, Uint8Array<ArrayBuffer>> = {
      docx: file(['word/document.xml', `<w:document><w:body><w:p><w:r><w:t>${before}</w:t></w:r></w:p>${xml('w')}</w:body></w:document>`]), pptx: file(['ppt/slides/slide1.xml', `<p:sld><a:p><a:r><a:t>${before}</a:t></a:r></a:p>${xml('a')}</p:sld>`]),
      html: bytes(`<html><!-- <p>It must not show this.</p> --><p>${before}</p>\n<table>${rows.map((r) => `<tr>\n${r.map((x) => `<td>\n  <p>${x.replace(' ', '\n')}</p>\n</td>`).join('\n')}</tr>`).join('\n')}</table></html>`),
      rtf: bytes(`{\\rtf1\\ansi\\ansicpg1252{\\fonttbl{\\f0\\froman Times;}{\\f1 Arial;}}{\\*\\generator Some {nested} program;}\\pard ${before}\\par ${rows.map((r) => `\\trowd\\cellx100\\cellx200 ${r.map((x) => `\\pard\\intbl ${x}\\cell`).join(' ')}\\row`).join('\n')}\\pard }`),
      csv: bytes(`note,,\n"${before}",,\n${rows.map((r) => r.map((x) => (x.includes(',') ? `"${x}"` : x)).join(',')).join('\r\n')}`),
      // Spreadsheets write an empty cell with a border as one closed tag.
      xlsx: file(['xl/sharedStrings.xml', `<sst>${[before, ...rows.flat()].map((x) => `<si><t>${x}</t></si>`).join('')}</sst>`], ['xl/worksheets/sheet1.xml', `<worksheet><cols><col min="1"/></cols><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c></row>${rows.map((r, i) => `<row r="${i + 2}">${r.map((x, k) => (x ? `<c r="A" s="2" t="s"><v>${1 + i * 3 + k}</v></c>` : '<c r="B" s="2"/>')).join('')}</row>`).join('')}</sheetData></worksheet>`]),
    }
    expect(asks(await readDocument(`a.${kind}`, made[kind]!)).map((a) => [a.id, a.text.replace(/\.$/, '')])).toEqual([['N1', before.slice(0, -1)], ['REQ-7', 'It must answer within 8 seconds'], ['REQ-8', 'IT. Data must stay in the EU, always']])
  })
  it('keeps long cells apart, and tables inside tables', async () => {
    const p = (x: string) => `<w:p><w:r><w:t>${x}</w:t></w:r></w:p>`, d = await readDocument('a.docx', file(['word/document.xml', `<w:body><w:tbl><w:tr><w:tc>${p('4.1')}</w:tc><w:tc>${p('It must log every answer.')}${p('It must keep them for a year.')}</w:tc></w:tr></w:tbl><w:tbl><w:tr><w:tc><w:tbl><w:tr><w:tc>${p('A1')}</w:tc><w:tc>${p('It must be quick.')}</w:tc></w:tr></w:tbl>${p('')}</w:tc></w:tr></w:tbl></w:body>`]))
    expect(all(d).split('\n')).toEqual(['4.1. It must log every answer.', 'It must keep them for a year.', 'A1. It must be quick.'])
  })
  it('says so when a file is damaged, instead of reading half of it', async () => {
    const body = `<w:body>${'<w:p><w:r><w:t>The assistant must be quick.</w:t></w:r></w:p>'.repeat(50)}</w:body>`, whole = file(['word/document.xml', body]), broken = whole.slice(); broken[whole.length >> 1] = 1
    expect(asks(await readDocument('a.docx', whole))).toHaveLength(1); await expect(readDocument('a.docx', broken)).rejects.toThrow(/damaged/)
    // In a whole repository, the other files still count.
    const code = file(['a.py', 'import openai'], ['b.py', 'import redis']), at = Buffer.from(code).indexOf('redis'); code[at] = 1; const got = await gather(unzip(code)); expect(got.files.map((f) => f.path)).toEqual(['a.py']); expect(got.skipped).toBe(1)
  })
  it('stops when a small file unpacks to far more than any document holds', async () => {
    // Forty slides that all point at the same packed block.
    const body = Buffer.alloc(40_000_000, 32); Buffer.from('<a:p><a:t>It must be quick.</a:t></a:p>').copy(body); const packed = deflateRawSync(body), head = Buffer.alloc(31), end = Buffer.alloc(22)
    head.writeUInt32LE(0x04034b50, 0); head.writeUInt16LE(8, 8); head.writeUInt16LE(1, 26)
    const dir = Buffer.concat(Array.from({ length: 40 }, (_, i) => { const n = Buffer.from(`ppt/slides/slide${i + 1}.xml`), d = Buffer.alloc(46); d.writeUInt32LE(0x02014b50, 0); d.writeUInt16LE(8, 10); d.writeUInt32LE(packed.length, 20); d.writeUInt32LE(body.length, 24); d.writeUInt16LE(n.length, 28); return Buffer.concat([d, n]) }))
    end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(40, 10); end.writeUInt32LE(31 + packed.length, 16)
    const d = await readDocument('a.pptx', new Uint8Array(Buffer.concat([head, packed, dir, end]))); expect(d.pages.length).toBeLessThan(4); expect(d.note).toMatch(/only the first/)
  })
  it('reads PowerPoint in slide order, past slide nine', async () => {
    const s = (t: string) => `<p:sld><a:p><a:r><a:t>${t}</a:t></a:r></a:p></p:sld>`, d = await readDocument('a.pptx', file(['ppt/presentation.xml', '<p/>'], ['ppt/slides/slide10.xml', s('The tenth')], ['ppt/slides/slide2.xml', s('The second')], ['ppt/slides/slide1.xml', s('The first')]))
    expect(d.kind).toBe('PowerPoint'); expect(all(d).match(/The \w+/g)).toEqual(['The first', 'The second', 'The tenth'])
  })
  it('reads Excel, with shared and inline words', async () => {
    const d = await readDocument('a.xlsx', file(['xl/workbook.xml', '<workbook><sheets><sheet name="Needs" sheetId="1" r:id="rId1"/></sheets></workbook>'], ['xl/sharedStrings.xml', '<sst><si><t>It must log every answer.</t></si></sst>'], ['xl/worksheets/sheet1.xml', '<worksheet><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="inlineStr"><is><t>High</t></is></c><c r="C1"><v>42</v></c></row></sheetData></worksheet>']))
    expect(d.kind).toBe('Excel'); expect(all(d)).toContain('It must log every answer.'); expect(all(d)).toContain('High'); expect(all(d)).toContain('42')
  })
})
describe('everything else', () => {
  it('reads plain text and web pages, and leaves scripts out', async () => {
    expect(all(await readDocument('a.txt', bytes('It must be quick.')))).toBe('It must be quick.')
    const d = await readDocument('a.html', bytes('<html><script>var hidden = 1</script><p>It must be <b>quick</b>.</p></html>')); expect(all(d)).toMatch(/It must be\s+quick/); expect(all(d)).not.toContain('hidden')
  })
  it.each([['old.doc', '\xd0\xcf\x11\xe0\xa1\xb1', /older Office file/], ['photo.png', `\x89PNG\r\n${'\x00\x01\x02\x03'.repeat(200)}`, /cannot read that kind/], ['odd.zip', 'PK\x03\x04 but cut short', /damaged/]])('explains what is wrong with %s', async (name, text, why) => { await expect(readDocument(name, bytes(text))).rejects.toThrow(why) })
  it('reads words in the encoding they were saved in', async () => {
    const want = 'Für alle Büros: 40 € – “gut”.', win = bytes('F\xfcr alle B\xfcros: 40 \x80 \x96 \x93gut\x94.'), wide = new Uint8Array([0xff, 0xfe, ...[...want].flatMap((c) => [c.charCodeAt(0) & 255, c.charCodeAt(0) >> 8])]), utf = new Uint8Array(new TextEncoder().encode(want))
    for (const b of [win, wide, utf]) expect(all(await readDocument('a.txt', b))).toBe(want)
    expect(all(await readDocument('a.rtf', bytes(`{\\rtf1\\ansi F\\'fcr alle B\\u252\\'fcros: 40 \\'80 \\endash  \\ldblquote gut\\rdblquote .}`)))).toBe(want)
  })
  it('stays quick with large or odd input', async () => {
    const rows = `id,claim,note\n${Array.from({ length: 60_000 }, (_, i) => `${i},The customer says the parcel never came,please look into it`).join('\n')}`
    expect(await timed(async () => asks(await readDocument('claims.csv', bytes(rows))))).toBeLessThan(6)
    expect(await timed(() => reading(`It serves 10${' '.repeat(8000)}x people`))).toBeLessThan(1)
    expect(await timed(() => readCode('console.log(1);'.repeat(60_000)))).toBeLessThan(2)
    expect(await timed(() => readRepo([{ path: 'r/README.md', text: `# Demo\n\n${'![](x '.repeat(100_000)}` }, { path: 'r/a.yaml', text: `a: 1\n${'\n'.repeat(400_000)}b: 2` }]))).toBeLessThan(4)
    expect(await timed(() => readDocument('a.html', bytes(`<html>${'<'.repeat(1_000_000)}${'<script'.repeat(100_000)}`)))).toBeLessThan(2)
  })
  it('explains when a zip holds no document', async () => { await expect(readDocument('code.zip', file(['main.py', 'print(1)']))).rejects.toThrow(/Read my code/) })
  it('opens packed zips as well as plain ones', async () => {
    const body = 'hello '.repeat(400), plain = file(['a/b.txt', body]), packed = deflateRawSync(Buffer.from(body)), name = Buffer.from('a/b.txt'), head = Buffer.alloc(30), dir = Buffer.alloc(46), end = Buffer.alloc(22)
    head.writeUInt32LE(0x04034b50, 0); head.writeUInt16LE(8, 8); head.writeUInt32LE(packed.length, 18); head.writeUInt32LE(body.length, 22); head.writeUInt16LE(name.length, 26)
    dir.writeUInt32LE(0x02014b50, 0); dir.writeUInt16LE(8, 10); dir.writeUInt32LE(packed.length, 20); dir.writeUInt32LE(body.length, 24); dir.writeUInt16LE(name.length, 28)
    const at = 30 + name.length + packed.length; end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(1, 8); end.writeUInt16LE(1, 10); end.writeUInt32LE(46 + name.length, 12); end.writeUInt32LE(at, 16)
    for (const z of [plain, new Uint8Array(Buffer.concat([head, name, packed, dir, name, end]))]) { const e = unzip(z); expect(e.map((x) => x.path)).toEqual(['a/b.txt']); expect(new TextDecoder().decode(await e[0]!.read())).toBe(body) }
  })
})

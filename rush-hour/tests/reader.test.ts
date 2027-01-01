import { readFileSync } from 'node:fs'
import { deflateRawSync, deflateSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import { asks } from '../src/engine/intake.ts'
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

describe('PDF', () => {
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
  it('explains when a zip holds no document', async () => { await expect(readDocument('code.zip', file(['main.py', 'print(1)']))).rejects.toThrow(/Read my code/) })
  it('opens packed zips as well as plain ones', async () => {
    const body = 'hello '.repeat(400), plain = file(['a/b.txt', body]), packed = deflateRawSync(Buffer.from(body)), name = Buffer.from('a/b.txt'), head = Buffer.alloc(30), dir = Buffer.alloc(46), end = Buffer.alloc(22)
    head.writeUInt32LE(0x04034b50, 0); head.writeUInt16LE(8, 8); head.writeUInt32LE(packed.length, 18); head.writeUInt32LE(body.length, 22); head.writeUInt16LE(name.length, 26)
    dir.writeUInt32LE(0x02014b50, 0); dir.writeUInt16LE(8, 10); dir.writeUInt32LE(packed.length, 20); dir.writeUInt32LE(body.length, 24); dir.writeUInt16LE(name.length, 28)
    const at = 30 + name.length + packed.length; end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(1, 8); end.writeUInt16LE(1, 10); end.writeUInt32LE(46 + name.length, 12); end.writeUInt32LE(at, 16)
    for (const z of [plain, new Uint8Array(Buffer.concat([head, name, packed, dir, name, end]))]) { const e = unzip(z); expect(e.map((x) => x.path)).toEqual(['a/b.txt']); expect(new TextDecoder().decode(await e[0]!.read())).toBe(body) }
  })
})

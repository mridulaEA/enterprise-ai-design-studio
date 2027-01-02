/**
 * Reads the text out of PDF, Word, PowerPoint, Excel and zip files. It uses only what browsers and Node already have,
 * so a confidential brief never leaves the page. It reads text, not pictures: a scanned page has none, and it says so.
 */
import { crc32 } from './zip.ts'

export interface Page { n: number; text: string }
export interface Doc { kind: 'PDF' | 'Word' | 'PowerPoint' | 'Excel' | 'Text'; pages: Page[]; note?: string }
type Bytes = Uint8Array<ArrayBuffer>
/** Something about the file that a person can act on. */
export class Unreadable extends Error {}
/** The file needs more room or more work than any document would. What was read before that is kept. */
class Enough extends Unreadable {}
const TOO_BIG = 'This file unpacks to more than this page can hold. Split it, or save it again without the pictures, and try that one.'
const DAMAGED = 'This file is damaged. Open it in the program that made it, save it again, and try that one.'

const MOST_TEXT = 3_000_000, MOST_BYTES = 90_000_000, MOST_WORK = 80_000_000, MOST_PAGES = 1000, MOST_RAW = 12_000_000
/** Counts the work, so that a file made to be slow comes to an end, and gives the page time to draw in between. */
class Effort {
  bytes = MOST_BYTES
  private left = MOST_WORK
  private last = performance.now()
  spend(n: number) { this.left -= n; if (this.left < 0) throw new Enough(TOO_BIG) }
  /** Whether the page has waited long enough for its turn. */
  get due() { return performance.now() - this.last > 40 }
  async rest() { if (!this.due) return; await new Promise((ok) => setTimeout(ok)); this.last = performance.now() }
}
async function inflate(bytes: Bytes, how: 'deflate' | 'deflate-raw', most: number): Promise<Bytes> {
  const s = new DecompressionStream(how), w = s.writable.getWriter(), r = s.readable.getReader(), out: Uint8Array[] = []
  let size = 0
  w.write(bytes).catch(() => undefined); w.close().catch(() => undefined)
  try { for (;;) { const { done, value } = await r.read(); if (done) break; out.push(value); size += value.length; if (size >= most) { await r.cancel(); break } } } catch { /* keep what came out before the fault, such as a stray byte at the end */ }
  const all = new Uint8Array(Math.min(size, most)); let at = 0
  for (const x of out) { const part = x.subarray(0, all.length - at); all.set(part, at); at += part.length }
  return all
}
const utf8 = (b: Uint8Array) => new TextDecoder('utf-8').decode(b)
/** One character for each byte, so positions in the text are positions in the file. */
const latin = (b: Uint8Array) => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return s }
/** Text in the encoding it was saved in: Unicode, or the one that older Windows programs use. */
function decode(b: Uint8Array): string {
  const wide = b[0] === 0xff && b[1] === 0xfe ? 'utf-16le' : b[0] === 0xfe && b[1] === 0xff ? 'utf-16be' : ''
  if (wide) return new TextDecoder(wide).decode(b)
  const s = utf8(b); let lost = 0, good = 0
  for (const c of s.matchAll(/[^\u0000-\u007f]/g)) if (c[0] === '\ufffd') lost++; else good++
  return lost > good ? new TextDecoder('windows-1252').decode(b) : s
}
const bytesOf = (s: string): Bytes => { const b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i) & 255; return b }

/* --------------------------------- Zip ---------------------------------- */
export interface Entry { path: string; size: number; read: () => Promise<Bytes> }
export function unzip(bytes: Bytes, most = MOST_BYTES): Entry[] {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  let end = -1
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 66_000); i--) if (v.getUint32(i, true) === 0x06054b50) { end = i; break }
  if (end < 0) throw new Unreadable('This zip file is damaged, or it is not a zip file.')
  const out: Entry[] = [], n = v.getUint16(end + 10, true)
  let at = v.getUint32(end + 16, true), left = most
  for (let i = 0; i < n && at + 46 <= bytes.length && v.getUint32(at, true) === 0x02014b50; i++) {
    const method = v.getUint16(at + 10, true), sum = v.getUint32(at + 16, true), packed = v.getUint32(at + 20, true), size = v.getUint32(at + 24, true), name = v.getUint16(at + 28, true), extra = v.getUint16(at + 30, true), note = v.getUint16(at + 32, true), from = v.getUint32(at + 42, true), locked = v.getUint16(at + 8, true) & 1
    const path = utf8(bytes.subarray(at + 46, at + 46 + name))
    if (!path.endsWith('/')) out.push({ path, size, read: async () => {
      if (locked) throw new Unreadable('This zip file has a password.')
      const start = from + 30 + v.getUint16(from + 26, true) + v.getUint16(from + 28, true), data = bytes.slice(start, start + packed)
      if (method !== 0 && method !== 8) throw new Unreadable('This zip file is packed in a way this page cannot open.')
      // The sum of everything that is opened counts, because many entries can share one small packed block.
      if (size > left) throw new Enough(TOO_BIG)
      const out = method ? await inflate(data, 'deflate-raw', size + 1) : data
      left -= out.length
      if (out.length !== size || (sum && crc32(out) !== sum)) throw new Unreadable(DAMAGED)
      return out
    } })
    at += 46 + name + extra + note
  }
  return out
}

/* -------------------------------- Office --------------------------------- */
const plain = (s: string) => s.replace(/&(lt|gt|amp|quot|apos|#\d+|#x[0-9a-f]+);/gi, (_, e: string) => ({ lt: '<', gt: '>', amp: '&', quot: '"', apos: '’' } as Record<string, string>)[e.toLowerCase()] ?? String.fromCodePoint(Math.min(0x10ffff, e[1]!.toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : Number(e.slice(1)))))
const number = (p: string) => Number(/(\d{1,9})\.xml$/.exec(p)?.[1] ?? 0)
/** Everything but the stretches between two marks. */
function without(s: string, open: RegExp, close: RegExp): string {
  let out = '', at = 0
  for (;;) {
    open.lastIndex = at
    const a = open.exec(s); if (!a) return out + s.slice(at)
    out += `${s.slice(at, a.index)} `; close.lastIndex = a.index
    const b = close.exec(s); if (!b) return out
    at = b.index + b[0].length
  }
}
/** One row of a table as one line, so a number in the first cell stays with its text. A cell with several paragraphs keeps them apart. */
function row(cells: string[][]): string[] {
  const full = cells.map((c) => c.map((x) => x.replace(/^(# |- )/, '').trim()).filter(Boolean)).filter((c) => c.length)
  const line = (l: string[]) => l.map((x, i) => (/[.!?:;]$/.test(x) ? x : `${x}${i < l.length - 1 || x.length > 1 ? '.' : ''}`)).join(' ')
  if (full.every((c) => c.length === 1)) return full.length ? [line(full.flat())] : []
  const first = full[0]!, named = first.length === 1 && first[0]!.length < 30
  return (named ? full.slice(1) : full).flat().map((x, i) => (named && !i ? line([first[0]!, x]) : x))
}
/** Gathers words into lines. The cells of a table row go onto one line. */
class Lines {
  words = ''; head = ''
  private out: string[] = []
  private rows: { cells: string[][]; cell: string[] }[] = []
  end() { const s = this.words.replace(/\s+/g, ' ').trim(); if (s) (this.rows[this.rows.length - 1]?.cell ?? this.out).push(this.head + s); this.words = this.head = '' }
  row(shut: boolean) { this.end(); if (!shut) { this.rows.push({ cells: [], cell: [] }); return } const r = this.rows.pop(); if (r) (this.rows[this.rows.length - 1]?.cell ?? this.out).push(...row([...r.cells, r.cell])) }
  cell(shut: boolean) { this.end(); const r = this.rows[this.rows.length - 1]; if (shut && r) { r.cells.push(r.cell); r.cell = [] } }
  all() { this.end(); while (this.rows.length) this.row(true); return this.out }
}
/** Paragraphs and table rows, from the way Word and PowerPoint write them down. */
function lines(xml: string): string[] {
  const l = new Lines()
  for (const [, shut, tag, more, text] of without(xml, /<mc:Fallback\b/g, /<\/mc:Fallback>/g).matchAll(/<(\/?)[wa]:(pStyle|numPr|p|tr|tc|tab|br|cr|t)\b([^<>]*)>([^<]*)/g)) {
    const empty = more!.endsWith('/')
    if (tag === 't') { if (!shut && !empty) l.words += plain(text!) }
    else if (tag === 'p') { if (shut || empty) l.end() }
    else if (tag === 'tr') l.row(!!shut)
    else if (tag === 'tc') l.cell(!!shut)
    else if (tag === 'pStyle') { if (/val="(Heading|Title)/i.test(more!)) l.head = '# ' }
    else if (tag === 'numPr') l.head ||= '- '
    else if (!shut) l.words += ' '
  }
  return l.all()
}
/** The same for a web page. Line breaks in its source mean nothing. */
function web(html: string): string[] {
  const s = without(without(html, /<!--/g, /-->/g), /<(script|style)\b/gi, /<\/(script|style)\s*>/gi), l = new Lines(); let at = 0
  for (const m of s.matchAll(/<(\/?)([a-z][a-z0-9]*|!doctype)\b[^<>]*>/gi)) {
    l.words += plain(s.slice(at, m.index)); at = m.index + m[0].length
    const shut = !!m[1], tag = m[2]!.toLowerCase()
    if (tag === 'tr') l.row(shut)
    else if (tag === 'td' || tag === 'th') l.cell(shut)
    else if (/^(p|div|li|h[1-6]|br|hr|ul|ol|dl|dt|dd|table|section|article|header|footer|main|title|blockquote|pre)$/.test(tag)) { l.end(); if (!shut) l.head = /^h[1-6]$/.test(tag) ? '# ' : tag === 'li' ? '- ' : '' }
  }
  l.words += plain(s.slice(at))
  return l.all()
}
function shared(xml: string): string[] {
  const out: string[] = []; let now = '', aside = false
  for (const [, shut, tag, more, text] of xml.matchAll(/<(\/?)(si|t|rPh)\b([^<>]*)>([^<]*)/g)) {
    if (tag === 't') { if (!shut && !aside) now += plain(text!) } else if (tag === 'rPh') aside = !shut && !more!.endsWith('/') // how to say it, not what it says
    else { if (shut || more!.endsWith('/')) out.push(now); now = '' }
  }
  return out
}
function sheet(xml: string, words: string[]): string[] {
  const out: string[] = []; let cells: string[] = [], type = '', value = ''
  for (const [, shut, tag, more, text] of xml.matchAll(/<(\/?)(row|c|v|t)\b([^<>]*)>([^<]*)/g)) {
    if (tag === 'row') { if (shut) { out.push(...row(cells.map((c) => [c]))); cells = [] } }
    else if (tag === 'c') { if (!shut) { type = /\bt="(\w+)"/.exec(more!)?.[1] ?? ''; value = '' } if (shut) cells.push((type === 's' ? words[Number(value)] ?? '' : plain(value)).replace(/\s+/g, ' ')) }
    else if (!shut) value += text
  }
  return out
}
async function office(files: Entry[], effort: Effort): Promise<Doc | null> {
  const get = async (path: string) => { const f = files.find((x) => x.path === path); return f ? utf8(await f.read()) : '' }, parts = (r: RegExp) => files.filter((f) => r.test(f.path)).sort((a, b) => number(a.path) - number(b.path))
  const body = await get('word/document.xml')
  if (body) return { kind: 'Word', pages: [{ n: 1, text: lines(body).join('\n') }] }
  /** One part after another, up to where the file becomes too large. */
  const each = async (kind: Doc['kind'], list: Entry[], read: (xml: string) => string[]): Promise<Doc> => {
    const pages: Page[] = []; let size = 0
    for (const f of list) {
      let text = ''
      try { text = read(utf8(await f.read())).join('\n') } catch (e) { if (!(e instanceof Enough) || !pages.length) throw e; return { kind, pages, note: only(pages.length) } }
      pages.push({ n: pages.length + 1, text }); size += text.length
      if (size > MOST_TEXT && pages.length < list.length) return { kind, pages, note: only(pages.length) }
      await effort.rest()
    }
    return { kind, pages }
  }
  const slides = parts(/^ppt\/slides\/slide\d+\.xml$/)
  if (slides.length) return each('PowerPoint', slides, lines)
  const sheets = parts(/^xl\/worksheets\/sheet\d+\.xml$/)
  if (sheets.length) { const words = shared(await get('xl/sharedStrings.xml')); return each('Excel', sheets, (xml) => sheet(xml, words)) }
  return null
}
const only = (n: number) => (n > 1 ? `The file is very long, so only the first ${n.toLocaleString('en-US')} pages were read.` : 'The file is very long, so only the first part was read.')

/* ---------------------------------- PDF ---------------------------------- */
type Ref = { ref: number }
type Dict = { [k: string]: Value }
type Value = number | string | boolean | null | Ref | { str: string } | { op: string } | Value[] | { dict: Dict }
const isRef = (v: Value | undefined): v is Ref => !!v && typeof v === 'object' && 'ref' in v
const isStr = (v: Value | undefined): v is { str: string } => !!v && typeof v === 'object' && 'str' in v
const isDict = (v: Value | undefined): v is { dict: Dict } => !!v && typeof v === 'object' && 'dict' in v
/** A list or a table that was never closed ends here at the latest. */
const over = (v: Value) => !!v && typeof v === 'object' && 'op' in v && (v.op === 'obj' || v.op === 'endobj' || v.op === 'endstream')
const SPACE = new Set([' ', '\n', '\r', '\t', '\f', '\0']), BREAK = new Set(['(', ')', '<', '>', '[', ']', '{', '}', '/', '%'])

/** Reads one value at a time, from a file or from the instructions that draw a page. */
const ESCAPED: Record<string, string> = { n: '\n', r: '\r', t: '\t', b: '\b', f: '\f' }
class Lexer {
  s: string; i: number
  constructor(s: string, i = 0) { this.s = s; this.i = i }
  private skip() { for (;;) { while (SPACE.has(this.s[this.i]!)) this.i++; if (this.s[this.i] !== '%') return; while (this.i < this.s.length && this.s[this.i] !== '\n' && this.s[this.i] !== '\r') this.i++ } }
  get done() { this.skip(); return this.i >= this.s.length }
  next(depth = 0): Value {
    this.skip()
    const s = this.s, c = s[this.i]
    if (c === undefined || depth > 60) { this.i++; return null }
    if (c === '(') return { str: this.text() }
    if (c === '/') { this.i++; let w = ''; while (this.i < s.length && !SPACE.has(s[this.i]!) && !BREAK.has(s[this.i]!)) w += s[this.i++]; return `/${w.replace(/#([0-9a-f]{2})/gi, (_, h: string) => String.fromCharCode(parseInt(h, 16)))}` }
    if (c === '<' && s[this.i + 1] === '<') {
      this.i += 2; const d: Dict = {}
      for (;;) { this.skip(); if (this.i >= s.length) break; if (s[this.i] === '>') { this.i += 2; break } const k = this.next(depth + 1); if (over(k)) break; if (typeof k !== 'string' || k[0] !== '/') continue; d[k.slice(1)] = this.next(depth + 1) }
      return { dict: d }
    }
    if (c === '<') { const end = s.indexOf('>', this.i), hex = s.slice(this.i + 1, end < 0 ? undefined : end).replace(/[^0-9a-f]/gi, ''); this.i = end < 0 ? s.length : end + 1; let out = ''; for (let k = 0; k < hex.length; k += 2) out += String.fromCharCode(parseInt(hex.slice(k, k + 2).padEnd(2, '0'), 16)); return { str: out } }
    if (c === '[') { this.i++; const a: Value[] = []; for (;;) { this.skip(); if (this.i >= s.length) break; if (s[this.i] === ']') { this.i++; break } const v = this.next(depth + 1); if (over(v)) break; a.push(v) } return a }
    if ((c >= '0' && c <= '9') || c === '-' || c === '.' || c === '+') { const n = this.number(); if (n !== undefined) return n }
    if (BREAK.has(c)) { this.i++; return null }
    let w = ''
    while (this.i < s.length && !SPACE.has(s[this.i]!) && !BREAK.has(s[this.i]!)) w += s[this.i++]
    return w === 'true' ? true : w === 'false' ? false : w === 'null' ? null : { op: w }
  }
  /** Pages are mostly numbers, so this one is written for speed. */
  private number(): number | Ref | undefined {
    const s = this.s, from = this.i; let i = from, c = s.charCodeAt(i)
    const digits = () => { const a = i; while ((c = s.charCodeAt(i)) >= 48 && c <= 57) i++; return i - a }, gap = () => { const a = i; while ((c = s.charCodeAt(i)) === 32 || c === 10 || c === 13 || c === 9) i++; return i - a }
    if (c === 43 || c === 45) i++
    const whole = digits()
    if (c === 46) { i++; digits() } else if (whole && whole === i - from) { // “12 0 R” points at another object
      const end = i
      if (gap() && digits() && gap() && c === 82 && !/[A-Za-z]/.test(s[i + 1] ?? '')) { this.i = i + 1; return { ref: parseInt(s.slice(from, end), 10) } }
      i = end; c = s.charCodeAt(i)
    }
    if (c === 45) { const end = i++; if (!digits()) i = end } // some programs write a second minus sign inside a number
    if (i === from) return undefined
    this.i = i
    return parseFloat(s.slice(from, i)) || 0
  }
  private text(): string {
    const s = this.s; let out = '', deep = 1, i = this.i + 1, from = i
    for (; i < s.length; i++) {
      const c = s.charCodeAt(i)
      if (c === 40) deep++ // "("
      else if (c === 41) { if (!--deep) break } // ")"
      else if (c === 92) { // a backslash gives the next sign, or a number for it
        out += s.slice(from, i)
        const e = s[i + 1] ?? '', o = /^[0-7]{1,3}/.exec(s.slice(i + 1, i + 4))
        if (o) { i += o[0].length; out += String.fromCharCode(parseInt(o[0], 8) & 255) } else { i++; if (e === '\r') { if (s[i + 1] === '\n') i++ } else if (e !== '\n') out += ESCAPED[e] ?? e }
        from = i + 1
      }
    }
    this.i = Math.min(i + 1, s.length)
    return out + s.slice(from, i)
  }
}
interface Thing { value: Value; /** Where it stands in the file. The last copy of a number counts. */ at: number; from?: number; to?: number; data?: string }
/** Bytes 128 to 159 in the encoding most older PDFs use. */
const WIN = '€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ', WIN_AT = [0, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 30, 31]
const winChar = (c: number) => (c >= 128 && c < 160 ? WIN[WIN_AT.indexOf(c - 128)] ?? '' : String.fromCharCode(c))
const GLYPH: Record<string, string> = { space: ' ', period: '.', comma: ',', colon: ':', semicolon: ';', hyphen: '-', minus: '-', endash: '–', emdash: '—', quoteright: '’', quoteleft: '‘', quotesingle: '’', quotedblleft: '“', quotedblright: '”', quotedbl: '"', parenleft: '(', parenright: ')', bracketleft: '[', bracketright: ']', slash: '/', percent: '%', dollar: '$', sterling: '£', Euro: '€', ampersand: '&', at: '@', numbersign: '#', plus: '+', equal: '=', asterisk: '*', question: '?', exclam: '!', underscore: '_', bullet: '•', fi: 'fi', fl: 'fl', ff: 'ff', ffi: 'ffi', ffl: 'ffl', zero: '0', one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8', nine: '9', less: '<', greater: '>', eacute: 'é', egrave: 'è', agrave: 'à', udieresis: 'ü', odieresis: 'ö', adieresis: 'ä', germandbls: 'ß', ccedilla: 'ç', ntilde: 'ñ', multiply: '×', degree: '°' }
interface Font { two: boolean; map: Map<number, string>; known: boolean; width: (c: number) => number }
type Matrix = [number, number, number, number, number, number]
const mul = (a: Matrix, b: Matrix): Matrix => [a[0] * b[0] + a[1] * b[2], a[0] * b[1] + a[1] * b[3], a[2] * b[0] + a[3] * b[2], a[2] * b[1] + a[3] * b[3], a[4] * b[0] + a[5] * b[2] + b[4], a[4] * b[1] + a[5] * b[3] + b[5]]

/** The words of one page so far, in pieces, and where the last one ended. */
interface Drawn { parts: string[]; length: number; tail: string; end: number; y: number; size: number }
const put = (o: Drawn, s: string) => { o.parts.push(s); o.length += s.length; o.tail = s.slice(-1) }

async function pdf(bytes: Bytes, effort: Effort): Promise<Doc> {
  const s = latin(bytes), things = new Map<number, Thing>()
  let ends = true
  for (const m of s.matchAll(/(?<!\d)(\d{1,10})[ \r\n\t]{1,8}\d{1,5}[ \r\n\t]{1,8}obj\b/g)) {
    const l = new Lexer(s, m.index + m[0].length), value = l.next(), t: Thing = { value, at: m.index }
    effort.spend(l.i - m.index)
    if (isDict(value)) {
      const after = /^\s*stream(\r\n|\n|\r)/.exec(s.slice(l.i, l.i + 40))
      if (after) {
        t.from = l.i + after[0].length
        const n = value.dict.Length, told = typeof n === 'number' && /^\s*endstream/.test(s.slice(t.from + n, t.from + n + 14)), end = told ? t.from + n : ends ? s.indexOf('endstream', t.from) : -1
        if (end < 0) ends = false
        t.to = end < 0 ? s.length : end
      }
    }
    things.set(Number(m[1]), t)
    if (effort.due) await effort.rest()
  }
  if (!things.size) throw new Unreadable('This PDF is damaged. Open it, print it to a new PDF, and try that one.')
  const look = (v: Value | undefined): Value | undefined => { let x = v; for (let i = 0; i < 12 && isRef(x); i++) x = things.get(x.ref)?.value; return x }
  const dictOf = (v: Value | undefined): Dict | undefined => { const x = look(v); return isDict(x) ? x.dict : undefined }
  const arr = (v: Value | undefined): Value[] => { const x = look(v); return Array.isArray(x) ? x : x === undefined || x === null ? [] : [x] }
  if (/\/Encrypt\s{1,20}\d{1,10}\s{1,20}\d{1,5}\s{1,20}R/.test(s)) throw new Unreadable('This PDF is locked. Save a copy without the password or the restrictions, and try that one.')

  let strange = false
  const unpack = async (t: Thing): Promise<string> => {
    if (t.data !== undefined) return t.data
    const d = isDict(t.value) ? t.value.dict : {}
    let data = bytes.slice(t.from ?? 0, t.to ?? 0), text: string | undefined
    for (const [i, f] of arr(d.Filter ?? d.F).entries()) {
      if (f === '/FlateDecode' || f === '/Fl') {
        if (effort.bytes <= 0) throw new Enough(TOO_BIG)
        data = await inflate(data, 'deflate', effort.bytes); effort.bytes -= data.length
        const p = dictOf(arr(d.DecodeParms ?? d.DP)[i]), predict = Number(look(p?.Predictor) ?? 1)
        if (predict >= 10) { // each row says how it was changed from the one above
          const bits = Number(look(p?.Colors) ?? 1) * Number(look(p?.BitsPerComponent) ?? 8), step = Math.max(1, Math.ceil(bits / 8)), wide = Math.ceil((bits * Number(look(p?.Columns) ?? 1)) / 8), rows = wide > 0 ? Math.floor(data.length / (wide + 1)) : 0, out = new Uint8Array(rows * wide || 0)
          for (let r = 0; r < rows; r++) {
            const how = data[r * (wide + 1)]!
            for (let c = 0; c < wide; c++) {
              const raw = data[r * (wide + 1) + 1 + c]!, left = c >= step ? out[r * wide + c - step]! : 0, up = r ? out[(r - 1) * wide + c]! : 0, corner = r && c >= step ? out[(r - 1) * wide + c - step]! : 0, guess = left + up - corner, a = Math.abs(guess - left), b = Math.abs(guess - up), d = Math.abs(guess - corner)
              out[r * wide + c] = raw + (how === 1 ? left : how === 2 ? up : how === 3 ? (left + up) >> 1 : how === 4 ? (a <= b && a <= d ? left : b <= d ? up : corner) : 0)
            }
          }
          data = out
        }
      } else if (f === '/ASCII85Decode' || f === '/A85') {
        const src = latin(data).replace(/\s|^<~/g, '').split('~>')[0]!, out: number[] = []
        for (let k = 0; k < src.length;) { if (src[k] === 'z') { out.push(0, 0, 0, 0); k++; continue } const part = src.slice(k, k + 5), full = part.padEnd(5, 'u'); let v = 0; for (const ch of full) v = v * 85 + ch.charCodeAt(0) - 33; for (let b = 0; b < part.length - 1; b++) out.push(Math.floor(v / 256 ** (3 - b)) % 256); k += 5 }
        data = new Uint8Array(out)
      } else if (f === '/ASCIIHexDecode' || f === '/AHx') data = bytesOf((new Lexer(`<${latin(data)}`).next() as { str: string }).str)
      else { text = ''; strange = true; break } // a picture, or a way of packing that is no longer used
    }
    return (t.data = text ?? latin(data))
  }
  // Newer files pack many small objects into one.
  for (const t of [...things.values()]) if (isDict(t.value) && t.value.dict.Type === '/ObjStm' && t.from) {
    const body = await unpack(t), head = new Lexer(body), first = Number(look(t.value.dict.First) ?? 0), n = Number(look(t.value.dict.N) ?? 0), where: [number, number][] = []
    effort.spend(body.length)
    while (where.length < n && head.i < first && !head.done) { const id = head.next(), at = head.next(); if (typeof id === 'number' && typeof at === 'number') where.push([id, at]); else break }
    const read = new Map<number, Value>() // many numbers can point at the same place
    for (const [id, at] of where) {
      // Saving a PDF again puts the new copy at the end and leaves the old one where it was.
      if ((things.get(id)?.at ?? -1) > t.at) continue
      if (!read.has(at)) { const l = new Lexer(body, first + at); read.set(at, l.next()); effort.spend(l.i - first - at) }
      things.set(id, { value: read.get(at)!, at: t.at })
      if (effort.due) await effort.rest()
    }
  }

  const fonts = new Map<Value, Font>()
  const fontOf = async (v: Value | undefined): Promise<Font> => {
    const key = isRef(v) ? v.ref : (v as Value), had = fonts.get(key); if (had) return had
    const d = dictOf(v) ?? {}, map = new Map<number, string>(), composite = d.Subtype === '/Type0'
    let two = composite, known = false
    const uni = isRef(d.ToUnicode) ? things.get(d.ToUnicode.ref) : undefined
    if (uni?.from) {
      const body = await unpack(uni); effort.spend(body.length)
      const wide = (h: string) => { let o = ''; for (let i = 0; i + 1 < h.length; i += 2) o += String.fromCharCode(h.charCodeAt(i) * 256 + h.charCodeAt(i + 1)); return o || h }, code = (h: string) => [...h].reduce((n, c) => n * 256 + c.charCodeAt(0), 0)
      const space = /begincodespacerange\s*<([0-9a-f]+)>/i.exec(body); if (space) two = space[1]!.length > 2
      for (const b of body.matchAll(/beginbfchar([\s\S]*?)endbfchar/g)) { const l = new Lexer(b[1]!); while (!l.done) { const from = l.next(), to = l.next(); if (isStr(from) && isStr(to)) map.set(code(from.str), wide(to.str)) } }
      for (const b of body.matchAll(/beginbfrange([\s\S]*?)endbfrange/g)) { const l = new Lexer(b[1]!); while (!l.done) { const lo = l.next(), hi = l.next(), to = l.next(); if (!isStr(lo) || !isStr(hi)) continue; const a = code(lo.str), z = Math.min(code(hi.str), a + 65535); effort.spend(Math.max(0, z - a) * 20); if (isStr(to)) { const w = wide(to.str), last = w.charCodeAt(w.length - 1); for (let c = a; c <= z; c++) map.set(c, w.slice(0, -1) + String.fromCharCode(last + c - a)) } else if (Array.isArray(to)) to.forEach((x, i) => { if (isStr(x)) map.set(a + i, wide(x.str)) }) } }
      known = map.size > 0
    }
    if (!composite) {
      const enc = look(d.Encoding), diff = isDict(enc) ? arr(enc.dict.Differences) : []
      let c = 0
      for (const x of diff) { if (typeof x === 'number') c = x; else if (typeof x === 'string') { const g = x.slice(1); if (!map.has(c)) { const u = /^uni([0-9A-F]{4})/.exec(g)?.[1]; const ch = GLYPH[g] ?? (u ? String.fromCharCode(parseInt(u, 16)) : g.length === 1 ? g : undefined); if (ch !== undefined) map.set(c, ch) } c++ } }
      known = true
      const first = Number(look(d.FirstChar) ?? 0), widths = arr(d.Widths)
      const f: Font = { two: false, map, known, width: (k) => { const w = look(widths[k - first]); return typeof w === 'number' && w > 0 ? w : 500 } }
      fonts.set(key, f); return f
    }
    const under = dictOf(arr(d.DescendantFonts)[0]), other = Number(look(under?.DW) ?? 1000), widths = new Map<number, number>(), w = arr(under?.W)
    for (let i = 0; i < w.length;) { const a = Number(look(w[i])), b = look(w[i + 1]); if (Array.isArray(b)) { b.forEach((x, k) => widths.set(a + k, Number(look(x)) || 0)); i += 2 } else { const v2 = Number(look(w[i + 2])) || 0, z = Math.min(Number(b), a + 70000); effort.spend(Math.max(0, z - a) * 20); for (let k = a; k <= z; k++) widths.set(k, v2); i += 3 } }
    const f: Font = { two, map, known, width: (k) => widths.get(k) ?? other }
    fonts.set(key, f); return f
  }

  let blind = 0, seen = 0
  const draw = async (content: string, resources: Dict | undefined, start: Matrix, out: Drawn, depth: number) => {
    effort.spend(content.length + 1500)
    if (effort.due) await effort.rest()
    const l = new Lexer(content), args: Value[] = [], stack: { ctm: Matrix; font?: Font; size: number; lead: number; cs: number; ws: number; hz: number }[] = [], res = { fonts: dictOf(resources?.Font), things: dictOf(resources?.XObject) }
    let ctm = start, tm: Matrix = [1, 0, 0, 1, 0, 0], tlm = tm, font: Font | undefined, size = 12, lead = 0, cs = 0, ws = 0, hz = 1
    const show = (str: string) => {
      const m = mul(tm, ctm), scale = Math.hypot(m[0], m[1]) || 1, tall = (Math.hypot(m[2], m[3]) || scale) * size, x = m[4], y = m[5]
      let text = '', wide = 0
      const step = font?.two ? 2 : 1
      for (let i = 0; i + step - 1 < str.length; i += step) {
        const c = step === 2 ? str.charCodeAt(i) * 256 + str.charCodeAt(i + 1) : str.charCodeAt(i), ch = font?.map.get(c) ?? (step === 2 || (font && !font.known) ? '' : winChar(c))
        seen++; if (!ch) blind++
        text += ch; wide += ((font?.width(c) ?? 500) / 1000) * size + cs + (c === 32 && step === 1 ? ws : 0)
      }
      if (text) {
        const drop = Math.abs(y - out.y)
        if (out.length && drop > out.size * 0.45) put(out, drop > Math.max(out.size, tall) * 1.9 ? '\n\n' : '\n')
        else if (out.length && x - out.end > tall * 0.17 && !/\s/.test(out.tail) && !/^\s/.test(text)) put(out, ' ')
        put(out, text); out.y = y; out.size = tall || out.size
      }
      tm = mul([1, 0, 0, 1, wide * hz, 0], tm); out.end = mul(tm, ctm)[4]
    }
    const line = (x: number, y: number) => { tlm = mul([1, 0, 0, 1, x, y], tlm); tm = tlm }
    for (let turn = 1; !l.done && out.length < MOST_TEXT; turn++) {
      if (!(turn & 1023) && effort.due) await effort.rest()
      const v = l.next()
      if (v === null || typeof v !== 'object' || !('op' in v)) { args.push(v); if (args.length > 400) args.shift(); continue }
      const n = (i: number) => (typeof args[i] === 'number' ? args[i] : 0), a = args
      switch (v.op) {
        case 'q': stack.push({ ctm, ...(font ? { font } : {}), size, lead, cs, ws, hz }); break
        case 'Q': { const p = stack.pop(); if (p) ({ ctm, size, lead, cs, ws, hz } = p, font = p.font); break }
        case 'cm': ctm = mul([n(0), n(1), n(2), n(3), n(4), n(5)], ctm); break
        case 'BT': tm = tlm = [1, 0, 0, 1, 0, 0]; break
        case 'Tf': if (typeof a[0] === 'string') font = await fontOf(res.fonts?.[a[0].slice(1)]); size = n(1) || size; break
        case 'Tc': cs = n(0); break
        case 'Tw': ws = n(0); break
        case 'Tz': hz = n(0) / 100 || 1; break
        case 'TL': lead = n(0); break
        case 'Td': line(n(0), n(1)); break
        case 'TD': lead = -n(1); line(n(0), n(1)); break
        case 'Tm': tm = tlm = [n(0), n(1), n(2), n(3), n(4), n(5)]; break
        case 'T*': line(0, -lead); break
        case 'Tj': if (isStr(a[0])) show(a[0].str); break
        case '\'': line(0, -lead); if (isStr(a[0])) show(a[0].str); break
        case '"': ws = n(0); cs = n(1); line(0, -lead); if (isStr(a[2])) show(a[2].str); break
        case 'TJ': for (const x of arr(a[0])) { if (isStr(x)) show(x.str); else if (typeof x === 'number') { tm = mul([1, 0, 0, 1, (-x / 1000) * size * hz, 0], tm) } } break
        case 'BI': { const end = /\sEI(?=\s)/g; end.lastIndex = l.i; const m = end.exec(content); l.i = m ? m.index + 3 : content.length; break }
        case 'Do': { const ref = typeof a[0] === 'string' ? res.things?.[a[0].slice(1)] : undefined, t = isRef(ref) ? things.get(ref.ref) : undefined; if (t && isDict(t.value) && t.value.dict.Subtype === '/Form' && depth < 6) { const m = arr(t.value.dict.Matrix).map(Number); await draw(await unpack(t), dictOf(t.value.dict.Resources) ?? resources, m.length === 6 ? mul(m as Matrix, ctm) : ctm, out, depth + 1) } break }
      }
      args.length = 0
    }
  }

  const pages: { d: Dict; resources?: Dict }[] = [], been = new Set<number>()
  const walk = (v: Value | undefined, resources?: Dict) => { if (isRef(v)) { if (been.has(v.ref)) return; been.add(v.ref) } const d = dictOf(v); if (!d) return; const r = dictOf(d.Resources) ?? resources; if (d.Kids) for (const k of arr(d.Kids)) walk(k, r); else pages.push({ d, ...(r ? { resources: r } : {}) }) }
  // The last root named in the file is the one in use. Older ones may still list pages that were replaced.
  const books = [...things.values()].filter((t) => isDict(t.value) && t.value.dict.Type === '/Catalog'), root = [...s.matchAll(/\/Root\s{1,8}(\d{1,10})\s{1,8}\d{1,5}\s{1,8}R/g)].map((m) => things.get(Number(m[1]))).filter((t) => t && books.includes(t)).pop()
  for (const t of root ? [root] : books) walk(dictOf(t.value)?.Pages)
  if (!pages.length) for (const t of things.values()) if (isDict(t.value) && t.value.dict.Type === '/Page') { const r = dictOf(t.value.dict.Resources); pages.push({ d: t.value.dict, ...(r ? { resources: r } : {}) }) }
  const out: Page[] = []; let total = 0, cut = pages.length > MOST_PAGES
  for (const [i, p] of pages.slice(0, MOST_PAGES).entries()) {
    const o: Drawn = { parts: [], length: 0, tail: '', end: 0, y: 0, size: 12 }
    let full = false
    try {
      // A page’s own instructions can be an array behind one reference.
      const direct = isRef(p.d.Contents) ? things.get(p.d.Contents.ref) : undefined, parts: string[] = []
      if (direct?.from) parts.push(await unpack(direct)); else for (const c of arr(p.d.Contents)) { const t = isRef(c) ? things.get(c.ref) : undefined; if (t?.from) parts.push(await unpack(t)) }
      await draw(parts.join('\n'), p.resources, [1, 0, 0, 1, 0, 0], o, 0)
    } catch (e) { if (!(e instanceof Enough)) throw e; full = true }
    const text = o.parts.join('').normalize('NFKC').replace(/\u00ad/g, '').replace(/[ \t]+/g, ' ').replace(/ ?\n ?/g, '\n').trim()
    out.push({ n: i + 1, text }); total += text.length
    if (full || total > MOST_TEXT) { cut ||= full || i + 1 < pages.length; break }
    await effort.rest()
  }
  const letters = out.reduce((n, p) => n + p.text.length, 0)
  if (letters < 20) throw new Unreadable(cut ? TOO_BIG : strange && !blind ? 'This PDF is packed in an old way that this page cannot open. Save it again from a newer program, or paste the text.' : blind > 20 ? 'The letters in this PDF are stored as shapes, so there is no text to read. Save it again from the program that made it, or paste the text.' : 'There is no text in this PDF. It is probably a scan. Run it through text recognition first, or paste the text.')
  const notes = [cut ? only(out.length) : '', blind / Math.max(1, seen) > 0.15 ? 'Some letters in this PDF could not be read. Check what was found.' : ''].filter(Boolean).join(' ')
  return { kind: 'PDF', pages: out, ...(notes ? { note: notes } : {}) }
}

/* --------------------------------- Any file ------------------------------ */
/** Groups that hold fonts, pictures and settings. The words of the document are never in them. */
const ASIDE = /^(fonttbl|colortbl|stylesheet|info|pict|object|themedata|colorschememapping|datastore|latentstyles|listtable|listoverridetable|rsidtbl|generator|xmlnstbl|filetbl|revtbl|mmathPr|fldinst|header[lrf]?|footer[lrf]?|pgdsctbl|pgptbl|nonshppict|bkmkstart|bkmkend)$/
const SIGN: Record<string, string> = { tab: ' ', emdash: '—', endash: '–', lquote: '‘', rquote: '’', ldblquote: '“', rdblquote: '”', bullet: '•', emspace: ' ', enspace: ' ' }
/** Rich text: words with instructions between them, in groups inside groups. */
function rich(s: string): string {
  const out: string[] = [], groups: { aside: boolean; skip: number }[] = [], rule = /\\([a-z]{1,32})(-?\d{1,10})? ?|\\'([0-9a-f]{2})|\\([^a-z'])|([{}])|[\r\n]+|([^\\{}\r\n]+)/gi
  let now = { aside: false, skip: 1 }, line = '', cells: string[][] = [], drop = 0, page = 'windows-1252'
  const add = (x: string) => { if (drop > 0) { const k = Math.min(drop, x.length); drop -= k; x = x.slice(k) } if (!now.aside) line += x }, end = () => { if (line.trim()) { if (cells.length) cells[cells.length - 1]!.push(line.trim()); else out.push(line.trim()) } line = '' }
  for (let m = rule.exec(s); m; m = rule.exec(s)) {
    const [, word, n, hex, mark, brace, text] = m
    if (brace === '{') groups.push({ ...now })
    else if (brace) { now = groups.pop() ?? { aside: false, skip: 1 }; drop = 0 }
    else if (text) add(text)
    else if (hex) add(new TextDecoder(page).decode(new Uint8Array([parseInt(hex, 16)])))
    else if (mark) { if (mark === '*') now.aside = true; else if (mark === '~') add(' '); else if (mark === '_') add('-'); else if (mark !== '-') add(mark) }
    else if (word) {
      if (ASIDE.test(word)) now.aside = true
      else if (word === 'par' || word === 'line' || word === 'sect' || word === 'page') { if (!now.aside) end() }
      else if (word === 'trowd') { if (!now.aside && !cells.length) { end(); cells = [[]] } }
      else if (word === 'cell' || word === 'nestcell') { if (!now.aside) { if (!cells.length) cells = [[]]; end(); cells.push([]) } }
      else if (word === 'row' || word === 'nestrow') { if (!now.aside) { line = ''; out.push(...row(cells)); cells = [] } }
      else if (word === 'pard' && !now.aside && cells.length === 1 && !cells[0]!.length && !line) cells = []
      else if (word === 'uc') now.skip = Number(n)
      else if (word === 'u') { add(String.fromCharCode(Number(n) & 65535)); drop = now.skip }
      else if (word === 'bin') rule.lastIndex += Math.max(0, Number(n))
      else if (word === 'ansicpg') { try { new TextDecoder(`windows-${n}`); page = `windows-${n}` } catch { /* an encoding browsers do not know */ } }
      else if (SIGN[word]) add(SIGN[word]!)
    }
  }
  end(); if (cells.length) out.push(...row(cells))
  return out.join('\n')
}
/** Rows of a plain table, with or without quotes around the cells. */
function table(s: string): string {
  const first = s.slice(0, 4000).split('\n')[0]!, by = [',', ';', '\t', '|'].reduce((a, b) => (first.split(b).length > first.split(a).length ? b : a)), out: string[] = []
  let cells: string[] = [], i = 0
  const close = () => { out.push(...row(cells.map((c) => [c.replace(/\s+/g, ' ').trim()]))); cells = [] }
  while (i < s.length) {
    let cell = ''
    if (s[i] === '"') for (i++; ;) { const q = s.indexOf('"', i); if (q < 0) { cell += s.slice(i); i = s.length; break } cell += s.slice(i, q); if (s[q + 1] === '"') { cell += '"'; i = q + 2 } else { i = q + 1; break } }
    const from = i; while (i < s.length && s[i] !== by && s[i] !== '\n') i++
    cells.push(cell + s.slice(from, i))
    if (i >= s.length || s[i] === '\n') close()
    i++
  }
  return out.join('\n')
}
export const READS = '.pdf,.docx,.pptx,.xlsx,.txt,.md,.html,.csv,.rtf'
export async function readDocument(name: string, bytes: Bytes): Promise<Doc> {
  const head = latin(bytes.subarray(0, 1024)), effort = new Effort()
  if (head.includes('%PDF-')) return pdf(bytes, effort)
  if (head.startsWith('PK')) { const d = await office(unzip(bytes), effort); if (d) return short(d); throw new Unreadable('This zip holds no document this page can read. For code, use “Read my code”.') }
  if (head.startsWith('\xd0\xcf\x11\xe0')) throw new Unreadable('This is an older Office file, or one with a password. Save it again as .docx, .pptx or .xlsx, and try that one.')
  const whole = decode(bytes), raw = whole.slice(0, MOST_RAW)
  // Mostly unreadable characters means it was never text.
  const odd = [...raw.slice(0, 4000)].filter((c) => c === '\ufffd' || (c < ' ' && !'\n\r\t\f'.includes(c))).length
  if (odd > 40) throw new Unreadable('This page cannot read that kind of file. Try PDF, Word, PowerPoint, Excel or plain text.')
  const text = /\.rtf$/i.test(name) || raw.startsWith('{\\rtf') ? rich(raw)
    : /\.html?$/i.test(name) || /^\s{0,200}<(!doctype|html)/i.test(raw) ? web(raw).join('\n')
      : /\.csv$/i.test(name) ? table(raw) : raw
  return short({ kind: 'Text', pages: text.split('\f').map((t, i) => ({ n: i + 1, text: t.trim() })), ...(whole.length > MOST_RAW ? { note: only(1) } : {}) })
}
/** Keeps a very long document to what a page can work with, and says so. */
function short(d: Doc): Doc {
  const pages: Page[] = []; let left = MOST_TEXT, cut = false
  for (const p of d.pages) { if (left <= 0) { cut = true; break } cut ||= p.text.length > left; pages.push({ n: p.n, text: p.text.slice(0, left) }); left -= p.text.length }
  return { ...d, pages, ...(cut && !d.note ? { note: only(pages.length) } : {}) }
}

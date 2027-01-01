/**
 * Reads the text out of PDF, Word, PowerPoint, Excel and zip files. It uses only what browsers and Node already have,
 * so a confidential brief never leaves the page. It reads text, not pictures: a scanned page has none, and it says so.
 */
export interface Page { n: number; text: string }
export interface Doc { kind: 'PDF' | 'Word' | 'PowerPoint' | 'Excel' | 'Text'; pages: Page[]; note?: string }
type Bytes = Uint8Array<ArrayBuffer>
/** Something about the file that a person can act on. */
export class Unreadable extends Error {}

const MOST_TEXT = 1_500_000, MOST_BYTES = 90_000_000
async function inflate(bytes: Bytes, how: 'deflate' | 'deflate-raw'): Promise<Bytes> {
  const s = new DecompressionStream(how), w = s.writable.getWriter(), r = s.readable.getReader(), out: Uint8Array[] = []
  let size = 0
  w.write(bytes).catch(() => undefined); w.close().catch(() => undefined)
  try { for (;;) { const { done, value } = await r.read(); if (done) break; out.push(value); size += value.length; if (size > MOST_BYTES) { await r.cancel(); break } } } catch { /* keep what came out before the fault, such as a stray byte at the end */ }
  const all = new Uint8Array(size); let at = 0
  for (const x of out) { all.set(x, at); at += x.length }
  return all
}
const utf8 = (b: Uint8Array) => new TextDecoder('utf-8').decode(b)
/** One character for each byte, so positions in the text are positions in the file. */
const latin = (b: Uint8Array) => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return s }
const bytesOf = (s: string): Bytes => { const b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i) & 255; return b }

/* --------------------------------- Zip ---------------------------------- */
export interface Entry { path: string; size: number; read: () => Promise<Bytes> }
export function unzip(bytes: Bytes): Entry[] {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  let end = -1
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 66_000); i--) if (v.getUint32(i, true) === 0x06054b50) { end = i; break }
  if (end < 0) throw new Unreadable('This zip file is damaged, or it is not a zip file.')
  const out: Entry[] = [], n = v.getUint16(end + 10, true)
  let at = v.getUint32(end + 16, true)
  for (let i = 0; i < n && at + 46 <= bytes.length && v.getUint32(at, true) === 0x02014b50; i++) {
    const method = v.getUint16(at + 10, true), packed = v.getUint32(at + 20, true), size = v.getUint32(at + 24, true), name = v.getUint16(at + 28, true), extra = v.getUint16(at + 30, true), note = v.getUint16(at + 32, true), from = v.getUint32(at + 42, true), locked = v.getUint16(at + 8, true) & 1
    const path = utf8(bytes.subarray(at + 46, at + 46 + name))
    if (!path.endsWith('/')) out.push({ path, size, read: async () => {
      if (locked) throw new Unreadable('This zip file has a password.')
      const start = from + 30 + v.getUint16(from + 26, true) + v.getUint16(from + 28, true), data = bytes.slice(start, start + packed)
      if (method === 0) return data
      if (method !== 8) throw new Unreadable('This zip file is packed in a way this page cannot open.')
      return inflate(data, 'deflate-raw')
    } })
    at += 46 + name + extra + note
  }
  return out
}

/* -------------------------------- Office --------------------------------- */
const plain = (s: string) => s.replace(/&(lt|gt|amp|quot|apos|#\d+|#x[0-9a-f]+);/gi, (_, e: string) => ({ lt: '<', gt: '>', amp: '&', quot: '"', apos: '’' } as Record<string, string>)[e.toLowerCase()] ?? String.fromCodePoint(Math.min(0x10ffff, e[1]!.toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : Number(e.slice(1)))))
const number = (p: string) => Number(/(\d+)\.xml$/.exec(p)?.[1] ?? 0)
async function office(files: Entry[]): Promise<Doc | null> {
  const get = async (path: string) => { const f = files.find((x) => x.path === path); return f ? utf8(await f.read()) : '' }
  const body = await get('word/document.xml')
  if (body) {
    const text = body.split('</w:p>').map((x) => {
      const head = /<w:pStyle w:val="(Heading|Title)/i.test(x) ? '# ' : /<w:numPr>/.test(x) ? '- ' : ''
      const words = [...x.matchAll(/<w:t(?: [^>]*)?>([^<]*)<\/w:t>|<w:(tab|br|cr)\/?[^>]*>/g)].map((m) => (m[2] ? ' ' : plain(m[1]!))).join('')
      return (words.trim() ? head + words.trim() : '') + (x.includes('</w:tc>') ? ' ' : '')
    }).join('\n')
    return { kind: 'Word', pages: [{ n: 1, text }] }
  }
  const slides = files.filter((f) => /^ppt\/slides\/slide\d+\.xml$/.test(f.path)).sort((a, b) => number(a.path) - number(b.path))
  if (slides.length) return { kind: 'PowerPoint', pages: await Promise.all(slides.map(async (f, i) => ({ n: i + 1, text: utf8(await f.read()).split('</a:p>').map((x) => [...x.matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((m) => plain(m[1]!)).join('').trim()).filter(Boolean).join('\n') }))) }
  const sheets = files.filter((f) => /^xl\/worksheets\/sheet\d+\.xml$/.test(f.path)).sort((a, b) => number(a.path) - number(b.path))
  if (sheets.length) {
    const shared = (await get('xl/sharedStrings.xml')).split('</si>').map((x) => [...x.matchAll(/<t(?: [^>]*)?>([^<]*)<\/t>/g)].map((m) => plain(m[1]!)).join(''))
    return { kind: 'Excel', pages: await Promise.all(sheets.map(async (f, i) => ({ n: i + 1, text: utf8(await f.read()).split('</row>').map((r) => [...r.matchAll(/<c ([^>]*)>(.*?)<\/c>/gs)].map((m) => { const val = /<v>([^<]*)<\/v>/.exec(m[2]!)?.[1] ?? '', inline = [...m[2]!.matchAll(/<t(?: [^>]*)?>([^<]*)<\/t>/g)].map((t) => plain(t[1]!)).join(''); return (/t="s"/.test(m[1]!) ? shared[Number(val)] ?? '' : inline || val).trim() }).filter(Boolean).join('. ')).filter(Boolean).join('\n') }))) }
  }
  return null
}

/* ---------------------------------- PDF ---------------------------------- */
type Ref = { ref: number }
type Dict = { [k: string]: Value }
type Value = number | string | boolean | null | Ref | { str: string } | { op: string } | Value[] | { dict: Dict }
const isRef = (v: Value | undefined): v is Ref => !!v && typeof v === 'object' && 'ref' in v
const isStr = (v: Value | undefined): v is { str: string } => !!v && typeof v === 'object' && 'str' in v
const isDict = (v: Value | undefined): v is { dict: Dict } => !!v && typeof v === 'object' && 'dict' in v
const SPACE = new Set([' ', '\n', '\r', '\t', '\f', '\0']), BREAK = new Set(['(', ')', '<', '>', '[', ']', '{', '}', '/', '%'])

/** Reads one value at a time, from a file or from the instructions that draw a page. */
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
      for (;;) { this.skip(); if (this.i >= s.length) break; if (s[this.i] === '>') { this.i += 2; break } const k = this.next(depth + 1); if (typeof k !== 'string' || k[0] !== '/') continue; d[k.slice(1)] = this.next(depth + 1) }
      return { dict: d }
    }
    if (c === '<') { const end = s.indexOf('>', this.i), hex = s.slice(this.i + 1, end < 0 ? undefined : end).replace(/[^0-9a-f]/gi, ''); this.i = end < 0 ? s.length : end + 1; let out = ''; for (let k = 0; k < hex.length; k += 2) out += String.fromCharCode(parseInt(hex.slice(k, k + 2).padEnd(2, '0'), 16)); return { str: out } }
    if (c === '[') { this.i++; const a: Value[] = []; for (;;) { this.skip(); if (this.i >= s.length) break; if (s[this.i] === ']') { this.i++; break } a.push(this.next(depth + 1)) } return a }
    if (/[0-9+.-]/.test(c)) {
      const m = /^[+-]?\d*\.?\d*(?:-\d+)?/.exec(s.slice(this.i, this.i + 40))!
      if (m[0]) { const r = /^(\d+)[ \r\n\t]+\d+[ \r\n\t]+R(?![A-Za-z])/.exec(s.slice(this.i, this.i + 30)); if (r) { this.i += r[0].length; return { ref: Number(r[1]) } } this.i += m[0].length; return parseFloat(m[0]) || 0 }
    }
    if (BREAK.has(c)) { this.i++; return null }
    let w = ''
    while (this.i < s.length && !SPACE.has(s[this.i]!) && !BREAK.has(s[this.i]!)) w += s[this.i++]
    return w === 'true' ? true : w === 'false' ? false : w === 'null' ? null : { op: w }
  }
  private text(): string {
    const s = this.s; let out = '', deep = 1; this.i++
    while (this.i < s.length) {
      const c = s[this.i++]!
      if (c === '\\') {
        const e = s[this.i++]!, o = /^[0-7]{1,3}/.exec(s.slice(this.i - 1, this.i + 2))
        if (o) { this.i += o[0].length - 1; out += String.fromCharCode(parseInt(o[0], 8) & 255) } else if (e === '\r') { if (s[this.i] === '\n') this.i++ } else if (e !== '\n') out += ({ n: '\n', r: '\r', t: '\t', b: '\b', f: '\f' } as Record<string, string>)[e] ?? e
      } else if (c === '(') { deep++; out += c } else if (c === ')') { if (!--deep) break; out += c } else out += c
    }
    return out
  }
}
interface Thing { value: Value; from?: number; to?: number; data?: string }
/** Bytes 128 to 159 in the encoding most older PDFs use. */
const WIN = '€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ', WIN_AT = [0, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 30, 31]
const winChar = (c: number) => (c >= 128 && c < 160 ? WIN[WIN_AT.indexOf(c - 128)] ?? '' : String.fromCharCode(c))
const GLYPH: Record<string, string> = { space: ' ', period: '.', comma: ',', colon: ':', semicolon: ';', hyphen: '-', minus: '-', endash: '–', emdash: '—', quoteright: '’', quoteleft: '‘', quotesingle: '’', quotedblleft: '“', quotedblright: '”', quotedbl: '"', parenleft: '(', parenright: ')', bracketleft: '[', bracketright: ']', slash: '/', percent: '%', dollar: '$', sterling: '£', Euro: '€', ampersand: '&', at: '@', numbersign: '#', plus: '+', equal: '=', asterisk: '*', question: '?', exclam: '!', underscore: '_', bullet: '•', fi: 'fi', fl: 'fl', ff: 'ff', ffi: 'ffi', ffl: 'ffl', zero: '0', one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8', nine: '9', less: '<', greater: '>', eacute: 'é', egrave: 'è', agrave: 'à', udieresis: 'ü', odieresis: 'ö', adieresis: 'ä', germandbls: 'ß', ccedilla: 'ç', ntilde: 'ñ', multiply: '×', degree: '°' }
interface Font { two: boolean; map: Map<number, string>; known: boolean; width: (c: number) => number }
type Matrix = [number, number, number, number, number, number]
const mul = (a: Matrix, b: Matrix): Matrix => [a[0] * b[0] + a[1] * b[2], a[0] * b[1] + a[1] * b[3], a[2] * b[0] + a[3] * b[2], a[2] * b[1] + a[3] * b[3], a[4] * b[0] + a[5] * b[2] + b[4], a[4] * b[1] + a[5] * b[3] + b[5]]

async function pdf(bytes: Bytes): Promise<Doc> {
  const s = latin(bytes), things = new Map<number, Thing>()
  for (const m of s.matchAll(/(\d+)[ \r\n\t]+\d+[ \r\n\t]+obj\b/g)) {
    const l = new Lexer(s, m.index + m[0].length), value = l.next(), t: Thing = { value }
    if (isDict(value)) {
      const after = /^\s*stream(\r\n|\n|\r)/.exec(s.slice(l.i, l.i + 40))
      if (after) { t.from = l.i + after[0].length; const n = value.dict.Length, end = typeof n === 'number' && /^\s*endstream/.test(s.slice(t.from + n, t.from + n + 14)) ? t.from + n : s.indexOf('endstream', t.from); t.to = end < 0 ? s.length : end }
    }
    things.set(Number(m[1]), t)
  }
  if (!things.size) throw new Unreadable('This PDF is damaged. Open it, print it to a new PDF, and try that one.')
  const look = (v: Value | undefined): Value | undefined => { let x = v; for (let i = 0; i < 12 && isRef(x); i++) x = things.get(x.ref)?.value; return x }
  const dictOf = (v: Value | undefined): Dict | undefined => { const x = look(v); return isDict(x) ? x.dict : undefined }
  const arr = (v: Value | undefined): Value[] => { const x = look(v); return Array.isArray(x) ? x : x === undefined || x === null ? [] : [x] }
  if (/\/Encrypt\s+\d+\s+\d+\s+R/.test(s)) throw new Unreadable('This PDF is locked. Save a copy without the password or the restrictions, and try that one.')

  const unpack = async (t: Thing): Promise<string> => {
    if (t.data !== undefined) return t.data
    const d = isDict(t.value) ? t.value.dict : {}
    let data = bytes.slice(t.from ?? 0, t.to ?? 0), text: string | undefined
    for (const [i, f] of arr(d.Filter ?? d.F).entries()) {
      if (f === '/FlateDecode' || f === '/Fl') {
        data = await inflate(data, 'deflate')
        const p = dictOf(arr(d.DecodeParms ?? d.DP)[i]), predict = Number(look(p?.Predictor) ?? 1)
        if (predict >= 10) { // each row says how it was changed from the one above
          const wide = Math.ceil((Number(look(p?.Colors) ?? 1) * Number(look(p?.BitsPerComponent) ?? 8) * Number(look(p?.Columns) ?? 1)) / 8), rows = Math.floor(data.length / (wide + 1)), out = new Uint8Array(rows * wide)
          for (let r = 0; r < rows; r++) { const how = data[r * (wide + 1)]!; for (let c = 0; c < wide; c++) { const raw = data[r * (wide + 1) + 1 + c]!, left = c ? out[r * wide + c - 1]! : 0, up = r ? out[(r - 1) * wide + c]! : 0; out[r * wide + c] = raw + (how === 1 ? left : how === 2 ? up : how === 3 ? (left + up) >> 1 : 0) } }
          data = out
        }
      } else if (f === '/ASCII85Decode' || f === '/A85') {
        const src = latin(data).replace(/\s|^<~/g, '').split('~>')[0]!, out: number[] = []
        for (let k = 0; k < src.length;) { if (src[k] === 'z') { out.push(0, 0, 0, 0); k++; continue } const part = src.slice(k, k + 5), full = part.padEnd(5, 'u'); let v = 0; for (const ch of full) v = v * 85 + ch.charCodeAt(0) - 33; for (let b = 0; b < part.length - 1; b++) out.push(Math.floor(v / 256 ** (3 - b)) % 256); k += 5 }
        data = new Uint8Array(out)
      } else if (f === '/ASCIIHexDecode' || f === '/AHx') data = bytesOf((new Lexer(`<${latin(data)}`).next() as { str: string }).str)
      else { text = ''; break } // a picture, or a way of packing that text never uses
    }
    return (t.data = text ?? latin(data))
  }
  // Newer files pack many small objects into one.
  for (const t of [...things.values()]) if (isDict(t.value) && t.value.dict.Type === '/ObjStm' && t.from) {
    const body = await unpack(t), head = new Lexer(body), first = Number(look(t.value.dict.First) ?? 0), n = Number(look(t.value.dict.N) ?? 0), where: [number, number][] = []
    for (let i = 0; i < n; i++) { const id = head.next(), at = head.next(); if (typeof id === 'number' && typeof at === 'number') where.push([id, at]) }
    for (const [id, at] of where) if (!things.has(id)) things.set(id, { value: new Lexer(body, first + at).next() })
  }

  const fonts = new Map<Value, Font>()
  const fontOf = async (v: Value | undefined): Promise<Font> => {
    const key = isRef(v) ? v.ref : (v as Value), had = fonts.get(key); if (had) return had
    const d = dictOf(v) ?? {}, map = new Map<number, string>(), composite = d.Subtype === '/Type0'
    let two = composite, known = false
    const uni = isRef(d.ToUnicode) ? things.get(d.ToUnicode.ref) : undefined
    if (uni?.from) {
      const body = await unpack(uni), wide = (h: string) => { let o = ''; for (let i = 0; i + 1 < h.length; i += 2) o += String.fromCharCode(h.charCodeAt(i) * 256 + h.charCodeAt(i + 1)); return o || h }, code = (h: string) => [...h].reduce((n, c) => n * 256 + c.charCodeAt(0), 0)
      const space = /begincodespacerange\s*<([0-9a-f]+)>/i.exec(body); if (space) two = space[1]!.length > 2
      for (const b of body.matchAll(/beginbfchar([\s\S]*?)endbfchar/g)) { const l = new Lexer(b[1]!); while (!l.done) { const from = l.next(), to = l.next(); if (isStr(from) && isStr(to)) map.set(code(from.str), wide(to.str)) } }
      for (const b of body.matchAll(/beginbfrange([\s\S]*?)endbfrange/g)) { const l = new Lexer(b[1]!); while (!l.done) { const lo = l.next(), hi = l.next(), to = l.next(); if (!isStr(lo) || !isStr(hi)) continue; const a = code(lo.str), z = Math.min(code(hi.str), a + 65535); if (isStr(to)) { const w = wide(to.str), last = w.charCodeAt(w.length - 1); for (let c = a; c <= z; c++) map.set(c, w.slice(0, -1) + String.fromCharCode(last + c - a)) } else if (Array.isArray(to)) to.forEach((x, i) => { if (isStr(x)) map.set(a + i, wide(x.str)) }) } }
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
    for (let i = 0; i < w.length;) { const a = Number(look(w[i])), b = look(w[i + 1]); if (Array.isArray(b)) { b.forEach((x, k) => widths.set(a + k, Number(look(x)) || 0)); i += 2 } else { const v2 = Number(look(w[i + 2])) || 0; for (let k = a; k <= Number(b) && k - a < 70000; k++) widths.set(k, v2); i += 3 } }
    const f: Font = { two, map, known, width: (k) => widths.get(k) ?? other }
    fonts.set(key, f); return f
  }

  let blind = 0, seen = 0
  const draw = async (content: string, resources: Dict | undefined, start: Matrix, out: { text: string; end: number; y: number; size: number }, depth: number) => {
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
        if (out.text && drop > out.size * 0.45) out.text += drop > Math.max(out.size, tall) * 1.9 ? '\n\n' : '\n'
        else if (out.text && x - out.end > tall * 0.17 && !/\s$/.test(out.text) && !/^\s/.test(text)) out.text += ' '
        out.text += text; out.y = y; out.size = tall || out.size
      }
      tm = mul([1, 0, 0, 1, wide * hz, 0], tm); out.end = mul(tm, ctm)[4]
    }
    const line = (x: number, y: number) => { tlm = mul([1, 0, 0, 1, x, y], tlm); tm = tlm }
    while (!l.done && out.text.length < MOST_TEXT) {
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
        case 'BI': { const end = /\sEI(?=\s)/.exec(content.slice(l.i)); l.i += end ? end.index + 3 : 0; break }
        case 'Do': { const ref = typeof a[0] === 'string' ? res.things?.[a[0].slice(1)] : undefined, t = isRef(ref) ? things.get(ref.ref) : undefined; if (t && isDict(t.value) && t.value.dict.Subtype === '/Form' && depth < 6) { const m = arr(t.value.dict.Matrix).map(Number); await draw(await unpack(t), dictOf(t.value.dict.Resources) ?? resources, m.length === 6 ? mul(m as Matrix, ctm) : ctm, out, depth + 1) } break }
      }
      args.length = 0
    }
  }

  const pages: { d: Dict; resources?: Dict }[] = [], been = new Set<number>()
  const walk = (v: Value | undefined, resources?: Dict) => { if (isRef(v)) { if (been.has(v.ref)) return; been.add(v.ref) } const d = dictOf(v); if (!d) return; const r = dictOf(d.Resources) ?? resources; if (d.Kids) for (const k of arr(d.Kids)) walk(k, r); else pages.push({ d, ...(r ? { resources: r } : {}) }) }
  for (const t of things.values()) if (isDict(t.value) && t.value.dict.Type === '/Catalog') walk(t.value.dict.Pages)
  if (!pages.length) for (const t of things.values()) if (isDict(t.value) && t.value.dict.Type === '/Page') { const r = dictOf(t.value.dict.Resources); pages.push({ d: t.value.dict, ...(r ? { resources: r } : {}) }) }
  const out: Page[] = []
  for (const [i, p] of pages.slice(0, 400).entries()) {
    const parts = await Promise.all(arr(p.d.Contents).map(async (c) => { const t = isRef(c) ? things.get(c.ref) : undefined; return t?.from ? unpack(t) : '' })), o = { text: '', end: 0, y: 0, size: 12 }
    // A page’s own instructions can be an array behind one reference.
    const direct = isRef(p.d.Contents) ? things.get(p.d.Contents.ref) : undefined
    await draw(direct?.from ? await unpack(direct) : parts.join('\n'), p.resources, [1, 0, 0, 1, 0, 0], o, 0)
    out.push({ n: i + 1, text: o.text.normalize('NFKC').replace(/\u00ad/g, '').replace(/[ \t]+/g, ' ').replace(/ ?\n ?/g, '\n').trim() })
  }
  const letters = out.reduce((n, p) => n + p.text.length, 0)
  if (letters < 20) throw new Unreadable(blind > 20 ? 'The letters in this PDF are stored as shapes, so there is no text to read. Save it again from the program that made it, or paste the text.' : 'There is no text in this PDF. It is probably a scan. Run it through text recognition first, or paste the text.')
  return { kind: 'PDF', pages: out, ...(blind / Math.max(1, seen) > 0.15 ? { note: 'Some letters in this PDF could not be read. Check what was found.' } : {}) }
}

/* --------------------------------- Any file ------------------------------ */
export const READS = '.pdf,.docx,.pptx,.xlsx,.txt,.md,.html,.csv,.rtf'
export async function readDocument(name: string, bytes: Bytes): Promise<Doc> {
  const head = latin(bytes.subarray(0, 1024))
  if (head.includes('%PDF-')) return pdf(bytes)
  if (head.startsWith('PK')) { const d = await office(unzip(bytes)); if (d) return d; throw new Unreadable('This zip holds no document this page can read. For code, use “Read my code”.') }
  if (head.startsWith('\xd0\xcf\x11\xe0')) throw new Unreadable('This is an older Office file, or one with a password. Save it again as .docx, .pptx or .xlsx, and try that one.')
  let text = utf8(bytes)
  if (/\.rtf$/i.test(name) || text.startsWith('{\\rtf')) text = text.replace(/\{\\(?:fonttbl|colortbl|stylesheet|info|\*)[^{}]*(?:\{[^{}]*\}[^{}]*)*\}/g, '').replace(/\\par[d]?\b ?/g, '\n').replace(/\\'([0-9a-f]{2})/gi, (_, h: string) => winChar(parseInt(h, 16))).replace(/\\[a-z]+-?\d* ?|[{}]/gi, '')
  else if (/\.html?$/i.test(name) || /^\s*<(!doctype|html)/i.test(text)) text = plain(text.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<\/(p|div|li|h\d|tr)>|<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, ' ')).replace(/[ \t]+/g, ' ')
  // Mostly unreadable characters means it was never text.
  const odd = [...text.slice(0, 4000)].filter((c) => c === '\ufffd' || (c < ' ' && !'\n\r\t\f'.includes(c))).length
  if (odd > 40) throw new Unreadable('This page cannot read that kind of file. Try PDF, Word, PowerPoint, Excel or plain text.')
  return { kind: 'Text', pages: text.split('\f').map((t, i) => ({ n: i + 1, text: t.trim() })) }
}

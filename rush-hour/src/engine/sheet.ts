import type { Control } from './governance.ts'
import type { Case } from './finance.ts'
import type { Assessment } from './model.ts'
import { zip } from './zip.ts'

/**
 * A real Excel workbook, written by hand so nothing has to be installed. The totals are formulas, so finance can
 * change a price or a quantity and watch the answer move.
 */
export type Cell = string | number | null | { f: string; v: number; as?: Look } | { v: number | string; as: Look }
type Look = 'money' | 'cents' | 'share' | 'head' | 'bold' | 'boldmoney' | 'input' | 'inputmoney' | 'wrap' | 'title' | 'link'
export interface Sheet { name: string; widths: number[]; rows: Cell[][]; freeze?: number; filter?: boolean }
const LOOKS: Look[] = ['money', 'cents', 'share', 'head', 'bold', 'boldmoney', 'input', 'inputmoney', 'wrap', 'title', 'link']
const esc = (s: string) => s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
export const col = (i: number): string => (i < 26 ? String.fromCharCode(65 + i) : col(Math.floor(i / 26) - 1) + String.fromCharCode(65 + (i % 26)))
const cell = (c: Cell, r: number, i: number): string => {
  if (c === null || c === '') return ''
  const at = `${col(i)}${r + 1}`, plain = typeof c !== 'object', v = plain ? c : c.v, look = plain ? undefined : c.as, s = look ? ` s="${LOOKS.indexOf(look) + 1}"` : ''
  if (!plain && 'f' in c) return `<c r="${at}"${s}><f>${esc(c.f)}</f><v>${Number.isFinite(c.v) ? c.v : 0}</v></c>`
  return typeof v === 'number' ? `<c r="${at}"${s}><v>${Number.isFinite(v) ? v : 0}</v></c>` : `<c r="${at}"${s} t="inlineStr"><is><t xml:space="preserve">${esc(v)}</t></is></c>`
}
const page = (x: Sheet) => `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0" showGridLines="0">${x.freeze ? `<pane ySplit="${x.freeze}" topLeftCell="A${x.freeze + 1}" activePane="bottomLeft" state="frozen"/>` : ''}</sheetView></sheetViews><cols>${x.widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${x.rows.map((r, n) => `<row r="${n + 1}">${r.map((c, i) => cell(c, n, i)).join('')}</row>`).join('')}</sheetData>${x.filter && x.freeze ? `<autoFilter ref="A${x.freeze}:${col(x.widths.length - 1)}${x.rows.length}"/>` : ''}<pageSetup orientation="landscape" fitToHeight="0"/></worksheet>`
// Blue for figures a person may change, as finance teams expect. Everything worked out is black.
const STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="2"><numFmt numFmtId="164" formatCode="&quot;$&quot;#,##0"/><numFmt numFmtId="165" formatCode="&quot;$&quot;#,##0.00######"/></numFmts><fonts count="6"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font><font><sz val="11"/><color rgb="FF0A3FD6"/><name val="Calibri"/></font><font><b/><sz val="16"/><name val="Calibri"/></font><font><u/><sz val="11"/><color rgb="FF0A4FE0"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF10131A"/></patternFill></fill></fills><borders count="2"><border/><border><top style="thin"><color rgb="FF10131A"/></top></border></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="12"><xf/><xf numFmtId="164" applyNumberFormat="1"/><xf numFmtId="165" applyNumberFormat="1"/><xf numFmtId="10" applyNumberFormat="1"/><xf fontId="1" fillId="2" applyFont="1" applyFill="1" applyAlignment="1"><alignment wrapText="1" vertical="center"/></xf><xf fontId="2" applyFont="1"/><xf numFmtId="164" fontId="2" borderId="1" applyNumberFormat="1" applyFont="1" applyBorder="1"/><xf fontId="3" applyFont="1"/><xf numFmtId="165" fontId="3" applyNumberFormat="1" applyFont="1"/><xf applyAlignment="1"><alignment wrapText="1" vertical="top"/></xf><xf fontId="4" applyFont="1"/><xf fontId="5" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`
export function workbook(sheets: Sheet[], now = new Date()): Uint8Array<ArrayBuffer> {
  const main = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main', rel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', pack = 'http://schemas.openxmlformats.org/package/2006', xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
  return zip([
    { name: '[Content_Types].xml', text: `${xml}<Types xmlns="${pack}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>` },
    { name: '_rels/.rels', text: `${xml}<Relationships xmlns="${pack}/relationships"><Relationship Id="rId1" Type="${rel}/officeDocument" Target="xl/workbook.xml"/></Relationships>` },
    { name: 'xl/workbook.xml', text: `${xml}<workbook xmlns="${main}" xmlns:r="${rel}"><sheets>${sheets.map((x, i) => `<sheet name="${esc(x.name.slice(0, 31))}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>` },
    { name: 'xl/_rels/workbook.xml.rels', text: `${xml}<Relationships xmlns="${pack}/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${rel}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="${rel}/styles" Target="styles.xml"/></Relationships>` },
    { name: 'xl/styles.xml', text: STYLES }, ...sheets.map((x, i) => ({ name: `xl/worksheets/sheet${i + 1}.xml`, text: page(x) })),
  ], now)
}

const head = (...h: string[]): Cell[] => h.map((v) => ({ v, as: 'head' as const })), STATE = { in: 'In place', part: 'Partly', out: 'Missing' }
/** The bill of materials, the limits, the safeguards and the business case, joined by formulas. */
export function costBook(a: Assessment, c: Case, controls: Control[], platform: string, now = new Date()): Sheet[] {
  const s = a.scenario, people = new Set([...a.parts.values()].filter((p) => p.kind === 'approval').map((p) => p.id)), bill = a.bill.filter((b) => b.usd > 0.005).sort((x, y) => Number(people.has(x.part)) - Number(people.has(y.part)) || y.usd - x.usd), top = 2, n = bill.length, tech = bill.filter((b) => !people.has(b.part)).length
  const rows: Cell[][] = [head('Part', 'Product', 'Vendor', 'What', 'Quantity a month', 'Unit', 'Unit price', 'A month', 'Price from', 'How the quantity was worked out', 'Source'),
    ...bill.map((b, i): Cell[] => { const p = a.parts.get(b.part)!; return [p.name, p.product.name, p.product.vendor, b.what, { v: b.price > 0 ? b.usd / b.price : 0, as: 'input' }, b.unit, { v: b.price, as: 'inputmoney' }, { f: `E${i + top}*G${i + top}`, v: b.usd, as: 'money' }, b.basis === 'vendor' ? 'Vendor list price' : 'Our assumption', { v: b.how, as: 'wrap' }, b.source ?? ''] }),
    [], [{ v: 'Technology', as: 'bold' }, null, null, null, null, null, null, { f: tech ? `SUM(H${top}:H${top + tech - 1})` : '0', v: a.tech, as: 'boldmoney' }], [{ v: 'People who review', as: 'bold' }, null, null, null, null, null, null, { f: n > tech ? `SUM(H${top + tech}:H${top + n - 1})` : '0', v: a.people, as: 'boldmoney' }]]
  const at = top + n + 1, T = `'Bill'!H${at}`, P = `'Bill'!H${at + 1}`, req = a.requests
  const flows = c.flows, first = 2
  const summary: Cell[][] = [[{ v: s.title, as: 'title' }], [`${s.line} On ${platform}.`], [`Made on ${now.toISOString().slice(0, 10)}. Blue figures can be changed. Black ones are worked out from them.`], [],
    [{ v: 'Each month', as: 'bold' }], ['Requests', { v: req, as: 'input' }], ['Technology', { f: T, v: a.tech, as: 'money' }], ['People who review', { f: P, v: a.people, as: 'money' }], [{ v: 'Together', as: 'bold' }, { f: 'B7+B8', v: a.total, as: 'boldmoney' }], ['Technology for each request', { f: 'IF(B6>0,B7/B6,0)', v: a.each, as: 'cents' }], ['Technology in a year', { f: 'B7*12', v: a.tech * 12, as: 'money' }], [],
    [{ v: 'Over the whole period', as: 'bold' }], ['Months', { f: `COUNT('Cash flow'!A${first}:A${first + flows.length - 1})-1`, v: flows.length - 1 }], ['Left at the end, before interest', { f: `SUM('Cash flow'!B${first}:B${first + flows.length - 1})`, v: flows.reduce((x, y) => x + y, 0), as: 'money' }], ['Yearly interest used', { v: c.terms.discount, as: 'share' }], ['Value today', { f: `SUMPRODUCT('Cash flow'!B${first}:B${first + flows.length - 1},(1+B16)^(-'Cash flow'!A${first}:A${first + flows.length - 1}/12))`, v: c.npv, as: 'boldmoney' }], ['Month it pays back', c.payback ?? 'Not in this period'], [],
    ['Loads and times come from a simulation, and prices are list prices on the dates shown in the studio. Check both before you spend money.']]
  return [
    { name: 'Summary', widths: [34, 22], rows: summary }, { name: 'Bill', widths: [24, 30, 16, 24, 16, 18, 14, 14, 18, 52, 44], rows, freeze: 1, filter: true },
    { name: 'Limits', widths: [24, 34, 16, 16, 12, 14, 52], freeze: 1, filter: true, rows: [head('Part', 'What runs out', 'Used at the busiest', 'Limit', 'Share used', 'Full at, times today', 'Where the limit comes from'), ...a.uses.map((u, i): Cell[] => [a.parts.get(u.part)!.name, u.what, +u.used.toPrecision(6), +u.limit.toPrecision(6), { f: `IF(D${i + 2}>0,C${i + 2}/D${i + 2},0)`, v: u.share, as: 'share' }, Number.isFinite(u.breaksAt) ? +u.breaksAt.toPrecision(3) : 'Never', u.basis === 'vendor' ? u.source ?? 'Vendor' : 'Our assumption'])] },
    { name: 'Cash flow', widths: [10, 18, 18], freeze: 1, rows: [head('Month', 'In or out', 'Running total'), ...flows.map((f, i): Cell[] => [i, { v: Math.round(f), as: 'money' }, { f: i ? `C${i + 1}+B${i + 2}` : 'B2', v: Math.round(flows.slice(0, i + 1).reduce((x, y) => x + y, 0)), as: 'money' }])] },
    { name: 'Safeguards', widths: [44, 24, 12, 60, 14, 26, 30], freeze: 1, filter: true, rows: [head('Safeguard', 'Theme', 'State', 'Evidence', 'NIST AI RMF', 'ISO/IEC 42001', 'EU AI Act and others'), ...controls.map((x): Cell[] => [x.title, x.theme, STATE[x.state], { v: x.evidence, as: 'wrap' }, x.nist, x.iso, x.act ?? ''])] },
  ]
}

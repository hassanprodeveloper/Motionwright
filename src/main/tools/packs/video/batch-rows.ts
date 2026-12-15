import { z } from 'zod'

/** Spec 061 AC-5: the data table of `video_batch`. Values are data, never code. */
export const MAX_BATCH_ROWS = 50
export const MAX_CSV_ROWS = 200
export const ROW_SCRIPT = 'row.js'

const KEY = /^[A-Za-z_$][A-Za-z0-9_$]*$/
const FORBIDDEN = new Set(['__proto__', 'constructor', 'prototype'])
export const RowKey = z
  .string()
  .regex(KEY, 'Column names must be simple identifiers, like headline or price_1.')
  .refine((k) => !FORBIDDEN.has(k), 'That column name is reserved.')
export const RowValue = z.union([z.string().max(2000), z.number(), z.boolean(), z.null()])
export const Row = z.record(RowKey, RowValue)
export type Row = z.infer<typeof Row>

/** RFC 4180-style CSV: quoted fields, "" escapes, commas and newlines inside quotes. */
export function parseCsv(text: string): string[][] {
  const out: string[][] = []
  let row: string[] = []
  let cell = ''
  let quoted = false
  const src = text.replace(/^\uFEFF/, '')
  for (let i = 0; i < src.length; i += 1) {
    const c = src[i]!
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') {
        cell += '"'
        i += 1
      } else if (c === '"') quoted = false
      else cell += c
    } else if (c === '"') quoted = true
    else if (c === ',') {
      row.push(cell)
      cell = ''
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[i + 1] === '\n') i += 1
      row.push(cell)
      cell = ''
      out.push(row)
      row = []
    } else cell += c
  }
  if (cell !== '' || row.length) {
    row.push(cell)
    out.push(row)
  }
  return out.filter((r) => r.some((x) => x.trim() !== ''))
}

/** CSV text (first line = column names) to rows of strings. Throws a plain message the model can act on. */
export function rowsFromCsv(text: string): Record<string, string>[] {
  const [head, ...body] = parseCsv(text)
  if (!head || body.length === 0)
    throw new Error('The CSV needs a header line and at least one row.')
  if (body.length > MAX_CSV_ROWS)
    throw new Error(
      `The CSV has ${String(body.length)} rows; at most ${String(MAX_CSV_ROWS)} are read.`,
    )
  const keys = head.map((h) => h.trim())
  return body.map((cells, n) => {
    if (cells.length > keys.length)
      throw new Error(
        `CSV row ${String(n + 1)} has more cells than the ${String(keys.length)} columns.`,
      )
    return Object.fromEntries(keys.map((k, i) => [k, cells[i] ?? '']))
  })
}

/** Validates keys and values and the row limit; throws a plain message. */
export function checkRows(rows: Record<string, unknown>[]): Row[] {
  if (rows.length === 0) throw new Error('There are no rows to render.')
  if (rows.length > MAX_BATCH_ROWS)
    throw new Error(
      `${String(rows.length)} rows is too many for one call (at most ${String(MAX_BATCH_ROWS)}). Split the table into batches.`,
    )
  return rows.map((r, n) => {
    for (const k of Object.keys(r)) {
      const p = RowKey.safeParse(k)
      if (!p.success)
        throw new Error(
          `Row ${String(n + 1)}, column "${k}": ${p.error.issues[0]?.message ?? 'invalid name'}`,
        )
    }
    const p = Row.safeParse(r)
    if (!p.success)
      throw new Error(`Row ${String(n + 1)}: values must be text, numbers, true/false or null.`)
    return p.data
  })
}

/** `row.js`: `window.__ROW = {...};` with `<`, U+2028 and U+2029 escaped so no value can end the script. */
export const rowScript = (row: Row): string =>
  `window.__ROW = ${JSON.stringify(row)
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')};\n`

/** True when index.html loads row.js with a script tag. */
export const loadsRowScript = (html: string): boolean =>
  /<script\b[^>]*\bsrc\s*=\s*["'](?:\.\/)?row\.js["'][^>]*>/i.test(html)

/** Folder label of one row: the labelColumn value, else "Row N" (1-based). */
export function rowLabel(row: Row, index: number, column?: string): string {
  const v = column ? row[column] : undefined
  const text = v === undefined || v === null ? '' : String(v).trim()
  return (text || `Row ${String(index + 1)}`).slice(0, 60)
}

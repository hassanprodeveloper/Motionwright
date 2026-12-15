import { describe, expect, it } from 'vitest'
import { checkRows, loadsRowScript, rowLabel, rowScript, rowsFromCsv } from './batch-rows'

describe('video_batch rows (spec 061 AC-5)', () => {
  it('reads CSV with quotes, escaped quotes, commas and newlines inside cells', () => {
    const rows = rowsFromCsv('name,line\r\nAda,"Hi, ""you"""\nBo,"two\nlines"\n')
    expect(rows).toEqual([
      { name: 'Ada', line: 'Hi, "you"' },
      { name: 'Bo', line: 'two\nlines' },
    ])
  })
  it('refuses a CSV with no data rows, too many rows or too many cells', () => {
    expect(() => rowsFromCsv('a,b')).toThrow(/at least one row/)
    expect(() => rowsFromCsv('a\n' + '1\n'.repeat(201))).toThrow(/at most 200/)
    expect(() => rowsFromCsv('a\n1,2')).toThrow(/more cells/)
  })
  it('limits a call to 50 rows and rejects an empty table', () => {
    expect(checkRows(Array.from({ length: 50 }, () => ({ a: 1 })))).toHaveLength(50)
    expect(() => checkRows(Array.from({ length: 51 }, () => ({ a: 1 })))).toThrow(/at most 50/)
    expect(() => checkRows([])).toThrow(/no rows/)
  })
  it('rejects keys that are not simple identifiers and non-data values', () => {
    expect(() => checkRows([{ 'bad key': 'x' }])).toThrow(/Row 1.*identifiers/)
    expect(() => checkRows([{ ok: 'x' }, { 'a;alert(1)': 'x' }])).toThrow(/Row 2/)
    expect(() => checkRows([{ constructor: 'x' }])).toThrow(/reserved/)
    expect(() => checkRows([{ a: { b: 1 } }])).toThrow(/Row 1.*values/)
  })
  it('writes row.js as data: JSON, with script-ending sequences escaped', () => {
    const js = rowScript({ headline: '</script><script>alert(1)</script>', n: 3, sep: ' ' })
    expect(js.startsWith('window.__ROW = {')).toBe(true)
    expect(js).not.toContain('</script>')
    expect(js).not.toContain(' ')
    const value: unknown = JSON.parse(js.slice('window.__ROW = '.length, js.lastIndexOf(';')))
    expect(value).toEqual({ headline: '</script><script>alert(1)</script>', n: 3, sep: ' ' })
  })
  it('detects the row.js script tag', () => {
    expect(loadsRowScript('<script src="row.js"></script>')).toBe(true)
    expect(loadsRowScript("<script defer src='./row.js'></script>")).toBe(true)
    expect(loadsRowScript('<script src="other.js"></script>')).toBe(false)
  })
  it('labels a row by its column or by its number', () => {
    expect(rowLabel({ city: 'Oslo' }, 0, 'city')).toBe('Oslo')
    expect(rowLabel({ city: '' }, 2, 'city')).toBe('Row 3')
    expect(rowLabel({ city: 'x' }, 1)).toBe('Row 2')
  })
})

import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { checkSvg } from './svg'

const svg = (name: string) => readFile(join(__dirname, '..', 'fixtures', name), 'utf8')

describe('AC-33 logo SVG checks', () => {
  it('passes a flat, square, safe logo', async () => {
    expect(checkSvg(await svg('logo-ok.svg'), 'logo.svg')).toEqual([])
  })
  it('flags scripts, handlers, foreignObject, external images as unsafe errors', async () => {
    const f = checkSvg(await svg('logo-unsafe.svg'), 'logo.svg').filter(
      (x) => x.code === 'svg-unsafe',
    )
    expect(f.length).toBeGreaterThanOrEqual(4)
    expect(f.every((x) => x.severity === 'error')).toBe(true)
  })
  it('warns on non-square viewBox, too many colours, live text and hairline strokes', async () => {
    const f = checkSvg(await svg('logo-weak.svg'), 'logo.svg')
    expect(f.every((x) => x.code === 'svg-structure' && x.severity === 'warning')).toBe(true)
    const text = f.map((x) => x.message).join(' | ')
    expect(text).toMatch(/square/)
    expect(text).toMatch(/colou?rs/)
    expect(text).toMatch(/text/)
    expect(text).toMatch(/stroke/)
  })
  it('errors when there is no svg root or no viewBox', () => {
    expect(checkSvg('<div/>', 'a.svg')[0]).toMatchObject({
      code: 'svg-structure',
      severity: 'error',
    })
    expect(
      checkSvg('<svg xmlns="http://www.w3.org/2000/svg"><rect/></svg>', 'a.svg')[0],
    ).toMatchObject({ severity: 'error' })
  })
})

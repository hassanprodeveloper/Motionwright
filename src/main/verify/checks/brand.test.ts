import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { savedKit } from '../testing/fixtures'
import { checkBrand } from './brand'

const fixture = async (name: string) => ({
  file: name,
  text: await readFile(join(__dirname, '..', 'fixtures', name), 'utf8'),
})
const kit = savedKit()

describe('AC-31 brand palette and fonts are enforced', () => {
  it('passes a design that uses only kit colours, neutrals and kit fonts', async () => {
    expect(
      checkBrand([await fixture('composition-ok.html'), await fixture('logo-ok.svg')], kit),
    ).toEqual([])
  })
  it('flags off-palette colours once each, naming the nearest role; near matches pass', async () => {
    const f = checkBrand([await fixture('poster-off-brand.html')], kit).filter(
      (x) => x.code === 'off-palette',
    )
    expect(f).toHaveLength(1)
    expect(f[0]).toMatchObject({ severity: 'error' })
    expect(f[0]!.message).toContain('#7c3aed')
    expect(f[0]!.fix).toMatch(/primary|accent|background|text/)
  })
  it('flags font families that are not the kit heading/body, allowing generic fallbacks', async () => {
    const f = checkBrand([await fixture('poster-off-brand.html')], kit).filter(
      (x) => x.code === 'off-font',
    )
    expect(f).toHaveLength(1)
    expect(f[0]!.message.toLowerCase()).toContain('comic sans ms')
  })
  it('checks SVG fills against the palette', async () => {
    const f = checkBrand([await fixture('logo-weak.svg')], kit)
    expect(f.filter((x) => x.code === 'off-palette').length).toBeGreaterThanOrEqual(4)
  })
})

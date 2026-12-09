import { describe, expect, it } from 'vitest'
import { checkLogoSvg } from './logo-svg'

const wrap = (inner: string, open = 'viewBox="0 0 512 512"'): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" ${open}>${inner}</svg>`
const PALETTE = ['#0a7d5a', '#fafafa']

describe('checkLogoSvg', () => {
  it('accepts plain shapes in palette, black, white and grey colours', () => {
    const r = checkLogoSvg(
      wrap(
        '<circle cx="256" cy="256" r="200" fill="#0a7d5a"/><path d="M0 0h10" stroke="#777" stroke-width="30"/><rect fill="white" width="9" height="9"/>',
      ),
      PALETTE,
    )
    expect(r).toEqual({ errors: [], warnings: [] })
  })
  it.each([
    ['a script', wrap('<script>1</script><circle r="9"/>')],
    ['an event handler', wrap('<circle r="9" onclick="x()"/>')],
    ['a raster image', wrap('<image href="data:image/png;base64,AA"/><circle r="9"/>')],
    ['a filter', wrap('<filter id="f"/><circle r="9" filter="url(#f)"/>')],
    ['an external href', wrap('<use href="https://evil.example/a.svg#x"/><circle r="9"/>')],
    ['an external url()', wrap('<circle r="9" fill="url(https://evil.example/x)"/>')],
    ['no viewBox', wrap('<circle r="9"/>', 'width="10"')],
    ['no shapes', wrap('<g/>')],
    ['no svg root', '<div>hi</div>'],
  ])('refuses %s', (_n, svg) => {
    expect(checkLogoSvg(svg, PALETTE).errors.length).toBeGreaterThan(0)
  })
  it('refuses a colour that is neither in the palette nor neutral, and names the allowed ones', () => {
    const r = checkLogoSvg(wrap('<circle r="9" fill="#ff0000"/>'), PALETTE)
    expect(r.errors[0]).toMatch(/#ff0000/)
    expect(r.errors[0]).toMatch(/#0a7d5a/)
  })
  it('refuses colour names and rgb() but not none or currentColor', () => {
    expect(checkLogoSvg(wrap('<circle r="9" fill="red"/>'), PALETTE).errors).toHaveLength(1)
    expect(checkLogoSvg(wrap('<circle r="9" fill="rgb(1,2,3)"/>'), PALETTE).errors).toHaveLength(1)
    expect(
      checkLogoSvg(wrap('<circle r="9" fill="none" stroke="currentColor"/>'), PALETTE).errors,
    ).toEqual([])
  })
  it('reads colours inside style attributes and 3-digit hex', () => {
    expect(checkLogoSvg(wrap('<circle r="9" style="fill:#f00"/>'), PALETTE).errors).toHaveLength(1)
    expect(checkLogoSvg(wrap('<circle r="9" fill="#fff"/>'), PALETTE).errors).toEqual([])
  })
  it('warns about live text, gradients, thin strokes and many colours', () => {
    const r = checkLogoSvg(
      wrap(
        '<text>A</text><linearGradient id="g"/><path d="M0 0" stroke="#000" stroke-width="2"/>' +
          '<rect fill="#0a7d5a" width="1" height="1"/>',
      ),
      PALETTE,
    )
    expect(r.errors).toEqual([])
    expect(r.warnings.join(' ')).toMatch(/text/)
    expect(r.warnings.join(' ')).toMatch(/Gradients/)
    expect(r.warnings.join(' ')).toMatch(/too thin/)
    const many = checkLogoSvg(
      wrap(
        ['#111111', '#0a7d5a', '#0a7d5b', '#123456', '#654321']
          .map((c) => `<rect fill="${c}" width="1" height="1"/>`)
          .join(''),
      ),
      ['#0a7d5a', '#0a7d5b', '#123456', '#654321'],
    )
    expect(many.warnings.join(' ')).toMatch(/More than 3/)
  })
})

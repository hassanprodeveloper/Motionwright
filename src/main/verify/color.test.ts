import { describe, expect, it } from 'vitest'
import { colorDistance, contrastRatio, parseColor } from './color'
import { colorsIn, fontFamiliesIn } from './styles'

describe('AC-39 colour parsing and style extraction', () => {
  it('parses literal colours only', () => {
    expect(parseColor('#fff')).toEqual([255, 255, 255])
    expect(parseColor('#C2410C')).toEqual([194, 65, 12])
    expect(parseColor('rgba(10, 20, 30, 0.5)')).toEqual([10, 20, 30])
    expect(parseColor('var(--x)')).toBeUndefined()
    expect(parseColor('transparent')).toBeUndefined()
  })
  it('computes WCAG contrast and RGB distance', () => {
    expect(contrastRatio([0, 0, 0], [255, 255, 255])).toBeCloseTo(21, 1)
    expect(contrastRatio([255, 255, 255], [255, 255, 255])).toBeCloseTo(1, 5)
    expect(colorDistance([0, 0, 0], [3, 4, 0])).toBe(5)
  })
  it('finds colours in CSS, inline styles, gradients and SVG attributes', () => {
    const html = `<style>h1{color:#C2410C;background:linear-gradient(#0b0b0f, rgb(250,250,250))} p{border:1px solid var(--x)}</style>
      <p style="color:#123456">x</p><svg><rect fill="#f59e0b" stroke="none"/><stop stop-color="#000"/></svg>`
    expect(
      colorsIn({ file: 'index.html', text: html })
        .map((c) => c.hex)
        .sort(),
    ).toEqual(['#000000', '#0b0b0f', '#123456', '#c2410c', '#f59e0b', '#fafafa'].sort())
  })
  it('finds primary font families in font-family, font shorthand and SVG', () => {
    const css = `h1{font-family:"Poppins", sans-serif} p{font:400 16px/1.4 Inter, system-ui} text{font-family:'Comic Sans MS'}`
    expect(fontFamiliesIn({ file: 'a.css', text: css }).map((f) => f.family)).toEqual([
      'poppins',
      'inter',
      'comic sans ms',
    ])
  })
})

import { describe, expect, it } from 'vitest'
import { buildInput } from './input'
import { contrastRatio, parseColor } from './color'
import { genericGradient } from './generic-gradient'
import { lowContrast } from './low-contrast'
import type { CraftRule } from './types'

const canvas = { width: 1080, height: 1920 }
const page = (css: string): string =>
  `<!doctype html><html><head><style>${css}</style></head><body><h1>Hi</h1></body></html>`
const run = (rule: CraftRule, css: string) => rule(buildInput('index.html', page(css), canvas))

describe('colour helpers', () => {
  it('parses hex, short hex and rgb, and rejects anything else', () => {
    expect(parseColor('#ff8000')).toEqual([255, 128, 0])
    expect(parseColor('#fff')).toEqual([255, 255, 255])
    expect(parseColor('rgb(10, 20, 30)')).toEqual([10, 20, 30])
    expect(parseColor('var(--x)')).toBeUndefined()
    expect(parseColor('linear-gradient(red, blue)')).toBeUndefined()
  })
  it('computes the WCAG contrast ratio', () => {
    expect(contrastRatio([0, 0, 0], [255, 255, 255])).toBeCloseTo(21, 0)
    expect(contrastRatio([255, 255, 255], [255, 255, 255])).toBeCloseTo(1, 5)
  })
})

describe('low contrast', () => {
  it('passes readable text on its own background and on the page background', () => {
    expect(run(lowContrast, 'h1 { color: #ffffff; background: #14161c }')).toEqual([])
    expect(run(lowContrast, 'body { background: #14161c } h1 { color: #f4f1ea }')).toEqual([])
  })
  it('flags text whose ratio to a literal background is under 3', () => {
    const f = run(lowContrast, 'h1 { color: #777777; background-color: #888888 }')
    expect(f).toHaveLength(1)
    expect(f[0]).toMatchObject({ code: 'craft_low_contrast', severity: 'error' })
  })
  it('uses the body background for a rule without one', () => {
    expect(run(lowContrast, 'body { background: #ffffff } h1 { color: #eeeeee }')).toHaveLength(1)
  })
  it('skips colours it cannot read literally', () => {
    expect(run(lowContrast, 'body { background: var(--bg) } h1 { color: #eeeeee }')).toEqual([])
    expect(
      run(lowContrast, 'h1 { color: #eeeeee; background: linear-gradient(#fff, #eee) }'),
    ).toEqual([])
  })
})

describe('generic gradient', () => {
  it('flags the default purple-to-blue pair', () => {
    const f = run(
      genericGradient,
      'body { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%) }',
    )
    expect(f).toHaveLength(1)
    expect(f[0]).toMatchObject({ code: 'craft_generic_gradient', severity: 'warning' })
  })
  it('flags rgb stops too', () => {
    const css =
      '.a { background-image: linear-gradient(to right, rgb(138,43,226), rgb(30,144,255)) }'
    expect(run(genericGradient, css)).toHaveLength(1)
  })
  it('passes a warm gradient, a single hue, and a flat colour', () => {
    expect(run(genericGradient, 'a { background: linear-gradient(#e8541f, #f4b942) }')).toEqual([])
    expect(run(genericGradient, 'a { background: linear-gradient(#1e3a8a, #3b82f6) }')).toEqual([])
    expect(run(genericGradient, 'a { background: #764ba2 }')).toEqual([])
  })
})

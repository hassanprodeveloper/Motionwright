import { describe, expect, it } from 'vitest'
import type { Layout } from '@shared/verify'
import { textBox } from '../testing/fixtures'
import { checkContrast, checkSmallText } from './legibility'

const one = (over: Parameters<typeof textBox>[0]): Layout => ({
  canvas: { width: 1280, height: 720 },
  boxes: [textBox(over)],
})

describe('AC-30 contrast and text size', () => {
  it('passes light text on a dark background', () => {
    expect(checkContrast(one({}))).toEqual([])
  })
  it('errors below 3:1 and warns between 3 and 4.5 for normal text', () => {
    const grey = one({
      fontSize: 16,
      fontWeight: 400,
      color: 'rgb(60, 60, 60)',
      background: 'rgb(40, 40, 40)',
    })
    expect(checkContrast(grey)).toEqual([
      expect.objectContaining({ code: 'contrast', severity: 'error' }),
    ])
    const mid = one({
      fontSize: 16,
      fontWeight: 400,
      color: 'rgb(130, 130, 130)',
      background: 'rgb(255, 255, 255)',
    })
    expect(checkContrast(mid)).toEqual([
      expect.objectContaining({ code: 'contrast', severity: 'warning' }),
    ])
  })
  it('accepts 3:1 for large text (≥ 24 px, or ≥ 18.66 px bold)', () => {
    expect(
      checkContrast(
        one({ fontSize: 40, color: 'rgb(130, 130, 130)', background: 'rgb(255, 255, 255)' }),
      ),
    ).toEqual([])
  })
  it('flags text under 2.5% (warning) and 1.5% (error) of the canvas height', () => {
    expect(checkSmallText(one({ fontSize: 30 }))).toEqual([])
    expect(checkSmallText(one({ fontSize: 14 }))[0]).toMatchObject({
      code: 'small-text',
      severity: 'warning',
    })
    expect(checkSmallText(one({ fontSize: 9 }))[0]).toMatchObject({
      code: 'small-text',
      severity: 'error',
    })
  })
})

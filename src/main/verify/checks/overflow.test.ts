import { describe, expect, it } from 'vitest'
import type { Layout } from '@shared/verify'
import { textBox } from '../testing/fixtures'
import { checkOverflow } from './overflow'

const layout = (...boxes: Layout['boxes']): Layout => ({
  canvas: { width: 1280, height: 720 },
  boxes,
})

describe('AC-28 text overflow', () => {
  it('passes text that fits', () => {
    expect(checkOverflow(layout(textBox()))).toEqual([])
  })
  it('flags text whose content is larger than its box (beyond 1 px)', () => {
    const f = checkOverflow(
      layout(textBox({ selector: '.title', scroll: { width: 700, height: 120 } })),
    )
    expect(f).toEqual([
      expect.objectContaining({ code: 'text-overflow', severity: 'error', where: '.title' }),
    ])
    expect(f[0]!.fix).toBeTruthy()
    expect(checkOverflow(layout(textBox({ scroll: { width: 601, height: 120.5 } })))).toEqual([])
  })
  it('flags text or logos that leave the canvas, but not background images', () => {
    expect(
      checkOverflow(layout(textBox({ rect: { x: 1000, y: 100, width: 400, height: 80 } })))[0]
        ?.code,
    ).toBe('off-canvas')
    expect(
      checkOverflow(
        layout(
          textBox({ role: 'logo', text: '', rect: { x: -20, y: 0, width: 100, height: 100 } }),
        ),
      )[0]?.code,
    ).toBe('off-canvas')
    expect(
      checkOverflow(
        layout(
          textBox({ role: 'image', text: '', rect: { x: -50, y: -50, width: 1400, height: 800 } }),
        ),
      ),
    ).toEqual([])
  })
})

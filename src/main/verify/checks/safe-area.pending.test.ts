import { describe, expect, it } from 'vitest'
import { DESIGN_TARGETS } from '@shared/design-targets'
import type { Layout } from '@shared/verify'
import { textBox } from '../testing/fixtures'
import { checkSafeArea } from './safe-area'

const yt = DESIGN_TARGETS['youtube-thumbnail']
const story = DESIGN_TARGETS['instagram-story']
const at = (x: number, y: number, width: number, height: number, canvas = yt.canvas): Layout => ({
  canvas,
  boxes: [textBox({ rect: { x, y, width, height } })],
})

describe('AC-29 safe area and keep-out zones', () => {
  it('passes text inside the insets', () => {
    expect(checkSafeArea(at(100, 100, 600, 120), yt)).toEqual([])
  })
  it('flags text past an inset and names the side', () => {
    const f = checkSafeArea(at(10, 100, 600, 120), yt)
    expect(f).toEqual([expect.objectContaining({ code: 'safe-area', severity: 'error' })])
    expect(f[0]!.message).toMatch(/left/)
  })
  it('flags text in the YouTube length badge zone', () => {
    const f = checkSafeArea(at(1080, 620, 120, 40), yt)
    expect(f[0]!.message).toMatch(/video length badge/)
  })
  it('uses story insets (top 14%, bottom 20%) for vertical targets', () => {
    expect(checkSafeArea(at(100, 1600, 600, 100, story.canvas), story)[0]?.message).toMatch(
      /bottom/,
    )
    expect(checkSafeArea(at(100, 300, 600, 100, story.canvas), story)).toEqual([])
  })
  it('ignores background images and shapes', () => {
    const l: Layout = {
      canvas: yt.canvas,
      boxes: [textBox({ role: 'image', text: '', rect: { x: 0, y: 0, width: 1280, height: 720 } })],
    }
    expect(checkSafeArea(l, yt)).toEqual([])
  })
})

import { describe, expect, it } from 'vitest'
import { canvasOf } from '../canvas'
import type { DestinationId} from '../generation';
import { DESTINATIONS, kindOf } from '../generation'
import { PRESETS, presetOf } from './index'
import { DESTINATION_IDS, DestinationPreset } from './schema'

describe('preset data', () => {
  it('has exactly one preset per destination', () => {
    expect(PRESETS.map((p) => p.id).sort()).toEqual([...DESTINATION_IDS].sort())
  })

  it.each(PRESETS.map((p) => [p.id, p] as const))('%s is a valid preset', (_id, p) => {
    expect(DestinationPreset.safeParse(p).success).toBe(true)
  })

  it.each(PRESETS.map((p) => [p.id, p] as const))(
    '%s documented limits carry a source',
    (_id, p) => {
      for (const l of p.limits.filter((x) => x.status === 'documented')) {
        expect(l.source).toMatch(/^https:\/\//)
        expect(l.checkedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      }
    },
  )

  it('uses the sizes of the spec', () => {
    const sizes = Object.fromEntries(
      PRESETS.map((p) => [p.id, `${p.canvas.width}x${p.canvas.height}`]),
    )
    expect(sizes).toEqual({
      'youtube-video': '1920x1080',
      ad: '1920x1080',
      'youtube-short': '1080x1920',
      'instagram-reel': '1080x1920',
      'instagram-post': '1080x1350',
      'instagram-carousel': '1080x1350',
      'linkedin-document': '1080x1350',
      'linkedin-post': '1200x628',
      poster: '1080x1620',
    })
  })

  it('uses the app maximums of the spec', () => {
    const max = (id: DestinationId) => {
      const p = presetOf(id)
      return (p.duration ?? p.count)?.appMax
    }
    expect(max('youtube-video')).toBe(180)
    expect(max('youtube-short')).toBe(180)
    expect(max('instagram-reel')).toBe(90)
    expect(max('ad')).toBe(60)
    expect(max('instagram-carousel')).toBe(10)
    expect(max('linkedin-document')).toBe(20)
  })

  it('labels every unverified default and never invents a source for it', () => {
    for (const p of PRESETS)
      for (const l of p.limits.filter((x) => x.status === 'unverified')) expect(l.source).toBeNull()
    expect(presetOf('instagram-reel').safeArea.status).toBe('unverified')
  })

  it('derives destinations and canvas from the presets', () => {
    expect(DESTINATIONS.map((d) => d.id)).toEqual(PRESETS.map((p) => p.id))
    expect(kindOf('linkedin-document')).toBe('pdf')
    expect(canvasOf('linkedin-post')).toEqual({ width: 1200, height: 628 })
  })
})

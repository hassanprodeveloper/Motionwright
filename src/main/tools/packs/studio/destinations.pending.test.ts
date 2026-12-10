import { describe, expect, it } from 'vitest'
import { DESTINATIONS } from '@shared/studio-destinations-all'
import { destinationPresets } from './destinations'
import { fakeCtx } from './fakes'

const run = async (raw: unknown) =>
  destinationPresets.run(destinationPresets.input.parse(raw), await fakeCtx())
const text = async (raw: unknown): Promise<string> => {
  const out = await run(raw)
  if (out.status !== 'ok') throw new Error(`expected ok, got ${out.status}`)
  return out.summary
}

describe('studio_destination_presets (spec 052)', () => {
  it('AC-11: with no id lists one line per destination with id, size and ratio', async () => {
    const lines = (await text({})).split('\n').filter((l) => l.includes('x'))
    for (const d of DESTINATIONS) {
      const line = lines.find((l) => l.startsWith(d.id))
      expect(line).toContain(`${d.canvas.width}x${d.canvas.height}`)
      expect(line).toContain(d.ratio)
    }
  })

  it('AC-11: filters by kind and platform', async () => {
    const images = await text({ kind: 'image' })
    expect(images).toContain('youtube-thumbnail')
    expect(images).not.toContain('tiktok-video')
    const yt = await text({ platform: 'youtube' })
    expect(yt).toContain('youtube-short')
    expect(yt).not.toContain('instagram-reel')
  })

  it('AC-11: with an id returns the full preset with safe area and documented vs app-default limits', async () => {
    const reel = await text({ id: 'instagram-reel' })
    expect(reel).toContain('1080x1920')
    expect(reel).toMatch(/safe area/i)
    expect(reel).toMatch(/documented.*https:\/\/developers\.facebook\.com/)
    expect(reel).toMatch(/app default/i)
    expect(reel).toContain('90')
  })
})

import { describe, expect, it } from 'vitest'
import { destinationPresets } from './destinations'
import { fakeCtx } from './fakes'
import { PLATFORM_RULES } from './platform-rules-data'
import { TARGETS, targetOf } from './targets'

const text = async (raw: unknown): Promise<string> => {
  const out = await destinationPresets.run(destinationPresets.input.parse(raw), await fakeCtx())
  if (out.status !== 'ok') throw new Error(`expected ok, got ${out.status}`)
  return out.summary
}
const lineOf = (all: string, id: string) => all.split('\n').find((l) => l.startsWith(`${id}:`))

describe('studio_destination_presets (spec 052)', () => {
  it('AC-11: with no id lists one line per design target with its registry size', async () => {
    const all = await text({})
    for (const t of TARGETS)
      expect(lineOf(all, t.id)).toContain(`${t.canvas.width}x${t.canvas.height}`)
  })

  it('AC-11: filters by media and platform', async () => {
    const stills = await text({ media: 'still' })
    for (const t of TARGETS) expect(lineOf(stills, t.id) !== undefined).toBe(t.media === 'still')
    const yt = await text({ platform: 'youtube' })
    for (const [id, r] of Object.entries(PLATFORM_RULES))
      expect(lineOf(yt, id) !== undefined).toBe(r.platform === 'youtube')
  })

  it('AC-11: with an id returns size, length, safe area and each limit as documented (source) or app default', async () => {
    const reel = targetOf('instagram-reel')
    const rules = PLATFORM_RULES['instagram-reel']
    const detail = await text({ id: 'instagram-reel' })
    expect(detail).toContain(`${reel.canvas.width}x${reel.canvas.height}`)
    if (reel.media === 'video') expect(detail).toContain(String(reel.maxSeconds))
    expect(detail).toMatch(/safe area/i)
    for (const l of rules.limits) {
      expect(detail).toContain(l.value)
      if (l.source) expect(detail).toContain(l.source)
    }
    expect(detail).toMatch(/documented/i)
    expect(detail).toMatch(/app default/i)
  })
})

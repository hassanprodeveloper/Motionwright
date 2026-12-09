import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { createSettingsStore } from '../settings/store'
import { createFakeBrain } from './fake-brain'
import { createPlatformWiring } from './wiring'

async function setup() {
  const settings = createSettingsStore(await mkdtemp(join(tmpdir(), 'mw-pw-')))
  const brain = createFakeBrain()
  return { settings, brain, wiring: createPlatformWiring({ settings, brain }) }
}

describe('platform wiring: guidance', () => {
  it('gives guidance text for a YouTube destination while the switch is on', async () => {
    const { wiring } = await setup()
    const text = await wiring.guidance('youtube-video')
    expect(text).toContain('A fake guide.')
    expect(text).toContain('https://example.test/fact')
  })
  it('gives nothing once the switch is turned off, also for a chat already open', async () => {
    const { wiring, settings } = await setup()
    await settings.update((s) => ({ ...s, platforms: { youtube: { enabled: false } } }))
    expect(await wiring.guidance('youtube-short')).toBeUndefined()
    expect(await wiring.isOn('youtube-short')).toBe(false)
  })
  it('gives nothing for a destination without a pack', async () => {
    const { wiring } = await setup()
    expect(await wiring.guidance('instagram-post')).toBeUndefined()
  })
})

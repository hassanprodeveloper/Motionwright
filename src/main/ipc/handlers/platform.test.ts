import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { createSettingsStore } from '../../settings/store'
import { platformHandlers } from './platform'

describe('platform handlers', () => {
  it('settings:setPlatform saves the YouTube switch and returns the settings', async () => {
    const settings = createSettingsStore(await mkdtemp(join(tmpdir(), 'mw-ph-')))
    const h = platformHandlers({ settings })
    const off = await h['settings:setPlatform']({ platform: 'youtube', enabled: false })
    expect(off.platforms.youtube.enabled).toBe(false)
    expect((await settings.load()).platforms.youtube.enabled).toBe(false)
    expect(
      (await h['settings:setPlatform']({ platform: 'youtube', enabled: true })).platforms.youtube
        .enabled,
    ).toBe(true)
  })
  it('leaves the research switch alone', async () => {
    const settings = createSettingsStore(await mkdtemp(join(tmpdir(), 'mw-ph-')))
    await settings.update((s) => ({ ...s, research: { enabled: false } }))
    const out = await platformHandlers({ settings })['settings:setPlatform']({
      platform: 'youtube',
      enabled: false,
    })
    expect(out.research.enabled).toBe(false)
  })
})

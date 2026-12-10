import { describe, expect, it } from 'vitest'
import { Settings, defaultSettings } from './settings'

describe('Settings', () => {
  it('has valid defaults with research on', () => {
    expect(Settings.parse(defaultSettings)).toEqual(defaultSettings)
    expect(defaultSettings.research.enabled).toBe(true)
  })

  it('rejects a wrong schema version', () => {
    expect(Settings.safeParse({ ...defaultSettings, schemaVersion: 2 }).success).toBe(false)
  })

  it('turns YouTube help on by default', () => {
    expect(defaultSettings.platforms.youtube.enabled).toBe(true)
  })

  it('loads an old settings file without the platforms key', () => {
    const old = { schemaVersion: 1, claude: {}, research: { enabled: true } }
    expect(Settings.parse(old).platforms.youtube.enabled).toBe(true)
    expect(Settings.parse({ ...old, platforms: {} }).platforms.youtube.enabled).toBe(true)
  })

  it('keeps an explicit off', () => {
    const off = { ...defaultSettings, platforms: { youtube: { enabled: false } } }
    expect(Settings.parse(off).platforms.youtube.enabled).toBe(false)
  })

  it('loads an old settings file with the voice pack not skipped', () => {
    const old = { schemaVersion: 1, claude: {}, research: { enabled: true } }
    expect(Settings.parse(old).voicePack.skipped).toBe(false)
    expect(defaultSettings.voicePack.skipped).toBe(false)
  })

  it('spec 050: loads an old file with 3 turns at once and refuses 0 or 9', () => {
    const old = { schemaVersion: 1, claude: {}, research: { enabled: true } }
    expect(Settings.parse(old).turns.maxConcurrent).toBe(3)
    for (const maxConcurrent of [0, 9])
      expect(Settings.safeParse({ ...defaultSettings, turns: { maxConcurrent } }).success).toBe(
        false,
      )
  })
})

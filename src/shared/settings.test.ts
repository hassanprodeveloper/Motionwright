import { describe, expect, it } from 'vitest'
import { Settings, defaultSettings } from './settings'

describe('Settings', () => {
  it('has valid defaults with research on', () => {
    expect(Settings.parse(defaultSettings)).toEqual(defaultSettings)
    expect(defaultSettings.research.enabled).toBe(true)
  })

  it('shows the welcome on a fresh install only, never to an existing one', () => {
    expect(defaultSettings.setupDone).toBe(false)
    const old = { schemaVersion: 1, claude: {}, research: { enabled: true } }
    expect(Settings.parse(old).setupDone).toBe(true)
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
})

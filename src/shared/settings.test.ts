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
})

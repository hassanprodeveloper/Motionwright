import { describe, expect, it } from 'vitest'
import { AppSettings } from '@shared/ipc/harness/contract-app'
import { createAppSettings, settingsBackend, type SettingsBackend } from './app-settings'

const backend = (): SettingsBackend & { saved: AppSettings[] } => {
  let current = AppSettings.parse({})
  const saved: AppSettings[] = []
  return {
    saved,
    read: async () => current,
    write: async (next) => void saved.push((current = next)),
  }
}

describe('AC-30 settings', () => {
  it('AC-30 defaults: research on, 3 turns at once', async () => {
    expect(await createAppSettings(backend()).get()).toEqual({
      researchEnabled: true,
      maxConcurrentTurns: 3,
    })
  })
  it('AC-30 update saves and tells listeners', async () => {
    const b = backend()
    const s = createAppSettings(b)
    const seen: number[] = []
    s.onChange((v) => void seen.push(v.maxConcurrentTurns))
    expect(await s.update({ maxConcurrentTurns: 5 })).toEqual({
      researchEnabled: true,
      maxConcurrentTurns: 5,
    })
    expect(b.saved).toHaveLength(1)
    expect(seen).toEqual([5])
  })
  it('AC-30 refuses values outside 1..8 and saves nothing', async () => {
    const b = backend()
    const s = createAppSettings(b)
    await expect(s.update({ maxConcurrentTurns: 9 })).rejects.toThrow()
    await expect(s.update({ maxConcurrentTurns: 0 })).rejects.toThrow()
    expect(b.saved).toEqual([])
  })
})

describe('AC-30 sync snapshot', () => {
  it('AC-30 current() is the defaults before load, the saved value after, and follows update', async () => {
    const b = backend()
    await b.write({ researchEnabled: false, maxConcurrentTurns: 2 })
    const s = createAppSettings(b)
    expect(s.current()).toEqual({ researchEnabled: true, maxConcurrentTurns: 3 })
    await s.load()
    expect(s.current()).toEqual({ researchEnabled: false, maxConcurrentTurns: 2 })
    await s.update({ maxConcurrentTurns: 7 })
    expect(s.current().maxConcurrentTurns).toBe(7)
  })
})

describe('AC-30 settings.json backend', () => {
  it('AC-30 maps research.enabled and turns.maxConcurrent both ways', async () => {
    const { createSettingsStore } = await import('../settings/store')
    const { tmpData } = await import('../sessions/fakes')
    const store = createSettingsStore(await tmpData())
    const b = settingsBackend(store)
    expect(await b.read()).toEqual({ researchEnabled: true, maxConcurrentTurns: 3 })
    await b.write({ researchEnabled: false, maxConcurrentTurns: 6 })
    expect(await store.load()).toMatchObject({
      research: { enabled: false },
      turns: { maxConcurrent: 6 },
    })
  })
})

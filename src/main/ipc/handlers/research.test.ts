import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { createGenerationStore } from '../../generations/store'
import { createSettingsStore } from '../../settings/store'
import { researchHandlers } from './research'

async function setup() {
  const root = await mkdtemp(join(tmpdir(), 'mw-rh-'))
  const generations = createGenerationStore(join(root, 'g'))
  const settings = createSettingsStore(root)
  const id = (await generations.create({ kind: 'video', destination: 'ad', title: 'T' })).id
  const opened: [string, string][] = []
  const h = researchHandlers({
    settings,
    generations,
    openSource: async (g, u) => void opened.push([g, u]),
  })
  return { h, settings, generations, id, opened }
}

describe('research handlers', () => {
  it('settings:setResearch saves the app switch and returns the settings', async () => {
    const s = await setup()
    const out = await s.h['settings:setResearch']({ enabled: false })
    expect(out.research.enabled).toBe(false)
    expect((await s.settings.load()).research.enabled).toBe(false)
    expect((await s.h['settings:setResearch']({ enabled: true })).research.enabled).toBe(true)
  })
  it('generations:setResearch turns the generation off at once and back on', async () => {
    const s = await setup()
    await s.h['generations:setResearch']({ id: s.id, enabled: false })
    expect((await s.generations.readSettings(s.id)).research).toBe(false)
    expect(await s.h['generations:research']({ id: s.id })).toEqual({ enabled: false })
    await s.h['generations:setResearch']({ id: s.id, enabled: true })
    expect((await s.generations.readSettings(s.id)).research).toBe(true)
  })
  it('refuses to turn a generation on while the app switch is off', async () => {
    const s = await setup()
    await s.h['generations:setResearch']({ id: s.id, enabled: false })
    await s.h['settings:setResearch']({ enabled: false })
    await expect(s.h['generations:setResearch']({ id: s.id, enabled: true })).rejects.toThrow(
      /Settings/,
    )
    expect((await s.generations.readSettings(s.id)).research).toBe(false)
    await s.h['generations:setResearch']({ id: s.id, enabled: false }) // off is always allowed
  })
  it('research:openSource hands the address to the opener', async () => {
    const s = await setup()
    await s.h['research:openSource']({ id: s.id, url: 'https://a.com/' })
    expect(s.opened).toEqual([[s.id, 'https://a.com/']])
  })
})

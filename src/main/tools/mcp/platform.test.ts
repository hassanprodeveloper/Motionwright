import { afterEach, describe, expect, it } from 'vitest'
import { fixturePacks } from '../catalog/catalog-fixture'
import { fakeChecker, fakePack, fakeSession, fakeTool } from '../catalog/fakes'
import { RegistryError } from '../registry'
import { createToolPlatform } from './platform'
import type { ToolPlatform } from './platform'

let made: ToolPlatform | undefined
afterEach(async () => made?.server.close())

const base = {
  requirements: fakeChecker(),
  loadSession: async () => fakeSession(),
  contextFor: async () => {
    throw new Error('not used')
  },
}

describe('spec 048 tool platform composition', () => {
  it('AC-35 adds the discovery pack in front; core() = discovery + pack core tools', async () => {
    made = await createToolPlatform({ ...base, packs: fixturePacks() })
    expect(made.registry.packs[0]?.manifest.id).toBe('tools')
    expect(made.catalog.core().map((m) => m.name)).toEqual([
      'studio_ask_questions',
      'tools_find',
      'tools_load',
      'tools_run',
    ])
    expect(made.catalog.skillFor('video')).toBe('VIDEO SKILL')
  })

  it('AC-35 a pack that clashes with the discovery pack fails with RegistryError', async () => {
    const clash = fakePack('tools', [fakeTool('tools_find', 'tools')])
    await expect(createToolPlatform({ ...base, packs: [clash] })).rejects.toThrow(RegistryError)
  })
})

import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import type { BrandKit } from '@shared/brand'
import type { BrandWiring } from '../brand/port'
import { input } from '../brand/test-kit'
import { createGenerationStore } from '../generations/store'
import type { GenerationStore } from '../generations/store'
import { createToolHost } from './tools'

const kit: BrandKit = {
  ...input('Acme'),
  id: crypto.randomUUID(),
  fonts: { heading: { family: 'Inter' }, body: { family: 'Georgia' } },
  logo: null,
  createdAt: 'a',
  updatedAt: 'b',
}
let store: GenerationStore
let id: string
let attached: (string | null)[]
let host: ReturnType<typeof createToolHost>

beforeEach(async () => {
  store = createGenerationStore(await mkdtemp(join(tmpdir(), 'mw-tb-')))
  id = (await store.create({ kind: 'video', destination: 'youtube-short', title: 'T' })).id
  attached = []
  const brand: BrandWiring = {
    kits: async () => [kit],
    attach: async (_g, k) => void attached.push(k),
    attachDraft: async () => undefined,
    createKit: async () => kit,
  }
  host = createToolHost({ generationId: id, store, emit: async () => undefined, brand })
})

describe('update_settings brandKitId', () => {
  it('accepts an existing kit id, saves it and gives the generation its own copy', async () => {
    const r = await host.call('update_settings', { patch: { brandKitId: kit.id } })
    expect(r.ok).toBe(true)
    expect((await store.readSettings(id)).brandKitId).toBe(kit.id)
    expect(attached).toEqual([kit.id])
  })

  it('accepts null to drop the kit', async () => {
    await host.call('update_settings', { patch: { brandKitId: kit.id } })
    expect((await host.call('update_settings', { patch: { brandKitId: null } })).ok).toBe(true)
    expect((await store.readSettings(id)).brandKitId).toBeNull()
    expect(attached).toEqual([kit.id, null])
  })

  it('rejects an unknown id with a tool error that names the known kits, and changes nothing', async () => {
    const r = await host.call('update_settings', { patch: { brandKitId: crypto.randomUUID() } })
    expect(r).toMatchObject({
      ok: false,
      error: expect.stringContaining(`Acme (${kit.id})`),
    })
    expect((await store.readSettings(id)).brandKitId).toBeNull()
    expect(attached).toEqual([])
  })

  it('does not touch the snapshot when the patch has no brandKitId', async () => {
    await host.call('update_settings', { patch: { description: 'x' } })
    expect(attached).toEqual([])
  })
})

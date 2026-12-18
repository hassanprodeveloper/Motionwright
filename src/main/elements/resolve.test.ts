import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createTrash } from '../assets/trash/store'
import { makeKit } from '../assets/test-kit'
import type { Kit } from '../assets/test-kit'
import { packVoice } from './fixtures'
import { ElementNotFound, createElementResolver } from './resolve'
import { createElementStore } from './store'

let kit: Kit
beforeEach(async () => {
  kit = await makeKit()
})
afterEach(() => kit.cleanup())

async function setup() {
  const store = createElementStore({ ...kit, trash: createTrash(kit) })
  const packs = {
    list: async () => [packVoice],
    path: async (id: string) => (id === packVoice.id ? '/tools/voice-pack/arlo.wav' : undefined),
  }
  const add = async (name: string, kind: 'logo' | 'image' = 'logo') =>
    store.add({ kind, name, from: await kit.source(`${name}.png`), source: 'upload' })
  return { store, add, resolver: createElementResolver({ store, packs }) }
}

describe('AC-25 tools get an absolute file for a reference, never an invented one', () => {
  it('resolve returns the path inside the library; get returns the record', async () => {
    const { add, resolver } = await setup()
    const logo = await add('Logo')
    expect(await resolver.resolve({ id: logo.id, kind: 'logo' })).toBe(
      join(kit.dataDir, 'library', 'logo', logo.id, 'Logo.png'),
    )
    expect(await resolver.get({ id: logo.id, kind: 'logo' })).toEqual(logo)
  })

  it('a missing element or a wrong kind throws ElementNotFound with a plain message', async () => {
    const { add, resolver } = await setup()
    const logo = await add('Logo')
    await expect(resolver.resolve({ id: 'gone', kind: 'logo' })).rejects.toBeInstanceOf(
      ElementNotFound,
    )
    const wrongKind = resolver.resolve({ id: logo.id, kind: 'font' })
    await expect(wrongKind).rejects.toBeInstanceOf(ElementNotFound)
    await expect(wrongKind).rejects.toThrow(/not in the library/i)
    expect(await resolver.get({ id: 'gone', kind: 'logo' })).toBeUndefined()
  })

  it('resolveMentions keeps the picked order and drops repeats', async () => {
    const { add, resolver } = await setup()
    const a = await add('A')
    const b = await add('B', 'image')
    const mentions = [
      { id: b.id, kind: 'image' as const, name: 'B' },
      { id: a.id, kind: 'logo' as const, name: 'A' },
      { id: b.id, kind: 'image' as const, name: 'B' },
    ]
    expect((await resolver.resolveMentions(mentions)).map((r) => r.element.name)).toEqual([
      'B',
      'A',
    ])
  })

  it('search ranks library and pack elements together, filtered by kind', async () => {
    const { add, resolver } = await setup()
    await add('Arlo logo')
    expect((await resolver.search('arlo', ['voice'])).map((e) => e.id)).toEqual(['pack-arlo'])
    expect(await resolver.search('arlo')).toHaveLength(2)
  })

  it('search returns more than the picker size when a limit is given', async () => {
    const { store } = await setup()
    const many = Array.from({ length: 12 }, (_, i) => ({
      ...packVoice,
      id: `pack-v${String(i)}`,
      name: `V${String(i)}`,
    }))
    const resolver = createElementResolver({
      store,
      packs: { list: async () => many, path: async () => undefined },
    })
    expect(await resolver.search('', ['voice'])).toHaveLength(8)
    expect(await resolver.search('', ['voice'], 1000)).toHaveLength(12)
  })
})

describe('AC-51 voice-pack samples are read-only voice elements', () => {
  it('a pack voice resolves to its file in the tools folder', async () => {
    const { resolver } = await setup()
    expect(await resolver.resolve({ id: 'pack-arlo', kind: 'voice' })).toBe(
      '/tools/voice-pack/arlo.wav',
    )
  })
})

describe('AC-23 a deleted element no longer resolves', () => {
  it('throws after delete', async () => {
    const { add, store, resolver } = await setup()
    const logo = await add('Logo')
    await store.remove(logo.id)
    await expect(resolver.resolve({ id: logo.id, kind: 'logo' })).rejects.toThrow(
      /no longer in the library/i,
    )
  })
})

describe('AC-26 the agent looks up @Name: found, ambiguous or missing', () => {
  it('one exact match (case-insensitive) is found', async () => {
    const { add, resolver } = await setup()
    const logo = await add('Logo')
    expect(await resolver.findByName('logo')).toEqual({ status: 'found', element: logo })
  })

  it('two elements with the same name are ambiguous', async () => {
    const { add, resolver } = await setup()
    await add('Logo')
    await add('Logo', 'image')
    const r = await resolver.findByName('Logo')
    expect(r.status).toBe('ambiguous')
    expect(r.status === 'ambiguous' && r.candidates).toHaveLength(2)
  })

  it('no exact match is missing, with up to 3 suggestions', async () => {
    const { add, resolver } = await setup()
    for (const n of ['Logo dark', 'Logo light', 'Logo mono', 'Logo old']) await add(n)
    const r = await resolver.findByName('Logo')
    expect(r.status).toBe('missing')
    expect(r.status === 'missing' && r.suggestions).toHaveLength(3)
  })
})

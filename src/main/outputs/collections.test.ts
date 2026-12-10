import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { MAX_COLLECTIONS } from '@shared/assets/collections'
import { createTrash } from '../assets/trash/store'
import { SID, makeKit } from '../assets/test-kit'
import type { Kit } from '../assets/test-kit'
import { createCollectionService } from './collections'
import { createOutputStore } from './store'

let kit: Kit
beforeEach(async () => {
  kit = await makeKit()
})
afterEach(() => kit.cleanup())

function setup(busy = new Set<string>()) {
  const trash = createTrash(kit)
  const outputs = createOutputStore({ ...kit, trash })
  const service = createCollectionService({
    ...kit,
    outputs,
    trash,
    coverOf: async (ref) => `app-media://output/${ref.sessionId}/${ref.outputId}/v1/c.png`,
    isBusy: (sid) => busy.has(sid),
  })
  const make = async (title: string) => {
    const o = await outputs.create({
      sessionId: SID,
      kind: 'image',
      title,
      files: [await kit.source(`${title}.png`)],
    })
    return { sessionId: SID, outputId: o.id }
  }
  return { service, outputs, trash, make }
}

describe('AC-14 create, list and rename collections', () => {
  it('lists by name with item count and covers', async () => {
    const { service, make } = setup()
    const b = await service.create('Shorts')
    await service.create('Ads')
    await service.addOutputs(b.id, [await make('One'), await make('Two')])
    const list = await service.list()
    expect(list.map((c) => [c.name, c.itemCount])).toEqual([
      ['Ads', 0],
      ['Shorts', 2],
    ])
    expect(list[1]?.coverUrls).toHaveLength(2)
  })

  it('rename trims; duplicate names, empty names and the 51st collection are refused', async () => {
    const { service } = setup()
    const c = await service.create('Shorts')
    expect((await service.rename(c.id, '  Reels ')).name).toBe('Reels')
    await expect(service.create('reels')).rejects.toThrow(/already/i)
    await expect(service.create('  ')).rejects.toThrow(/name is empty/i)
    for (let i = 1; i < MAX_COLLECTIONS; i++) await service.create(`C${String(i)}`)
    await expect(service.create('One too many')).rejects.toThrow(/at most/i)
  })
})

describe('AC-15 outputs join and leave collections', () => {
  it('one output can be in two collections; adding twice is a no-op', async () => {
    const { service, outputs, make } = setup()
    const a = await service.create('A')
    const b = await service.create('B')
    const ref = await make('Poster')
    await service.addOutputs(a.id, [ref])
    await service.addOutputs(a.id, [ref])
    await service.addOutputs(b.id, [ref])
    expect((await outputs.get(SID, ref.outputId))?.collectionIds).toEqual([a.id, b.id])
    await service.removeOutputs(a.id, [ref])
    expect((await outputs.get(SID, ref.outputId))?.collectionIds).toEqual([b.id])
  })
})

describe('AC-16 deleting a collection keeps or trashes its outputs, and restore undoes it', () => {
  it('keep: outputs stay but leave the collection', async () => {
    const { service, outputs, make } = setup()
    const c = await service.create('A')
    const ref = await make('Poster')
    await service.addOutputs(c.id, [ref])
    await service.delete(c.id, 'keep')
    expect(await service.list()).toEqual([])
    expect((await outputs.get(SID, ref.outputId))?.collectionIds).toEqual([])
  })

  it('trash: outputs go too; restoring the collection brings outputs and membership back', async () => {
    const { service, outputs, trash, make } = setup()
    const c = await service.create('A')
    const ref = await make('Poster')
    await service.addOutputs(c.id, [ref])
    const { trashId } = await service.delete(c.id, 'trash')
    expect(await outputs.list()).toEqual([])
    await trash.restore(trashId)
    expect((await service.list()).map((x) => x.itemCount)).toEqual([1])
    expect((await outputs.get(SID, ref.outputId))?.collectionIds).toEqual([c.id])
  })
  it('trash refuses while the session of a member output is busy; keep still works', async () => {
    const { service, outputs, make } = setup(new Set([SID]))
    const c = await service.create('A')
    const ref = await make('Poster')
    await service.addOutputs(c.id, [ref])
    await expect(service.delete(c.id, 'trash')).rejects.toThrow(/busy|working/i)
    expect(await outputs.get(SID, ref.outputId)).toBeDefined()
    expect(await service.list()).toHaveLength(1)
    await service.delete(c.id, 'keep')
    expect(await service.list()).toEqual([])
  })
})

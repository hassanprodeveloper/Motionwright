import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { OutputRef, VersionId } from '@shared/outputs'
import { createTrash } from '../assets/trash/store'
import { SID, SID2, makeKit } from '../assets/test-kit'
import type { Kit } from '../assets/test-kit'
import { createOutputService } from './service'
import { createOutputStore } from './store'

let kit: Kit
beforeEach(async () => {
  kit = await makeKit()
})
afterEach(() => kit.cleanup())

function setup(busy = new Set<string>()) {
  const trash = createTrash(kit)
  const store = createOutputStore({ ...kit, trash })
  const marks: { ref: OutputRef; versions: VersionId[]; removed: boolean }[] = []
  const kits: string[] = []
  const service = createOutputService({
    store,
    trash,
    sessionTitles: async () =>
      new Map([
        [SID, 'Channel refresh'],
        [SID2, 'Launch'],
      ]),
    isBusy: (sid) => busy.has(sid),
    markRemoved: async (ref, versions, removed) => {
      marks.push({ ref, versions, removed })
    },
    thumbnailer: async () => false,
    restoreKit: async (o) => {
      kits.push(`${o.id}:${o.current}`)
    },
    dialog: async () => undefined,
    folder: async () => undefined,
    changed: () => undefined,
  })
  const make = async (
    sid: string,
    title: string,
    versions = 1,
    kind: 'image' | 'brand-kit' = 'image',
  ) => {
    kit.tick(1000)
    const o = await store.create({
      sessionId: sid,
      kind,
      title,
      files: [await kit.source(`${title}0.png`)],
    })
    for (let i = 1; i < versions; i++) {
      kit.tick(1000)
      await store.addVersion({ sessionId: sid, outputId: o.id }, [
        await kit.source(`${title}${i}.png`),
      ])
    }
    return { sessionId: sid, outputId: o.id }
  }
  return { service, store, trash, marks, kits, make }
}

describe('AC-7 the gallery lists outputs across sessions, newest first', () => {
  it('shows both sessions with their titles and a thumbnail address', async () => {
    const { service, make } = setup()
    await make(SID, 'First')
    await make(SID2, 'Second')
    const items = await service.list({})
    expect(items.map((i) => [i.title, i.sessionTitle])).toEqual([
      ['Second', 'Launch'],
      ['First', 'Channel refresh'],
    ])
    expect(items[0]?.thumbnailUrl).toMatch(/^app-media:\/\/output\//)
  })
})

describe('AC-9 rename an output', () => {
  it('trims the title and returns the updated card', async () => {
    const { service, make } = setup()
    const ref = await make(SID, 'Old')
    expect((await service.rename(ref, '  New name ')).title).toBe('New name')
  })
  it('refuses an empty or too long title', async () => {
    const { service, make } = setup()
    const ref = await make(SID, 'Old')
    await expect(service.rename(ref, '  ')).rejects.toThrow(/title is empty/i)
    await expect(service.rename(ref, 'x'.repeat(81))).rejects.toThrow(/80 characters/i)
  })
})

describe('AC-11 delete moves an output to the trash and restore brings it back', () => {
  it('the gallery drops it, restore returns the same card', async () => {
    const { service, make } = setup()
    const ref = await make(SID, 'Poster')
    const { trashId } = await service.delete(ref)
    expect(await service.list({})).toEqual([])
    const back = await service.restore(trashId)
    expect(back).toMatchObject({ outputId: ref.outputId, title: 'Poster' })
    expect(await service.list({})).toHaveLength(1)
  })
})

describe('AC-12 delete and rollback wait while the session works', () => {
  it('refuses with a plain reason', async () => {
    const { service, make } = setup(new Set([SID]))
    const ref = await make(SID, 'Poster', 2)
    await expect(service.delete(ref)).rejects.toThrow(/wait for the current work/i)
    await expect(service.rollback(ref, 'v1')).rejects.toThrow(/wait for the current work/i)
  })
})

describe('AC-13 rollback marks removed chat blocks; restoring the versions unmarks them', () => {
  it('marks v2..v3 removed, then back after storage restore', async () => {
    const { service, trash, marks, make } = setup()
    const ref = await make(SID, 'Poster', 3)
    expect((await service.rollback(ref, 'v1')).current).toBe('v1')
    expect(marks).toEqual([{ ref, versions: ['v2', 'v3'], removed: true }])
    const [item] = await trash.list()
    await trash.restore(item?.id ?? '')
    expect(marks.at(-1)).toEqual({ ref, versions: ['v2', 'v3'], removed: false })
    expect((await service.get(ref))?.output.current).toBe('v3')
  })
})

describe('AC-50 rolling back a brand-kit output restores the kit', () => {
  it('calls restoreKit with the new current version; image outputs do not', async () => {
    const { service, kits, make } = setup()
    const kitRef = await make(SID, 'Kit', 3, 'brand-kit')
    const imgRef = await make(SID, 'Img', 2)
    await service.rollback(kitRef, 'v2')
    await service.rollback(imgRef, 'v1')
    expect(kits).toEqual([`${kitRef.outputId}:v2`])
  })

  it('restoring the trashed versions of a brand kit restores the kit to the newest again', async () => {
    const { service, trash, kits, make } = setup()
    const kitRef = await make(SID, 'Kit', 3, 'brand-kit')
    await service.rollback(kitRef, 'v1')
    const [item] = await trash.list()
    await trash.restore(item?.id ?? '')
    expect(kits).toEqual([`${kitRef.outputId}:v1`, `${kitRef.outputId}:v3`])
  })
})

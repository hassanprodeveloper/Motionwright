import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { outputsContract } from '@shared/ipc/harness/contract-outputs'
import { createActivityService } from '../../../assets/activity/derive'
import { createStorageService } from '../../../assets/storage/service'
import { SID, makeKit } from '../../../assets/test-kit'
import type { Kit } from '../../../assets/test-kit'
import { createTrash } from '../../../assets/trash/store'
import { createCollectionService } from '../../../outputs/collections'
import { createOutputService } from '../../../outputs/service'
import { createOutputStore } from '../../../outputs/store'
import { registerChannels } from '../register'
import type { IpcMainLike } from '../register'
import { outputsHandlers } from './outputs'

type Listener = (event: unknown, raw: unknown) => Promise<unknown>
const fakeIpc = (): IpcMainLike & { call: (c: string, raw: unknown) => Promise<unknown> } => {
  const map = new Map<string, Listener>()
  return {
    handle: (c, l) => void map.set(c, l),
    call: async (c, raw) => {
      const l = map.get(c)
      if (!l) throw new Error(`not registered: ${c}`)
      return l({}, raw)
    },
  }
}

let kit: Kit
beforeEach(async () => {
  kit = await makeKit()
})
afterEach(() => kit.cleanup())

function setup() {
  const trash = createTrash(kit)
  const store = createOutputStore({ ...kit, trash })
  const outputs = createOutputService({
    store,
    trash,
    sessionTitles: async () => new Map([[SID, 'Channel refresh']]),
    isBusy: () => false,
    markRemoved: async () => undefined,
    thumbnailer: async () => false,
    restoreKit: async () => undefined,
    dialog: async () => undefined,
    folder: async () => undefined,
    changed: () => undefined,
  })
  const collections = createCollectionService({
    ...kit,
    outputs: store,
    trash,
    coverOf: async () => undefined,
    isBusy: () => false,
  })
  const storage = createStorageService({
    root: kit.dataDir,
    now: kit.now,
    freeBytes: async () => 0,
    trash,
    isBusy: () => false,
    titles: async () => ({ sessionTitles: new Map(), outputs: new Map() }),
    dialog: async () => undefined,
    appVersion: '0.0.0',
    emit: () => undefined,
  })
  const activity = createActivityService({ logs: async () => [], jobs: async () => [] })
  const ipc = fakeIpc()
  registerChannels(
    ipc,
    outputsContract,
    outputsHandlers({ outputs, collections, storage, activity }),
  )
  return { ipc, store }
}

describe('P1-20 outputs, collections, storage and activity channels', () => {
  it('every channel of the contract has a handler', () => {
    const handlers = outputsHandlers({
      outputs: {} as never,
      collections: {} as never,
      storage: {} as never,
      activity: { list: async () => [] },
    })
    expect(Object.keys(handlers).sort()).toEqual(Object.keys(outputsContract).sort())
  })

  it('list, rename, rollback, delete and restore go through the services and match the contract', async () => {
    const { ipc, store } = setup()
    const o = await store.create({
      sessionId: SID,
      kind: 'image',
      title: 'Thumb',
      files: [await kit.source('a.png')],
    })
    await store.addVersion({ sessionId: SID, outputId: o.id }, [await kit.source('b.png')])
    const ref = { sessionId: SID, outputId: o.id }
    expect(await ipc.call('outputs:list', {})).toMatchObject([{ title: 'Thumb', versionCount: 2 }])
    expect(await ipc.call('outputs:rename', { ...ref, title: 'Poster' })).toMatchObject({
      title: 'Poster',
    })
    expect(await ipc.call('outputs:rollback', { ...ref, to: 'v1' })).toMatchObject({
      current: 'v1',
    })
    const { trashId } = (await ipc.call('outputs:delete', ref)) as { trashId: string }
    expect(await ipc.call('outputs:restore', { trashId })).toMatchObject({ title: 'Poster' })
    expect(await ipc.call('outputs:export', ref)).toEqual({ saved: false })
  })

  it('collections, storage and activity answer within the contract', async () => {
    const { ipc } = setup()
    const c = (await ipc.call('collections:create', { name: 'Shorts' })) as { id: string }
    expect(await ipc.call('collections:list', undefined)).toMatchObject([{ id: c.id }])
    expect(await ipc.call('storage:trashList', undefined)).toEqual([])
    expect(await ipc.call('storage:trashEmpty', { dryRun: true })).toEqual({ bytes: 0 })
    expect(await ipc.call('activity:list', {})).toEqual([])
    await expect(ipc.call('outputs:rename', { title: 'x' })).rejects.toThrow(/Invalid input/)
  })
})

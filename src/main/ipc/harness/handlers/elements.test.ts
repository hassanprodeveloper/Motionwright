import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { elementsContract } from '@shared/ipc/harness/contract-elements'
import { createAttachmentService } from '../../../assets/attachments/service'
import { createAttachmentStore } from '../../../assets/attachments/store'
import { SID, makeKit, pngBytes } from '../../../assets/test-kit'
import type { Kit } from '../../../assets/test-kit'
import { createTrash } from '../../../assets/trash/store'
import { createElementService } from '../../../elements/service'
import { createElementStore } from '../../../elements/store'
import { viewOf } from '../../../elements/views'
import { createOutputStore } from '../../../outputs/store'
import { registerChannels } from '../register'
import type { IpcMainLike } from '../register'
import { elementsHandlers } from './elements'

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
  const store = createElementStore({ ...kit, trash })
  const images = { thumbnail: () => Buffer.from('t'), fit: () => undefined }
  const elements = createElementService({
    store,
    packs: { list: async () => [], path: async () => undefined, url: (id) => id },
    outputs: createOutputStore({ ...kit, trash }),
    pickFiles: async () => [],
    probe: async () => ({ seconds: 1, hasAudio: true, hasVideo: false }),
    mentionCounts: async () => new Map(),
    writeTemp: async (name, data) => {
      const path = join(kit.srcDir, name)
      await writeFile(path, data)
      return path
    },
    changed: () => undefined,
  })
  const attachments = createAttachmentService({
    store: createAttachmentStore({ ...kit, images }),
    images,
    elements: store,
    isSent: async () => false,
    pickFiles: async () => [],
    viewOf: async (id) => {
      const e = await store.get(id)
      if (!e) throw new Error('gone')
      return viewOf(store, e)
    },
  })
  const ipc = fakeIpc()
  registerChannels(ipc, elementsContract, elementsHandlers(elements, attachments))
  return { ipc }
}

describe('P1-20 elements and attachments channels', () => {
  it('every channel of the contract has a handler', () => {
    const handlers = elementsHandlers({} as never, {} as never)
    expect(Object.keys(handlers).sort()).toEqual(Object.keys(elementsContract).sort())
  })

  it('add, list, rename, usage and delete match the contract', async () => {
    const { ipc } = setup()
    const data = new Uint8Array(pngBytes())
    const batch = (await ipc.call('elements:add', { kind: 'image', name: 'hero.png', data })) as {
      added: { id: string }[]
    }
    const id = batch.added[0]?.id ?? ''
    expect(await ipc.call('elements:list', { kind: 'image' })).toMatchObject([{ name: 'hero' }])
    expect(await ipc.call('elements:rename', { id, name: 'Hero' })).toMatchObject({ name: 'Hero' })
    expect(await ipc.call('elements:usage', { id })).toEqual({ count: 0 })
    expect(await ipc.call('elements:search', { query: 'her' })).toHaveLength(1)
    expect(await ipc.call('elements:delete', { id })).toMatchObject({ trashId: expect.any(String) })
  })

  it('attachments add, promote and discard match the contract', async () => {
    const { ipc } = setup()
    const data = new Uint8Array(pngBytes(8, 6))
    const input = { sessionId: SID, name: 'shot.png', data, source: 'paste' }
    const batch = (await ipc.call('attachments:add', input)) as { added: { id: string }[] }
    const attachmentId = batch.added[0]?.id ?? ''
    expect(await ipc.call('attachments:promote', { sessionId: SID, attachmentId })).toMatchObject({
      kind: 'image',
    })
    expect(await ipc.call('attachments:discard', { sessionId: SID, attachmentId })).toBeUndefined()
  })
})

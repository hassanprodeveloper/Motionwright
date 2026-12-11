import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { OutputKind } from '@shared/outputs'
import { createTrash } from '../assets/trash/store'
import { SID, makeKit } from '../assets/test-kit'
import type { Kit } from '../assets/test-kit'
import { createOutputService } from './service'
import { createOutputStore } from './store'

let kit: Kit
beforeEach(async () => {
  kit = await makeKit()
})
afterEach(() => kit.cleanup())

describe('AC-7 gallery thumbnails: only videos ask the thumbnailer', () => {
  it('asks once for a video version, never for an image or audio', async () => {
    const trash = createTrash(kit)
    const store = createOutputStore({ ...kit, trash })
    const calls: [string, string][] = []
    const service = createOutputService({
      store,
      trash,
      sessionTitles: async () => new Map([[SID, 'Channel refresh']]),
      isBusy: () => false,
      markRemoved: async () => undefined,
      thumbnailer: async (video, target) => {
        calls.push([video, target])
        return true
      },
      restoreKit: async () => undefined,
      dialog: async () => undefined,
      folder: async () => undefined,
      changed: () => undefined,
    })
    const make = async (kind: OutputKind, file: string) => {
      kit.tick(1000)
      const files = [await kit.source(file)]
      return store.create({ sessionId: SID, kind, title: file, files })
    }
    const video = await make('video', 'clip.mp4')
    await make('image', 'still.png')
    await make('audio', 'voice.wav')
    await service.list({})
    const dir = join(kit.dataDir, 'sessions', SID, 'outputs', video.id, 'v1')
    expect(calls).toEqual([[join(dir, 'clip.mp4'), join(dir, 'thumb.jpg')]])
  })
})

import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { ElementKind } from '@shared/elements'
import { createTrash } from '../assets/trash/store'
import { SID, makeKit, pngBytes } from '../assets/test-kit'
import type { Kit } from '../assets/test-kit'
import { createOutputStore } from '../outputs/store'
import { createElementService } from './service'
import { createElementStore } from './store'

let kit: Kit
beforeEach(async () => {
  kit = await makeKit()
})
afterEach(() => kit.cleanup())

function setup(picked: string[] = [], mentioned: string[] = []) {
  const trash = createTrash(kit)
  const store = createElementStore({ ...kit, trash })
  const outputs = createOutputStore({ ...kit, trash })
  const service = createElementService({
    store,
    packs: {
      list: async () => [
        {
          id: 'pack-arlo',
          kind: 'voice' as const,
          name: 'Arlo',
          file: 'tools:voice-pack/arlo.wav',
          source: 'pack' as const,
          seconds: 2.5,
          tags: [],
          createdAt: '2026-12-01T00:00:00.000Z',
        },
      ],
      path: async () => join(kit.srcDir, 'arlo.wav'),
      url: (id) => `app-media://voice-sample/${id.slice(5)}`,
    },
    outputs,
    pickFiles: async () => picked,
    probe: async () => ({ seconds: 30, hasAudio: true, hasVideo: false }),
    mentionedIds: async () => mentioned,
    writeTemp: async (name, data) => {
      const path = join(kit.srcDir, `tmp-${name}`)
      await writeFile(path, data)
      return path
    },
    changed: () => undefined,
  })
  return { service, outputs, store }
}

describe('AC-17 import from the file dialog adds elements', () => {
  it('adds every accepted file with a name from its file name and an app-media url', async () => {
    const a = await kit.source('Hero shot.png', pngBytes())
    const { service } = setup([a])
    const batch = await service.import('image')
    expect(batch.rejected).toEqual([])
    expect(batch.added).toMatchObject([{ kind: 'image', name: 'Hero shot', source: 'upload' }])
    expect(batch.added[0]?.url).toMatch(/^app-media:\/\/element\//)
    expect(await service.list('image')).toHaveLength(1)
  })

  it('cancel adds nothing', async () => {
    expect(await setup([]).service.import('image')).toEqual({ added: [], rejected: [] })
  })
})

describe('AC-18 refusals come back in rejected, never as an error', () => {
  it('keeps good files and explains the bad one', async () => {
    const good = await kit.source('a.png', pngBytes())
    const bad = await kit.source('notes.txt', 'hello')
    const batch = await setup([good, bad]).service.import('image')
    expect(batch.added).toHaveLength(1)
    expect(batch.rejected).toEqual([{ name: 'notes.txt', reason: expect.any(String) }])
  })

  it('dropped bytes go through the same checks', async () => {
    const batch = await setup().service.add('image', 'paste.png', new Uint8Array(pngBytes()))
    expect(batch.added).toHaveLength(1)
  })
})

describe('AC-22 usage counts the sent messages that mention an element', () => {
  it('counts each mention once', async () => {
    const a = await kit.source('a.png', pngBytes())
    const first = await setup([a]).service.import('image')
    const id = first.added[0]?.id ?? ''
    const { service } = setup([], [id, 'other', id])
    expect(await service.usage(id)).toEqual({ count: 2 })
  })
})

describe('AC-24 pinning an output version makes it an element', () => {
  async function output(kind: 'image' | 'pdf' | 'audio', file: string) {
    const s = setup()
    const o = await s.outputs.create({
      sessionId: SID,
      kind,
      title: 'Launch thumb',
      files: [await kit.source(file, pngBytes())],
    })
    return { ...s, ref: { sessionId: SID, outputId: o.id } }
  }

  it('copies the main file with source "output" and the output title as name', async () => {
    const { service, ref } = await output('image', 'thumb.png')
    const el = await service.pinOutput(ref, 'image')
    expect(el).toMatchObject({ kind: 'image', name: 'Launch thumb', source: 'output' })
  })

  it('refuses a pdf and a kind that does not fit', async () => {
    const pdf = await output('pdf', 'doc.pdf')
    await expect(pdf.service.pinOutput(pdf.ref, 'image')).rejects.toThrow(/cannot be pinned/i)
    const audio = await output('audio', 'v.wav')
    const wrong: ElementKind = 'font'
    await expect(audio.service.pinOutput(audio.ref, wrong)).rejects.toThrow(/voice or music/i)
  })
})

describe('AC-51 voice-pack samples are read-only voice elements', () => {
  it('voice lists include pack voices with url, file size and length; image lists do not', async () => {
    await kit.source('arlo.wav', Buffer.alloc(1000))
    const { service } = setup()
    expect(await service.list('voice')).toMatchObject([
      {
        id: 'pack-arlo',
        source: 'pack',
        url: 'app-media://voice-sample/arlo',
        bytes: 1000,
        seconds: 2.5,
      },
    ])
    expect(await service.list('image')).toEqual([])
  })

  it('rename, tags and delete of a pack voice are refused', async () => {
    const { service } = setup()
    await expect(service.rename('pack-arlo', 'X')).rejects.toThrow(/voice pack/i)
    await expect(service.setTags('pack-arlo', ['a'])).rejects.toThrow(/voice pack/i)
    await expect(service.delete('pack-arlo')).rejects.toThrow(/voice pack/i)
  })
})

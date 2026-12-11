import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { ATTACH_LIMITS } from '@shared/attachments'
import { createElementStore } from '../../elements/store'
import { createTrash } from '../trash/store'
import { SID, exists, makeKit, pngBytes } from '../test-kit'
import type { Kit } from '../test-kit'
import { createAttachmentService } from './service'
import { createAttachmentStore } from './store'
import type { ImageTools } from './store'

let kit: Kit
beforeEach(async () => {
  kit = await makeKit()
})
afterEach(() => kit.cleanup())

const images: ImageTools = {
  thumbnail: () => Buffer.from('thumb'),
  fit: (data, mime) => ({ mime, data: data.subarray(0, 8) }),
}

function setup(sent = new Set<string>(), picked: string[] = []) {
  const store = createAttachmentStore({ ...kit, images })
  const elements = createElementStore({ ...kit, trash: createTrash(kit) })
  const service = createAttachmentService({
    store,
    images,
    elements,
    isSent: async (_sid, id) => sent.has(id),
    pickFiles: async () => picked,
    viewOf: async (id) => {
      const e = await elements.get(id)
      if (!e) throw new Error('missing')
      return { ...e, url: `app-media://element/${id}/x`, bytes: 1 }
    },
  })
  return { service, store, elements }
}
const png = () => new Uint8Array(pngBytes(40, 30))

describe('AC-27 staged images live in the session folder, checked by their bytes', () => {
  it('writes <id>.png, a thumbnail and the record under sessions/<sid>/attachments', async () => {
    const { service, store } = setup()
    const { added, rejected } = await service.add(SID, 'shot.png', png(), 'paste')
    expect(rejected).toEqual([])
    const ref = added[0]
    expect(ref).toMatchObject({
      name: 'shot.png',
      mime: 'image/png',
      width: 40,
      height: 30,
      source: 'paste',
    })
    expect(ref?.file).toMatch(/^attachments\/.+\.png$/)
    expect(store.pathOf(SID, ref ?? { file: '' })).toBe(
      join(kit.dataDir, 'sessions', SID, ref?.file ?? ''),
    )
    expect(await exists(join(kit.dataDir, 'sessions', SID, ref?.thumb ?? 'none'))).toBe(true)
  })

  it('refuses a PDF and a non-image with a plain reason', async () => {
    const { service } = setup()
    const pdf = await service.add(SID, 'doc.pdf', new TextEncoder().encode('%PDF-1.7'), 'drop')
    expect(pdf.rejected[0]?.reason).toMatch(/is a PDF/)
    const txt = await service.add(SID, 'a.png', new TextEncoder().encode('hello'), 'drop')
    expect(txt.rejected[0]?.reason).toMatch(/not a supported image/)
  })
})

describe('AC-28 sending resolves staged ids in order, with plain refusals', () => {
  it('keeps order and refuses repeats, too many and gone ids', async () => {
    const { service } = setup()
    const ids: string[] = []
    for (let i = 0; i < ATTACH_LIMITS.maxCount + 1; i++)
      ids.push((await service.add(SID, `${String(i)}.png`, png(), 'paste')).added[0]?.id ?? '')
    const two = [ids[1] ?? '', ids[0] ?? '']
    expect((await service.resolve(SID, two)).map((r) => r.id)).toEqual(two)
    await expect(service.resolve(SID, [ids[0] ?? '', ids[0] ?? ''])).rejects.toThrow(/twice/)
    await expect(service.resolve(SID, ids)).rejects.toThrow(/at most 5/i)
    await expect(service.resolve(SID, ['99999999-9999-4999-8999-999999999999'])).rejects.toThrow(
      /no longer available/,
    )
  })
})

describe('AC-29 discard removes an unsent image only', () => {
  it('removes a staged image; a sent one stays', async () => {
    const { service, store } = setup()
    const a = (await service.add(SID, 'a.png', png(), 'paste')).added[0]?.id ?? ''
    expect(await service.discard(SID, a)).toBe(true)
    expect(await store.get(SID, a)).toBeUndefined()
    const sent = setup(new Set(['x']))
    const b = (await sent.service.add(SID, 'b.png', png(), 'paste')).added[0]?.id ?? ''
    expect(await setup(new Set([b])).service.discard(SID, b)).toBe(false)
  })
})

describe('AC-30 an attachment can be saved to the library', () => {
  it('promote copies it as an image element with the given or file name', async () => {
    const { service } = setup()
    const a = (await service.add(SID, 'hero.png', png(), 'paste')).added[0]?.id ?? ''
    expect(await service.promote(SID, a)).toMatchObject({
      kind: 'image',
      name: 'hero.png',
      source: 'upload',
    })
    expect((await service.promote(SID, a, 'Hero')).name).toBe('Hero')
  })
})

describe('AC-31 elements can be attached to a message', () => {
  it('copies an image element in with source "library"; a voice is rejected', async () => {
    const { service, elements } = setup()
    const img = await elements.add({
      kind: 'image',
      name: 'Hero',
      from: await kit.source('h.png', pngBytes()),
      source: 'upload',
    })
    const voice = await elements.add({
      kind: 'voice',
      name: 'Me',
      from: await kit.source('v.wav'),
      source: 'upload',
    })
    const batch = await service.fromElements(SID, [img.id, voice.id])
    expect(batch.added).toMatchObject([{ name: 'Hero', source: 'library', libraryId: img.id }])
    expect(batch.rejected).toEqual([{ name: 'Me', reason: expect.stringMatching(/only images/i) }])
  })
})

describe('AC-32 the engine gets scaled copies of the images', () => {
  it('an image within the model limits goes as is, base64, in order', async () => {
    const { service } = setup()
    const refs = (await service.add(SID, 'a.png', png(), 'paste')).added
    const out = await service.modelImages(SID, refs)
    expect(out).toEqual([{ mime: 'image/png', base64: pngBytes(40, 30).toString('base64') }])
  })
})

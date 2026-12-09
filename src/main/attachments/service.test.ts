import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { ATTACH_LIMITS } from '@shared/attachments'
import { fakeImages } from './fake-images'
import { gif, png } from './fixtures'
import { createAttachmentService } from './service'
import { createAttachmentStore } from './store'

const GEN = '11111111-1111-4111-8111-111111111111'
let root: string
let picked: string[]
const sent = new Set<string>()

const make = (media?: Parameters<typeof createAttachmentService>[0]['media']) => {
  const images = fakeImages()
  return createAttachmentService({
    store: createAttachmentStore({ folderOf: (id) => join(root, id), images }),
    images,
    isSent: async (_g, a) => sent.has(a),
    pickFiles: async () => picked,
    media,
  })
}
beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'mw-svc-'))
  picked = []
  sent.clear()
})
afterEach(() => rm(root, { recursive: true, force: true }))

describe('attachment service', () => {
  it('adds pasted bytes and reports a refusal with its reason', async () => {
    const s = make()
    const ok = await s.add(GEN, 'a.png', png(5, 5), 'paste')
    expect(ok.added).toHaveLength(1)
    const bad = await s.add(GEN, 'a.mov', Buffer.from('....ftypqt'), 'drop')
    expect(bad.added).toEqual([])
    expect(bad.rejected[0]?.reason).toMatch(/not a supported image/)
  })
  it('picks files from the dialog, skipping what is too large without reading it', async () => {
    await writeFile(join(root, 'ok.png'), png(3, 3))
    await writeFile(join(root, 'big.png'), Buffer.alloc(ATTACH_LIMITS.maxBytes + 1))
    picked = [join(root, 'ok.png'), join(root, 'big.png'), join(root, 'gone.png')]
    const r = await make().pick(GEN)
    expect(r.added.map((a) => a.name)).toEqual(['ok.png'])
    expect(r.rejected.map((x) => x.name)).toEqual(['big.png', 'gone.png'])
    expect(r.added[0]?.source).toBe('upload')
  })
  it('copies library images in and remembers where they came from', async () => {
    const LIB = '4f2b8a1e-9c4d-4e7a-8b1f-0a2c4d6e8f10'
    const s = make({
      read: async (m) => (m === LIB ? { name: 'Hero', data: gif(8, 8) } : undefined),
    })
    const r = await s.fromLibrary(GEN, [LIB, '5f2b8a1e-9c4d-4e7a-8b1f-0a2c4d6e8f10'])
    expect(r.added[0]).toMatchObject({ name: 'Hero', source: 'library', libraryId: LIB })
    expect(r.rejected[0]?.reason).toMatch(/no longer in the library/)
  })
  it('resolves staged ids in order and refuses missing, repeated and too many', async () => {
    const s = make()
    const refs = [
      ...(await s.add(GEN, '1.png', png(2, 2), 'paste')).added,
      ...(await s.add(GEN, '2.png', png(3, 3), 'paste')).added,
    ]
    const [a, b] = refs
    if (!a || !b) throw new Error('setup')
    expect((await s.resolve(GEN, [b.id, a.id])).map((r) => r.name)).toEqual(['2.png', '1.png'])
    await expect(s.resolve(GEN, [a.id, a.id])).rejects.toThrow(/twice/)
    await expect(s.resolve(GEN, ['3f2b8a1e-9c4d-4e7a-8b1f-0a2c4d6e8f10'])).rejects.toThrow(
      /no longer available/,
    )
    const six = Array.from(
      { length: 6 },
      (_, i) => `3f2b8a1e-9c4d-4e7a-8b1f-0a2c4d6e8f1${String(i)}`,
    )
    await expect(s.resolve(GEN, six)).rejects.toThrow(/at most 5/)
  })
  it('discards only attachments that were not sent', async () => {
    const s = make()
    const [a] = (await s.add(GEN, '1.png', png(2, 2), 'paste')).added
    if (!a) throw new Error('setup')
    sent.add(a.id)
    expect(await s.discard(GEN, a.id)).toBe(false)
    sent.clear()
    expect(await s.discard(GEN, a.id)).toBe(true)
  })
})

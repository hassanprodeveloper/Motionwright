import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { ATTACH_LIMITS, AttachmentRef } from '@shared/attachments'
import { fakeImages } from './fake-images'
import { gif, png } from './fixtures'
import { createAttachmentStore } from './store'

let root: string
const GEN = '11111111-1111-4111-8111-111111111111'
const make = (canDecode = true) =>
  createAttachmentStore({ folderOf: (id) => join(root, id), images: fakeImages(canDecode) })

beforeEach(async () => (root = await mkdtemp(join(tmpdir(), 'mw-att-'))))
afterEach(() => rm(root, { recursive: true, force: true }))

describe('attachment store', () => {
  it('saves original, thumbnail and metadata and returns a valid ref', async () => {
    const data = png(40, 30)
    const r = await make().add(GEN, { name: 'My Logo.png', data, source: 'paste' })
    if (!r.ok) throw new Error(r.reason)
    expect(AttachmentRef.safeParse(r.ref).success).toBe(true)
    expect(r.ref).toMatchObject({ name: 'My Logo.png', mime: 'image/png', width: 40, height: 30 })
    expect(r.ref.bytes).toBe(data.length)
    expect(r.ref.file).toBe(`attachments/${r.ref.id}.png`)
    expect(r.ref.thumb).toBe(`attachments/${r.ref.id}.thumb.jpg`)
    expect(await readFile(join(root, GEN, r.ref.file))).toEqual(data)
    expect((await make().get(GEN, r.ref.id))?.sha256).toBe(r.ref.sha256)
  })
  it('names a nameless paste and strips folders from names', async () => {
    const a = await make().add(GEN, { name: '', data: png(2, 2), source: 'paste' })
    const b = await make().add(GEN, {
      name: '/etc/passwd/../x.png',
      data: png(2, 2),
      source: 'drop',
    })
    expect(a.ok && a.ref.name).toBe('Pasted image.png')
    expect(b.ok && b.ref.name).toBe('x.png')
  })
  it('refuses other types whatever the name says', async () => {
    const r = await make().add(GEN, {
      name: 'a.png',
      data: Buffer.from('%PDF-1.4'),
      source: 'drop',
    })
    expect(r).toEqual({ ok: false, reason: expect.stringContaining('png, jpeg, webp or gif') })
  })
  it('names the PDF case plainly', async () => {
    const r = await make().add(GEN, {
      name: 'x.pdf',
      data: Buffer.from('%PDF-1.4'),
      source: 'drop',
    })
    expect(!r.ok && r.reason).toMatch(/PDF/)
  })
  it('refuses files over the limit', async () => {
    const big = Buffer.concat([png(2, 2), Buffer.alloc(ATTACH_LIMITS.maxBytes)])
    const r = await make().add(GEN, { name: 'big.png', data: big, source: 'upload' })
    expect(!r.ok && r.reason).toMatch(/10 MB/)
  })
  it('refuses an image the model cannot take and main cannot scale', async () => {
    const r = await make(false).add(GEN, {
      name: 'huge.gif',
      data: Buffer.concat([gif(100, 100), Buffer.alloc(ATTACH_LIMITS.modelBytes + 1)]),
      source: 'upload',
    })
    expect(!r.ok && r.reason).toMatch(/too large/i)
  })
  it('keeps no thumbnail when the codec cannot decode, and still accepts a small image', async () => {
    const r = await make(false).add(GEN, { name: 'a.gif', data: gif(10, 10), source: 'upload' })
    expect(r.ok && r.ref.thumb).toBeUndefined()
  })
  it('lists and discards only unsent attachments', async () => {
    const s = make()
    const r = await s.add(GEN, { name: 'a.png', data: png(2, 2), source: 'paste' })
    if (!r.ok) throw new Error(r.reason)
    expect(await s.list(GEN)).toHaveLength(1)
    expect(await s.discard(GEN, r.ref.id, async () => true)).toBe(false)
    expect(await s.list(GEN)).toHaveLength(1)
    expect(await s.discard(GEN, r.ref.id, async () => false)).toBe(true)
    expect(await readdir(join(root, GEN, 'attachments'))).toEqual([])
  })
  it('never lets an id leave the folder', async () => {
    expect(await make().get(GEN, '../../x')).toBeUndefined()
    expect(await make().discard(GEN, '../../x', async () => false)).toBe(false)
  })
})

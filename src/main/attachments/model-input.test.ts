import { mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { ATTACH_LIMITS } from '@shared/attachments'
import type { AttachmentRef } from '@shared/attachments'
import { fakeImages } from './fake-images'
import { loadModelImages } from './model-input'

const ref = (over: Partial<AttachmentRef>): AttachmentRef => ({
  id: '3f2b8a1e-9c4d-4e7a-8b1f-0a2c4d6e8f10',
  name: 'a.png',
  mime: 'image/png',
  bytes: 3,
  width: 10,
  height: 10,
  sha256: 'a'.repeat(64),
  file: 'a.png',
  source: 'paste',
  ...over,
})

describe('loadModelImages', () => {
  it('passes an image within limits through byte for byte', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'mw-mi-'))
    await writeFile(join(dir, 'a.png'), 'abc')
    const out = await loadModelImages(fakeImages(), (r) => join(dir, r.file), [ref({})])
    expect(out).toEqual([{ mime: 'image/png', base64: Buffer.from('abc').toString('base64') }])
  })
  it('scales a too large image for the model only', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'mw-mi-'))
    await writeFile(join(dir, 'a.png'), Buffer.alloc(ATTACH_LIMITS.modelBytes + 1))
    const out = await loadModelImages(fakeImages(), (r) => join(dir, r.file), [ref({})])
    expect(out[0]).toEqual({
      mime: 'image/jpeg',
      base64: Buffer.from('fit-bytes').toString('base64'),
    })
  })
  it('scales an image wider than the API allows', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'mw-mi-'))
    await writeFile(join(dir, 'a.png'), 'abc')
    const out = await loadModelImages(fakeImages(), (r) => join(dir, r.file), [
      ref({ width: ATTACH_LIMITS.maxSide + 1 }),
    ])
    expect(out[0]?.mime).toBe('image/jpeg')
  })
  it('says why when it cannot, and when the file is gone', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'mw-mi-'))
    await writeFile(join(dir, 'a.png'), Buffer.alloc(ATTACH_LIMITS.modelBytes + 1))
    await expect(
      loadModelImages(fakeImages(false), (r) => join(dir, r.file), [ref({})]),
    ).rejects.toThrow(/too large/)
    await expect(
      loadModelImages(fakeImages(), (r) => join(dir, r.file), [ref({ file: 'gone.png' })]),
    ).rejects.toThrow(/no longer on disk/)
  })
})

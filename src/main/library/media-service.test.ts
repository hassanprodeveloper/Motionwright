import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { ATTACH_LIMITS } from '@shared/attachments'
import { fakeImages } from '../attachments/fake-images'
import { png } from '../attachments/fixtures'
import { createMediaService } from './media-service'
import { createMediaStore } from './media-store'

let base: string
let picked: string[]
let used: string[]
const make = () =>
  createMediaService({
    store: createMediaStore({
      root: join(base, 'l'),
      trashRoot: join(base, 't'),
      images: fakeImages(),
    }),
    pickFiles: async () => picked,
    libraryIdsInUse: async () => used,
  })
beforeEach(async () => {
  base = await mkdtemp(join(tmpdir(), 'mw-msvc-'))
  picked = []
  used = []
})
afterEach(() => rm(base, { recursive: true, force: true }))

describe('media service', () => {
  it('imports picked files, reporting each refusal with its name', async () => {
    await writeFile(join(base, 'ok.png'), png(3, 3))
    await writeFile(join(base, 'doc.pdf'), '%PDF-1.4')
    await writeFile(join(base, 'big.png'), Buffer.alloc(ATTACH_LIMITS.maxBytes + 1))
    picked = [
      join(base, 'ok.png'),
      join(base, 'doc.pdf'),
      join(base, 'big.png'),
      join(base, 'gone.png'),
    ]
    const r = await make().import()
    expect(r.added.map((e) => e.name)).toEqual(['ok'])
    expect(r.rejected.map((x) => x.name)).toEqual(['doc.pdf', 'big.png', 'gone.png'])
    expect(r.rejected[0]?.reason).toMatch(/PDF/)
  })
  it('adds pasted bytes', async () => {
    const r = await make().add('Pasted image.png', png(5, 5))
    expect(r.added).toHaveLength(1)
  })
  it('counts how many chat messages used an image', async () => {
    const s = make()
    const [e] = (await s.add('a.png', png(2, 2))).added
    used = [e?.id ?? '', e?.id ?? '', 'other']
    expect(await s.usage(e?.id ?? '')).toEqual({ count: 2 })
  })
})

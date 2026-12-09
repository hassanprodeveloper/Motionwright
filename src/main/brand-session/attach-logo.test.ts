import { mkdtemp, rm } from 'node:fs/promises'
import { readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { AttachmentRef } from '@shared/attachments'
import { createLogoFromAttachments } from './attach-logo'
import { createBrandSessionStore } from './store'
import type { BrandSessionStore } from './store'

const PNG = readFileSync(new URL('./fixtures/logo.png', import.meta.url))
let base: string
let store: BrandSessionStore
let id: string
beforeEach(async () => {
  base = await mkdtemp(join(tmpdir(), 'mw-al-'))
  store = createBrandSessionStore({ root: join(base, 's'), trashRoot: join(base, 't') })
  id = (await store.create({ kitId: null })).id
})
afterEach(() => rm(base, { recursive: true, force: true }))
const ref = { id: 'a', name: 'logo.png' } as AttachmentRef

describe('logo from chat images', () => {
  it('stores the image as the logo candidate and keeps its raster for analyze_logo', async () => {
    const run = createLogoFromAttachments({
      store,
      read: () => Promise.resolve(PNG),
      toPng: () => undefined,
    })
    await run(id, [ref])
    const [c] = await store.candidates(id)
    expect(c).toMatchObject({ kind: 'upload' })
    expect((await store.readDraft(id)).logo).toBe(c?.id)
    expect(await store.latestRaster(id)).toBeDefined()
  })
  it('ignores an image that is not a logo type', async () => {
    const run = createLogoFromAttachments({
      store,
      read: () => Promise.resolve(Buffer.from('GIF89a....')),
      toPng: () => undefined,
    })
    await run(id, [ref])
    expect(await store.candidates(id)).toEqual([])
  })
})

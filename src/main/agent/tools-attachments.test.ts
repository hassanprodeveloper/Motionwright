import { mkdir, mkdtemp, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { fakeImages } from '../attachments/fake-images'
import { png } from '../attachments/fixtures'
import { createAttachmentService } from '../attachments/service'
import { createAttachmentStore } from '../attachments/store'
import { createAttachmentTools } from './tools-attachments'

const GEN = '11111111-1111-4111-8111-111111111111'
let root: string
let tools: ReturnType<typeof createAttachmentTools>
let add: (name: string, w?: number) => Promise<string>

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'mw-att-tools-'))
  const images = fakeImages()
  const service = createAttachmentService({
    store: createAttachmentStore({ folderOf: (id) => join(root, id), images }),
    images,
    isSent: async () => false,
    pickFiles: async () => [],
  })
  add = async (name, w = 8) => {
    const r = await service.add(GEN, name, png(w, 6), 'paste')
    if (!r.added[0]) throw new Error('setup')
    return r.added[0].id
  }
  tools = createAttachmentTools({
    compositionDir: join(root, GEN, 'composition'),
    attachments: {
      list: () => service.list(GEN),
      get: (id) => service.get(GEN, id),
      pathOf: (r) => service.pathOf(GEN, r),
    },
  })
})
afterEach(() => rm(root, { recursive: true, force: true }))

describe('list_attachments', () => {
  it('says there are none', async () => {
    expect(await tools.list()).toMatchObject({
      ok: true,
      message: expect.stringContaining('No images'),
    })
  })
  it('lists id, name and size', async () => {
    const id = await add('Logo.png', 40)
    const r = await tools.list()
    expect(r.ok && r.message).toContain(id)
    expect(r.ok && r.message).toContain('Logo.png')
    expect(r.ok && r.message).toContain('40x6')
  })
})

describe('use_attachment', () => {
  it('copies the image into composition/assets under a safe name and returns the relative path and size', async () => {
    const id = await add('My Logo (final).png', 40)
    const r = await tools.use({ id })
    expect(r.ok && r.message).toContain('assets/my-logo-final.png')
    expect(r.ok && r.message).toContain('40x6')
    expect(await readFile(join(root, GEN, 'composition', 'assets', 'my-logo-final.png'))).toEqual(
      png(40, 6),
    )
  })
  it('honours a requested name, forces the extension of the real type and never leaves the folder', async () => {
    const id = await add('x.png')
    const r = await tools.use({ id, name: '../../evil.html' })
    expect(r.ok && r.message).toContain('assets/evil.png')
    expect(await readdir(join(root, GEN, 'composition', 'assets'))).toEqual(['evil.png'])
  })
  it('reuses the same file for the same image and numbers a different image with the same name', async () => {
    const a = await add('hero.png', 10)
    const b = await add('hero.png', 12)
    const first = await tools.use({ id: a })
    const again = await tools.use({ id: a })
    const second = await tools.use({ id: b })
    expect(first.ok && first.message).toContain('assets/hero.png')
    expect(again.ok && again.message).toContain('assets/hero.png')
    expect(second.ok && second.message).toContain('assets/hero-2.png')
  })
  it('refuses an unknown id with a plain error', async () => {
    await mkdir(join(root, GEN), { recursive: true })
    expect(await tools.use({ id: '3f2b8a1e-9c4d-4e7a-8b1f-0a2c4d6e8f10' })).toEqual({
      ok: false,
      error: expect.stringContaining('No attached image with that id'),
    })
  })
})

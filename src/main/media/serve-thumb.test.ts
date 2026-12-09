import { mkdir, mkdtemp, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { serveMedia } from './serve'

const GEN = '3f2b8a1e-9c4d-4e7a-8b1f-0a2c4d6e8f10'
let root: string
let outside: string

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'mw-thumb-media-'))
  const dir = join(root, GEN, 'versions', 'v1')
  await mkdir(dir, { recursive: true })
  await writeFile(join(dir, 'thumb.jpg'), 'jpegbytes')
  await writeFile(join(dir, 'draft.mp4'), '0123456789')
  await writeFile(join(dir, 'pic.gif'), 'gif')
  await writeFile(join(root, GEN, 'cover.jpg'), 'not under versions')
  outside = join(await mkdtemp(join(tmpdir(), 'mw-thumb-secret-')), 'loot.jpg')
  await writeFile(outside, 'loot')
})

const get = (path: string) => serveMedia(root, new Request(`app-media://${GEN}/${path}`))

describe('serveMedia thumbnails', () => {
  it('serves a version thumbnail as image/jpeg', async () => {
    const r = await get('versions/v1/thumb.jpg')
    expect(r.status).toBe(200)
    expect(r.headers.get('content-type')).toBe('image/jpeg')
    expect(await r.text()).toBe('jpegbytes')
  })

  it('still serves videos as video/mp4', async () => {
    expect((await get('versions/v1/draft.mp4')).headers.get('content-type')).toBe('video/mp4')
  })

  it.each([
    'cover.jpg',
    'versions/../cover.jpg',
    'versions/v1/%2e%2e/%2e%2e/cover.jpg',
    'versions/v1/pic.gif',
    'versions/v1/missing.jpg',
  ])('answers 404 for %s', async (path) => {
    expect((await get(path)).status).toBe(404)
  })

  it('does not follow a symlinked jpg out of the versions folder', async () => {
    await symlink(outside, join(root, GEN, 'versions', 'v1', 'link.jpg'))
    expect((await get('versions/v1/link.jpg')).status).toBe(404)
  })
})

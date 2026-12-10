import { mkdir, mkdtemp, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { serveMedia } from './serve'

const GEN = '3f2b8a1e-9c4d-4e7a-8b1f-0a2c4d6e8f10'
const MEDIA = '4f2b8a1e-9c4d-4e7a-8b1f-0a2c4d6e8f10'
let gens: string
let libs: string

beforeEach(async () => {
  gens = await mkdtemp(join(tmpdir(), 'mw-g-'))
  libs = await mkdtemp(join(tmpdir(), 'mw-l-'))
  await mkdir(join(gens, GEN, 'attachments'), { recursive: true })
  await mkdir(join(gens, GEN, 'composition'), { recursive: true })
  await writeFile(join(gens, GEN, 'attachments', 'a.png'), 'png-bytes')
  await writeFile(join(gens, GEN, 'attachments', 'b.webp'), 'webp')
  await writeFile(join(gens, GEN, 'attachments', 'c.thumb.jpg'), 'jpg')
  await writeFile(join(gens, GEN, 'attachments', 'a.json'), '{}')
  await writeFile(join(gens, GEN, 'composition', 'index.html'), '<p>secret</p>')
  await writeFile(join(gens, GEN, 'chat.ndjson'), 'secret')
  await mkdir(join(libs, 'media', MEDIA), { recursive: true })
  await writeFile(join(libs, 'media', MEDIA, 'image.gif'), 'gif')
  await writeFile(join(libs, 'media', MEDIA, 'song.mp3'), 'mp3')
  await writeFile(join(libs, 'media', 'index.json'), '{}')
  const outside = await mkdtemp(join(tmpdir(), 'mw-o-'))
  await writeFile(join(outside, 'loot.png'), 'loot')
  await symlink(join(outside, 'loot.png'), join(gens, GEN, 'attachments', 'link.png'))
})

const get = (url: string) => serveMedia(gens, new Request(url), libs)

describe('serveMedia attachments of a brand kit session', () => {
  it('serves an image sent in a brand chat from the session folder, and nothing else there', async () => {
    const sessions = await mkdtemp(join(tmpdir(), 'mw-s-'))
    await mkdir(join(sessions, GEN, 'attachments'), { recursive: true })
    await writeFile(join(sessions, GEN, 'attachments', 'a.png'), 'logo-bytes')
    await writeFile(join(sessions, GEN, 'chat.ndjson'), 'secret')
    const r = await serveMedia(
      join(gens, 'none'),
      new Request(`app-media://${GEN}/attachments/a.png`),
      libs,
      undefined,
      sessions,
    )
    expect(r.status).toBe(200)
    expect(await r.text()).toBe('logo-bytes')
    const other = await serveMedia(
      join(gens, 'none'),
      new Request(`app-media://${GEN}/attachments/chat.ndjson`),
      libs,
      undefined,
      sessions,
    )
    expect(other.status).toBe(404)
  })
})

describe('serveMedia attachments', () => {
  it('serves a generation attachment and its thumbnail with image types', async () => {
    const a = await get(`app-media://${GEN}/attachments/a.png`)
    expect(a.status).toBe(200)
    expect(a.headers.get('content-type')).toBe('image/png')
    expect(await a.text()).toBe('png-bytes')
    expect((await get(`app-media://${GEN}/attachments/b.webp`)).headers.get('content-type')).toBe(
      'image/webp',
    )
    expect((await get(`app-media://${GEN}/attachments/c.thumb.jpg`)).status).toBe(200)
  })
  it('serves only image files from that folder', async () => {
    for (const path of [
      `${GEN}/attachments/a.json`,
      `${GEN}/attachments/link.png`,
      `${GEN}/attachments/%2e%2e/chat.ndjson`,
      `${GEN}/attachments/../composition/index.html`,
      `${GEN}/composition/index.html`,
      `${GEN}/chat.ndjson`,
      `${GEN}/attachments/missing.png`,
      `${GEN}/attachments/sub/a.png`,
    ])
      expect((await get(`app-media://${path}`)).status, path).toBe(404)
  })
  it('serves library media images and nothing else from that library', async () => {
    const r = await get(`app-media://library/media/${MEDIA}/image.gif`)
    expect(r.status).toBe(200)
    expect(r.headers.get('content-type')).toBe('image/gif')
    for (const file of [`${MEDIA}/song.mp3`, 'index.json', `${MEDIA}/missing.png`])
      expect((await get(`app-media://library/media/${file}`)).status, file).toBe(404)
  })
  it('does not serve images from the audio libraries', async () => {
    await mkdir(join(libs, 'voices', MEDIA), { recursive: true })
    await writeFile(join(libs, 'voices', MEDIA, 'x.png'), 'x')
    expect((await get(`app-media://library/voices/${MEDIA}/x.png`)).status).toBe(404)
  })
})

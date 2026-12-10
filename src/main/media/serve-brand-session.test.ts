import { mkdir, mkdtemp, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { serveMedia } from './serve'

const ID = '3f2b8a1e-9c4d-4e7a-8b1f-0a2c4d6e8f10'
const C = '11111111-2222-4333-8444-555555555555'
let sessions: string

beforeEach(async () => {
  sessions = await mkdtemp(join(tmpdir(), 'mw-bs-media-'))
  await mkdir(join(sessions, ID, 'candidates'), { recursive: true })
  await writeFile(join(sessions, ID, 'candidates', `${C}.png`), 'png-bytes')
  await writeFile(join(sessions, ID, 'candidates', `${C}.svg`), '<svg/>')
  await writeFile(join(sessions, ID, 'candidates', `${C}.woff2`), 'font-bytes')
  await writeFile(join(sessions, ID, 'candidates', `${C}.raster.png`), 'raster')
  await writeFile(join(sessions, ID, 'candidates', 'index.json'), '[]')
  await writeFile(join(sessions, ID, 'draft.json'), '{}')
  const outside = await mkdtemp(join(tmpdir(), 'mw-bs-out-'))
  await writeFile(join(outside, 'loot.png'), 'loot')
  await symlink(
    join(outside, 'loot.png'),
    join(sessions, ID, 'candidates', '22222222-2222-4333-8444-555555555555.png'),
  )
})

const get = (path: string) =>
  serveMedia(
    '/nowhere',
    new Request(`app-media://brand-session/${path}`),
    undefined,
    undefined,
    sessions,
  )

describe('serveMedia brand session candidates', () => {
  it('serves a candidate image and an svg as an image', async () => {
    const png = await get(`${ID}/${C}.png`)
    expect(png.status).toBe(200)
    expect(png.headers.get('content-type')).toBe('image/png')
    expect(await png.text()).toBe('png-bytes')
    expect((await get(`${ID}/${C}.svg`)).headers.get('content-type')).toBe('image/svg+xml')
  })
  it('serves an uploaded font with its type, open to the app window for the live sample', async () => {
    const font = await get(`${ID}/${C}.woff2`)
    expect(font.status).toBe(200)
    expect(font.headers.get('content-type')).toBe('font/woff2')
    expect(font.headers.get('access-control-allow-origin')).toBe('*')
    expect((await get(`${ID}/${C}.png`)).headers.get('access-control-allow-origin')).toBeNull()
  })
  it('refuses the index, the draft, the raster, other types, traversal, symlinks, bad ids and no root', async () => {
    expect((await get(`${ID}/index.json`)).status).toBe(404)
    expect((await get(`${ID}/draft.json`)).status).toBe(404)
    expect((await get(`${ID}/${C}.raster.png`)).status).toBe(404)
    expect((await get(`${ID}/..%2Fdraft.json`)).status).toBe(404)
    expect((await get(`${ID}/22222222-2222-4333-8444-555555555555.png`)).status).toBe(404)
    expect((await get(`not-an-id/a.png`)).status).toBe(404)
    const none = await serveMedia(
      '/nowhere',
      new Request(`app-media://brand-session/${ID}/${C}.png`),
    )
    expect(none.status).toBe(404)
  })
})

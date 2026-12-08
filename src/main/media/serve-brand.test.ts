import { mkdir, mkdtemp, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { serveMedia } from './serve'

const ID = '3f2b8a1e-9c4d-4e7a-8b1f-0a2c4d6e8f10'
let kits: string

beforeEach(async () => {
  kits = await mkdtemp(join(tmpdir(), 'mw-bk-'))
  await mkdir(join(kits, ID, 'assets'), { recursive: true })
  await writeFile(join(kits, ID, 'assets', 'logo.png'), 'png-bytes')
  await writeFile(join(kits, ID, 'assets', 'heading.woff2'), 'font-bytes')
  await writeFile(join(kits, ID, 'kit.json'), '{}')
  await writeFile(join(kits, ID, 'assets', 'notes.txt'), 'x')
  const outside = await mkdtemp(join(tmpdir(), 'mw-bo-'))
  await writeFile(join(outside, 'loot.png'), 'loot')
  await symlink(join(outside, 'loot.png'), join(kits, ID, 'assets', 'link.png'))
})

const get = (path: string) =>
  serveMedia('/nowhere', new Request(`app-media://brand/${path}`), undefined, kits)

describe('serveMedia brand assets', () => {
  it('serves a logo and a font with their types and lets the page load the font', async () => {
    const logo = await get(`${ID}/logo.png`)
    expect(logo.status).toBe(200)
    expect(logo.headers.get('content-type')).toBe('image/png')
    const font = await get(`${ID}/heading.woff2`)
    expect(font.headers.get('content-type')).toBe('font/woff2')
    expect(font.headers.get('access-control-allow-origin')).toBe('*')
    expect(await font.text()).toBe('font-bytes')
  })

  it('refuses kit.json, other types, traversal, symlinks, bad ids and an unconfigured root', async () => {
    expect((await get(`${ID}/kit.json`)).status).toBe(404)
    expect((await get(`${ID}/notes.txt`)).status).toBe(404)
    expect((await get(`${ID}/..%2Fkit.json`)).status).toBe(404)
    expect((await get(`${ID}/link.png`)).status).toBe(404)
    expect((await get(`not-an-id/logo.png`)).status).toBe(404)
    const none = await serveMedia('/nowhere', new Request(`app-media://brand/${ID}/logo.png`))
    expect(none.status).toBe(404)
  })
})

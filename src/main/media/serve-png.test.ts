import { mkdir, mkdtemp, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { serveMedia } from './serve'

const GEN = '3f2b8a1e-9c4d-4e7a-8b1f-0a2c4d6e8f10'
let root: string
let outside: string

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'mw-png-'))
  const dir = join(root, GEN, 'versions', 'v1')
  await mkdir(dir, { recursive: true })
  await writeFile(join(dir, 'slide-01.png'), 'pngbytes')
  await writeFile(join(dir, 'output.pdf'), '%PDF')
  await writeFile(join(root, GEN, 'cover.png'), 'not under versions')
  outside = join(await mkdtemp(join(tmpdir(), 'mw-png-secret-')), 'loot.png')
  await writeFile(outside, 'loot')
})

const get = (path: string, init?: RequestInit) =>
  serveMedia(root, new Request(`app-media://${GEN}/${path}`, init))

describe('serveMedia for PNG stills (ADR 0016 amendment)', () => {
  it('serves a slide as image/png with range support', async () => {
    const r = await get('versions/v1/slide-01.png')
    expect(r.status).toBe(200)
    expect(r.headers.get('content-type')).toBe('image/png')
    expect(await r.text()).toBe('pngbytes')
    const part = await get('versions/v1/slide-01.png', { headers: { range: 'bytes=0-2' } })
    expect(part.status).toBe(206)
    expect(await part.text()).toBe('png')
  })

  it('answers HEAD with no body and rejects other methods', async () => {
    const head = await get('versions/v1/slide-01.png', { method: 'HEAD' })
    expect(head.status).toBe(200)
    expect(await head.text()).toBe('')
    expect((await get('versions/v1/slide-01.png', { method: 'POST', body: 'x' })).status).toBe(405)
  })

  it('never serves a PDF to the renderer', async () => {
    expect((await get('versions/v1/output.pdf')).status).toBe(404)
  })

  it.each([
    'cover.png',
    'versions/v1/../../cover.png',
    'versions/v1/%2e%2e/%2e%2e/cover.png',
    'versions/..%2fcover.png',
    'versions/v1/missing.png',
  ])('answers 404 for %s', async (path) => {
    expect((await get(path)).status).toBe(404)
  })

  it('does not follow a symlink out of the versions folder', async () => {
    await symlink(outside, join(root, GEN, 'versions', 'v1', 'link.png'))
    expect((await get('versions/v1/link.png')).status).toBe(404)
  })
})

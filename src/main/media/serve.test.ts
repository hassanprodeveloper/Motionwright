import { mkdir, mkdtemp, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { parseRange, serveMedia } from './serve'

const GEN = '3f2b8a1e-9c4d-4e7a-8b1f-0a2c4d6e8f10'
let root: string
let secret: string

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'mw-media-'))
  const dir = join(root, GEN, 'versions', 'v1')
  await mkdir(dir, { recursive: true })
  await writeFile(join(dir, 'draft.mp4'), '0123456789')
  await writeFile(join(dir, 'notes.txt'), 'x')
  await writeFile(join(root, GEN, 'settings.json'), '{"secret":true}')
  secret = join(await mkdtemp(join(tmpdir(), 'mw-secret-')), 'loot.mp4')
  await writeFile(secret, 'loot')
})

const get = (path: string, init?: RequestInit, host = GEN) =>
  serveMedia(root, new Request(`app-media://${host}/${path}`, init))

describe('serveMedia and the trash', () => {
  it('cannot reach a trashed version, by any path', async () => {
    const trashed = join(root, GEN, '.trash', '2026-01-01T00-00-00-000Z', 'v2')
    await mkdir(trashed, { recursive: true })
    await writeFile(join(trashed, 'draft.mp4'), 'old')
    for (const path of [
      '.trash/2026-01-01T00-00-00-000Z/v2/draft.mp4',
      'versions/../.trash/2026-01-01T00-00-00-000Z/v2/draft.mp4',
      'versions/%2e%2e/.trash/2026-01-01T00-00-00-000Z/v2/draft.mp4',
    ])
      expect((await get(path)).status).toBe(404)
    expect((await get('versions/v2/draft.mp4')).status).toBe(404)
  })
})

describe('serveMedia', () => {
  it('serves a version video with its type and length', async () => {
    const r = await get('versions/v1/draft.mp4')
    expect(r.status).toBe(200)
    expect(r.headers.get('content-type')).toBe('video/mp4')
    expect(r.headers.get('accept-ranges')).toBe('bytes')
    expect(await r.text()).toBe('0123456789')
  })

  it('honours range requests so the player can seek', async () => {
    const r = await get('versions/v1/draft.mp4', { headers: { range: 'bytes=2-5' } })
    expect(r.status).toBe(206)
    expect(r.headers.get('content-range')).toBe('bytes 2-5/10')
    expect(await r.text()).toBe('2345')
    const open = await get('versions/v1/draft.mp4', { headers: { range: 'bytes=7-' } })
    expect(await open.text()).toBe('789')
  })

  it.each([
    'versions/v1/../../settings.json',
    'versions/v1/%2e%2e/%2e%2e/settings.json',
    'versions/..%2f..%2fsettings.json',
    'versions/v1/..%5c..%5csettings.json',
    'settings.json',
    '../settings.json',
    'versions/v1/notes.txt',
    'versions/v1/missing.mp4',
    'versions/v1',
    'versions//v1/draft.mp4',
  ])('answers 404 for %s', async (path) => {
    expect((await get(path)).status).toBe(404)
  })

  it('answers 404 for a host that is not a generation id', async () => {
    expect((await get('versions/v1/draft.mp4', undefined, '..')).status).toBe(404)
    expect((await get('versions/v1/draft.mp4', undefined, 'not-a-uuid')).status).toBe(404)
  })

  it('does not follow a symlink out of the versions folder', async () => {
    await symlink(secret, join(root, GEN, 'versions', 'v1', 'link.mp4'))
    expect((await get('versions/v1/link.mp4')).status).toBe(404)
    await symlink(join(secret, '..'), join(root, GEN, 'versions', 'v2'))
    expect((await get('versions/v2/loot.mp4')).status).toBe(404)
  })

  it('only allows GET and HEAD', async () => {
    expect((await get('versions/v1/draft.mp4', { method: 'POST', body: 'x' })).status).toBe(405)
  })

  it('answers 416 for a range past the end', async () => {
    expect((await get('versions/v1/draft.mp4', { headers: { range: 'bytes=50-60' } })).status).toBe(
      416,
    )
  })
})

describe('parseRange', () => {
  it('parses closed, open and suffix ranges', () => {
    expect(parseRange('bytes=0-3', 10)).toEqual({ start: 0, end: 3 })
    expect(parseRange('bytes=4-', 10)).toEqual({ start: 4, end: 9 })
    expect(parseRange('bytes=-3', 10)).toEqual({ start: 7, end: 9 })
    expect(parseRange('bytes=0-99', 10)).toEqual({ start: 0, end: 9 })
  })
  it('rejects nonsense', () => {
    expect(parseRange('bytes=5-2', 10)).toBeUndefined()
    expect(parseRange('lines=1-2', 10)).toBeUndefined()
    expect(parseRange('bytes=a-b', 10)).toBeUndefined()
  })
})

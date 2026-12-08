import { mkdir, mkdtemp, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { serveMedia } from './serve'

const ID = '3f2b8a1e-9c4d-4e7a-8b1f-0a2c4d6e8f10'
let gens: string
let libs: string

beforeEach(async () => {
  gens = await mkdtemp(join(tmpdir(), 'mw-g-'))
  libs = await mkdtemp(join(tmpdir(), 'mw-l-'))
  await mkdir(join(libs, 'voices', ID), { recursive: true })
  await writeFile(join(libs, 'voices', ID, 'a b.mp3'), '0123456789')
  await writeFile(join(libs, 'voices', ID, 'notes.txt'), 'x')
  await writeFile(join(libs, 'voices', 'index.json'), '{}')
  const outside = await mkdtemp(join(tmpdir(), 'mw-o-'))
  await writeFile(join(outside, 'loot.mp3'), 'loot')
  await symlink(join(outside, 'loot.mp3'), join(libs, 'voices', ID, 'link.mp3'))
})

const get = (path: string, init?: RequestInit) =>
  serveMedia(gens, new Request(`app-media://library/${path}`, init), libs)

describe('serveMedia library audio', () => {
  it('serves an audio file with its type', async () => {
    const r = await get(`voices/${ID}/a%20b.mp3`)
    expect(r.status).toBe(200)
    expect(r.headers.get('content-type')).toBe('audio/mpeg')
    expect(await r.text()).toBe('0123456789')
  })

  it('honours ranges', async () => {
    const r = await get(`voices/${ID}/a%20b.mp3`, { headers: { range: 'bytes=2-4' } })
    expect(r.status).toBe(206)
    expect(await r.text()).toBe('234')
  })

  it('refuses the index, other types, traversal, symlinks and unknown libraries', async () => {
    for (const path of [
      'voices/index.json',
      `voices/${ID}/notes.txt`,
      `voices/${ID}/../index.json`,
      `voices/${ID}/%2e%2e/index.json`,
      `voices/${ID}/link.mp3`,
      `other/${ID}/a%20b.mp3`,
      `voices/not-a-uuid/a%20b.mp3`,
      `voices/${ID}/missing.mp3`,
    ])
      expect((await get(path)).status).toBe(404)
  })

  it('stays 404 when no library root is configured', async () => {
    const r = await serveMedia(gens, new Request(`app-media://library/voices/${ID}/a%20b.mp3`))
    expect(r.status).toBe(404)
  })

  it('only answers GET and HEAD', async () => {
    expect((await get(`voices/${ID}/a%20b.mp3`, { method: 'POST' })).status).toBe(405)
  })
})

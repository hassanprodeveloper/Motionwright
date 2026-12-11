import { mkdir, mkdtemp, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { parseRange, serveMedia } from './serve'

const SID = '11111111-1111-4111-8111-111111111111'
const OID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
const EID = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee'
let data: string
let secret: string

beforeEach(async () => {
  data = await mkdtemp(join(tmpdir(), 'mw-media-'))
  const v1 = join(data, 'sessions', SID, 'outputs', OID, 'v1')
  await mkdir(v1, { recursive: true })
  await writeFile(join(v1, 'final.mp4'), '0123456789')
  await writeFile(join(v1, 'notes.txt'), 'x')
  await writeFile(join(data, 'sessions', SID, 'outputs', OID, 'output.json'), '{}')
  await mkdir(join(data, 'library', 'font', EID), { recursive: true })
  await writeFile(join(data, 'library', 'font', EID, 'brand.woff2'), 'font')
  await mkdir(join(data, 'sessions', SID, 'attachments'), { recursive: true })
  await writeFile(join(data, 'sessions', SID, 'attachments', 'a.png'), 'png')
  secret = join(await mkdtemp(join(tmpdir(), 'mw-secret-')), 'loot.mp4')
  await writeFile(secret, 'loot')
})

const out = (path: string) => `app-media://output/${SID}/${OID}/${path}`
const get = (url: string, init?: RequestInit) => serveMedia(data, new Request(url, init))

describe('serveMedia (ADR 0024 hosts)', () => {
  it('serves an output version file with its type, length and range support', async () => {
    const r = await get(out('v1/final.mp4'))
    expect([r.status, r.headers.get('content-type'), await r.text()]).toEqual([
      200,
      'video/mp4',
      '0123456789',
    ])
    const part = await get(out('v1/final.mp4'), { headers: { range: 'bytes=2-5' } })
    expect([part.status, part.headers.get('content-range'), await part.text()]).toEqual([
      206,
      'bytes 2-5/10',
      '2345',
    ])
  })

  it('serves element fonts cross-origin and attachment images', async () => {
    const font = await get(`app-media://element/${EID}/brand.woff2`)
    expect([font.status, font.headers.get('content-type')]).toEqual([200, 'font/woff2'])
    expect(font.headers.get('access-control-allow-origin')).toBe('*')
    const img = await get(`app-media://attachment/${SID}/a.png`)
    expect([img.status, img.headers.get('access-control-allow-origin')]).toEqual([200, null])
  })

  it.each([
    out('output.json'),
    out('v1/notes.txt'),
    out('v1/missing.mp4'),
    out('v1/..%2F..%2Foutput.json'),
    out('v1/%2e%2e/output.json'),
    `app-media://${SID}/versions/v1/final.mp4`,
    'app-media://library/voices/x/a.mp3',
    'app-media://brand/x/logo.svg',
    'app-media://brand-session/x/logo.svg',
  ])('answers 404 for %s', async (url) => {
    expect((await get(url)).status).toBe(404)
  })

  it('does not follow a symlink out of the version folder', async () => {
    await symlink(secret, join(data, 'sessions', SID, 'outputs', OID, 'v1', 'link.mp4'))
    expect((await get(out('v1/link.mp4'))).status).toBe(404)
  })

  it('only allows GET and HEAD; a range past the end is 416', async () => {
    expect((await get(out('v1/final.mp4'), { method: 'POST', body: 'x' })).status).toBe(405)
    const r = await get(out('v1/final.mp4'), { headers: { range: 'bytes=50-60' } })
    expect(r.status).toBe(416)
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

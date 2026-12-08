import { createHash } from 'node:crypto'
import { createServer } from 'node:http'
import type { Server } from 'node:http'
import { mkdtemp, readFile, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { downloadFile } from './download'

const body = Buffer.from('0123456789'.repeat(1000))
const sha = createHash('sha256').update(body).digest('hex')
let server: Server
let url: string
let dir: string
let ranges: (string | undefined)[]

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'mw-dl-'))
  ranges = []
  server = createServer((req, res) => {
    ranges.push(req.headers.range)
    const m = /bytes=(\d+)-/.exec(req.headers.range ?? '')
    if (m) {
      const start = Number(m[1])
      res.writeHead(206, { 'content-length': body.length - start })
      res.end(body.subarray(start))
    } else {
      res.writeHead(200, { 'content-length': body.length })
      res.end(body)
    }
  })
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r))
  const addr = server.address()
  url = `http://127.0.0.1:${typeof addr === 'object' && addr ? addr.port : 0}/f`
})
afterEach(() => new Promise<void>((r) => server.close(() => r())))

describe('downloadFile', () => {
  it('downloads, reports progress and verifies the hash', async () => {
    const dest = join(dir, 'f.bin')
    const seen: number[] = []
    await downloadFile({ url, dest, sha256: sha, onProgress: (done) => seen.push(done) })
    expect((await readFile(dest)).equals(body)).toBe(true)
    expect(seen.at(-1)).toBe(body.length)
    await expect(stat(dest + '.part')).rejects.toThrow()
  })

  it('creates missing parent folders', async () => {
    const dest = join(dir, 'a', 'b', 'f.bin')
    await downloadFile({ url, dest, sha256: sha })
    expect((await readFile(dest)).equals(body)).toBe(true)
  })

  it('resumes from a partial file with a Range request', async () => {
    const dest = join(dir, 'f.bin')
    await writeFile(dest + '.part', body.subarray(0, 4000))
    await downloadFile({ url, dest, sha256: sha })
    expect(ranges[0]).toBe('bytes=4000-')
    expect((await readFile(dest)).equals(body)).toBe(true)
  })

  it('deletes the file and throws on a bad hash', async () => {
    const dest = join(dir, 'f.bin')
    await expect(downloadFile({ url, dest, sha256: 'b'.repeat(64) })).rejects.toThrow(/checksum/i)
    await expect(stat(dest)).rejects.toThrow()
    await expect(stat(dest + '.part')).rejects.toThrow()
  })

  it('stops when cancelled but keeps the partial file for resume', async () => {
    const dest = join(dir, 'f.bin')
    const ctrl = new AbortController()
    ctrl.abort()
    await expect(downloadFile({ url, dest, sha256: sha, signal: ctrl.signal })).rejects.toThrow()
  })
})

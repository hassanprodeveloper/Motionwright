import { createHash } from 'node:crypto'
import { createReadStream, createWriteStream } from 'node:fs'
import { mkdir, rename, rm, stat } from 'node:fs/promises'
import { dirname } from 'node:path'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'

export type DownloadOptions = {
  url: string
  dest: string
  sha256: string
  onProgress?: (doneBytes: number, totalBytes: number) => void
  signal?: AbortSignal
}

const sizeOf = (file: string): Promise<number> =>
  stat(file).then(
    (s) => s.size,
    () => 0,
  )

async function hashFile(file: string): Promise<string> {
  const hash = createHash('sha256')
  await pipeline(createReadStream(file), hash)
  return hash.digest('hex')
}

/**
 * Downloads to `<dest>.part`, resuming with a Range request, then verifies SHA-256 and renames.
 * A cancelled download keeps its partial file; a failed checksum deletes everything.
 */
export async function downloadFile(opts: DownloadOptions): Promise<void> {
  const part = `${opts.dest}.part`
  await mkdir(dirname(opts.dest), { recursive: true })
  let have = await sizeOf(part)
  const res = await fetch(opts.url, {
    headers: have > 0 ? { range: `bytes=${have}-` } : {},
    signal: opts.signal,
  })
  if (res.status === 416 && have > 0) return finish(part, opts) // partial file was already complete
  if (!res.ok || !res.body) throw new Error(`Download failed: HTTP ${res.status}`)
  const resumed = res.status === 206
  if (!resumed) have = 0
  const total = have + Number(res.headers.get('content-length') ?? 0)
  let done = have
  const out = createWriteStream(part, { flags: resumed ? 'a' : 'w' })
  const body = Readable.fromWeb(res.body)
  body.on('data', (chunk: Buffer) => {
    done += chunk.length
    opts.onProgress?.(done, total)
  })
  await pipeline(body, out)
  await finish(part, opts)
}

async function finish(part: string, opts: DownloadOptions): Promise<void> {
  if ((await hashFile(part)) !== opts.sha256) {
    await rm(part, { force: true })
    throw new Error('Checksum mismatch: the download was corrupted and was deleted')
  }
  await rename(part, opts.dest)
}

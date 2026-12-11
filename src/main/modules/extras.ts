import { copyFile, mkdir, rm } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import type { ExtraFile } from '@shared/modules'
import type { Run } from '../claude/probe'
import type { downloadFile } from './download'

type Fetched = { extra: ExtraFile; file: string }

/** Downloads every extra (hash-verified) into `<dir>/<path>`; progress counts from `before` bytes. */
export async function fetchExtras(opts: {
  extras: readonly ExtraFile[]
  dir: string
  download: typeof downloadFile
  signal: AbortSignal
  before: number
  total: number
  onProgress: (done: number, total: number) => void
}): Promise<Fetched[]> {
  const out: Fetched[] = []
  let base = opts.before
  for (const extra of opts.extras) {
    const file = join(opts.dir, extra.path)
    await opts.download({
      url: extra.url,
      dest: file,
      sha256: extra.sha256,
      expectedSize: extra.sizeBytes,
      signal: opts.signal,
      onProgress: (done) => opts.onProgress(Math.min(base + done, opts.total), opts.total),
    })
    base += extra.sizeBytes
    out.push({ extra, file })
  }
  return out
}

/**
 * Puts model files into the installed folder and installs the wheels with the module's own Python, offline:
 * `pip install --no-index --no-deps` over files we already verified, so pip fetches and resolves nothing.
 */
export async function applyExtras(opts: {
  fetched: readonly Fetched[]
  moduleDir: string
  bin: string
  run: Run
}): Promise<void> {
  for (const { extra, file } of opts.fetched.filter((f) => f.extra.kind === 'file')) {
    const target = join(opts.moduleDir, extra.path)
    await mkdir(dirname(target), { recursive: true })
    await copyFile(file, target)
  }
  const wheels = opts.fetched.filter((f) => f.extra.kind === 'wheel').map((f) => f.file)
  if (wheels.length === 0) return
  const result = await opts.run(opts.bin, [
    '-I',
    '-m',
    'pip',
    'install',
    '--no-index',
    '--no-deps',
    '--no-warn-script-location',
    ...wheels,
  ])
  if (!result.ok) {
    await rm(opts.moduleDir, { recursive: true, force: true })
    throw new Error(`Installing the packages with pip failed: ${result.detail}`)
  }
}

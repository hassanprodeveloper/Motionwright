import { copyFile, mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import type { Output } from '@shared/outputs'
import type { JobLane } from '@shared/jobs'
import { fakeOutputs } from './fake-outputs'
import type { FakeOutputs } from './fake-outputs'
import { fakeRunContext, fakeToolContext } from './fake-context'
import type { FakeRunContext, FakeToolContext } from './fake-context'

/**
 * Opt-in smoke tests against the real programs: `MW_REAL_TOOLS=1 MW_REAL_CHROME=<chrome> MW_REAL_FFMPEG=<ffmpeg>
 * MW_REAL_FFPROBE=<ffprobe> pnpm vitest run .real.test`. HyperFrames defaults to the bundled package
 * (override with MW_REAL_HYPERFRAMES).
 */
export const REAL = process.env['MW_REAL_TOOLS'] === '1'

const paths = (): Record<string, string | undefined> => ({
  browser: process.env['MW_REAL_CHROME'],
  ffmpeg: process.env['MW_REAL_FFMPEG'],
  ffprobe: process.env['MW_REAL_FFPROBE'],
  hyperframes:
    process.env['MW_REAL_HYPERFRAMES'] ?? resolve('node_modules/hyperframes/bin/hyperframes.mjs'),
})

export const realModulePath = async (id: string): Promise<string | undefined> => paths()[id]

export const realChrome = (): string => paths()['browser'] ?? ''
export const realFfmpeg = (): string => paths()['ffmpeg'] ?? ''

/** A tool context whose module lookup returns the real programs. */
export async function realToolContext(): Promise<FakeToolContext> {
  const ctx = await fakeToolContext()
  const outputs = copyingOutputs(await mkdtemp(join(tmpdir(), 'mw-out-')))
  return { ...ctx, outputs, modulePath: realModulePath }
}

/** A job run context over the tool context's folders, with real programs. */
export function realRunContext(
  t: FakeToolContext,
  job: { kind: string; lane: JobLane; payload: unknown },
): FakeRunContext {
  return { ...fakeRunContext(t, job), modulePath: realModulePath }
}

export async function writeAt(root: string, rel: string, content: string): Promise<string> {
  const file = join(root, rel)
  await mkdir(dirname(file), { recursive: true })
  await writeFile(file, content)
  return file
}

/** Width and height of a PNG from its IHDR chunk. */
export const pngSize = (buf: Buffer): { width: number; height: number } => ({
  width: buf.readUInt32BE(16),
  height: buf.readUInt32BE(20),
})

/** An output store that, like the real one, copies each version's files under `root` (jobs delete their temp files). */
export function copyingOutputs(root: string): FakeOutputs {
  const store = fakeOutputs(root)
  const keep = async (o: Output, files: string[], sessionId: string): Promise<Output> => {
    for (const f of files) {
      const to = store.absolutePath(sessionId, o.id, `${o.current}/${basename(f)}`)
      await mkdir(dirname(to), { recursive: true })
      await copyFile(f, to)
    }
    return o
  }
  const { create, addVersion } = store
  store.create = async (input) => keep(await create(input), input.files, input.sessionId)
  store.addVersion = async (ref, files, meta) =>
    keep(await addVersion(ref, files, meta), files, ref.sessionId)
  return store
}

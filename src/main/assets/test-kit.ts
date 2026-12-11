import { mkdtemp, mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'

/** Test helpers for W7 suites: a tmp data folder, a fixed clock and predictable ids. */
export type Kit = {
  /** `<tmp>/data`, the app data folder. */
  dataDir: string
  /** `<tmp>/src`, where source files for imports and versions are written. */
  srcDir: string
  now: () => Date
  /** Moves the clock forward. */
  tick: (ms: number) => void
  /** `00000000-0000-4000-8000-00000000000N`, rising. */
  newId: () => string
  /** Writes a file under `srcDir` and returns its absolute path. */
  source: (name: string, data?: string | Buffer) => Promise<string>
  cleanup: () => Promise<void>
}

export const SID = '11111111-1111-4111-8111-111111111111'
export const SID2 = '22222222-2222-4222-8222-222222222222'

export const uuidN = (n: number): string => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`

export async function makeKit(start = '2026-12-11T10:00:00.000Z'): Promise<Kit> {
  const root = await mkdtemp(join(tmpdir(), 'mw-w7-'))
  const dataDir = join(root, 'data')
  const srcDir = join(root, 'src')
  await mkdir(dataDir, { recursive: true })
  await mkdir(srcDir, { recursive: true })
  let clock = Date.parse(start)
  let n = 0
  return {
    dataDir,
    srcDir,
    now: () => new Date(clock),
    tick: (ms) => {
      clock += ms
    },
    newId: () => uuidN(++n),
    source: async (name, data = `content of ${name}`) => {
      const path = join(srcDir, name)
      await mkdir(dirname(path), { recursive: true })
      await writeFile(path, data)
      return path
    },
    cleanup: () => rm(root, { recursive: true, force: true }),
  }
}

export const exists = (path: string): Promise<boolean> =>
  stat(path).then(
    () => true,
    () => false,
  )

export const readJson = async (path: string): Promise<unknown> =>
  JSON.parse(await readFile(path, 'utf8')) as unknown

/** Smallest valid PNG header bytes followed by an IHDR of `w` x `h` (enough for a byte sniffer). */
export function pngBytes(w = 4, h = 3): Buffer {
  const b = Buffer.alloc(33)
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(b, 0)
  b.writeUInt32BE(13, 8)
  b.write('IHDR', 12, 'latin1')
  b.writeUInt32BE(w, 16)
  b.writeUInt32BE(h, 20)
  return b
}

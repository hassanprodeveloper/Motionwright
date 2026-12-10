import { existsSync } from 'node:fs'
import { mkdtemp, readdir, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { CloneError } from './clone-port'
import type { CloneProgress, CloneVoicePort } from './clone-port'
import { encodeWav, readWav } from './wav'

const dir = (): Promise<string> => mkdtemp(join(tmpdir(), 'mw-clone-'))
const LINE = { id: 'a', text: 'Welcome to the show.' }

/** The contract every CloneVoicePort adapter must pass (ADR 0003). `reference` is a real WAV to copy from. */
export function runCloneContract(
  name: string,
  make: () => CloneVoicePort,
  reference?: () => Promise<string>,
  lines = [LINE, { id: 'b', text: 'Thanks for watching.' }],
  /** Takes in the multi-take checks; a slow real engine uses 1 and skips the distinct-seed check. */
  takes = 2,
): void {
  describe(`CloneVoicePort contract: ${name}`, () => {
    const ref = async (): Promise<string> => {
      if (reference) return reference()
      const file = join(await dir(), 'ref.wav')
      await writeFile(file, encodeWav(new Float32Array(8000).fill(0.05), 8000))
      return file
    }
    const run = async (
      extra: { takes?: number; signal?: AbortSignal; onProgress?: (e: CloneProgress) => void } = {},
    ) => {
      const outDir = await dir()
      const reference = await ref()
      const request = { reference, lines, takes: extra.takes ?? 1, seed: 7, outDir, ...extra }
      return { outDir, reference, result: make().speak(request), request }
    }

    it('writes one WAV per line and take, with a seed per take, matching what it reports', async () => {
      const { outDir, result } = await run({ takes })
      const r = await result
      expect(r.lines.map((l) => l.id)).toEqual(lines.map((l) => l.id))
      for (const l of r.lines) {
        expect(l.takes).toHaveLength(takes)
        expect(new Set(l.takes.map((t) => t.seed)).size).toBe(takes)
        for (const [i, t] of l.takes.entries()) {
          expect(t.file).toBe(join(outDir, `${l.id}_t${String(i + 1)}.wav`))
          const wav = readWav(await readFile(t.file))
          expect(wav.channels).toBe(1)
          expect(wav.seconds).toBeCloseTo(t.seconds, 1)
          expect(t.seconds).toBeGreaterThan(0.2)
        }
      }
    })

    it('reports progress for every take, ending at the total', async () => {
      const events: CloneProgress[] = []
      const { result } = await run({ takes, onProgress: (e) => events.push(e) })
      await result
      expect(events).toHaveLength(lines.length * takes)
      expect(events.map((e) => e.done)).toEqual(events.map((_, i) => i + 1))
      expect(events.every((e) => e.total === lines.length * takes)).toBe(true)
    })

    it('fails with ReferenceMissing for a reference that is not there', async () => {
      const { request } = await run()
      const outcome = make().speak({ ...request, reference: join(request.outDir, 'nope.wav') })
      await expect(outcome).rejects.toMatchObject({ code: 'ReferenceMissing' })
    })

    it('rejects a line with nothing to say', async () => {
      const { request } = await run()
      await expect(
        make().speak({ ...request, lines: [{ id: 'x', text: '  ' }] }),
      ).rejects.toBeInstanceOf(CloneError)
    })

    it('is Cancelled when the signal is already aborted, and writes nothing', async () => {
      const controller = new AbortController()
      controller.abort()
      const { outDir, result } = await run({ signal: controller.signal })
      await expect(result).rejects.toMatchObject({ code: 'Cancelled' })
      expect(await readdir(outDir)).toEqual([])
    })

    it('is Cancelled mid-run and leaves no take files behind', async () => {
      const controller = new AbortController()
      const { outDir, result } = await run({
        takes: 3,
        signal: controller.signal,
        onProgress: () => controller.abort(),
      })
      await expect(result).rejects.toMatchObject({ code: 'Cancelled' })
      expect(existsSync(outDir) ? await readdir(outDir) : []).toEqual([])
    })
  })
}

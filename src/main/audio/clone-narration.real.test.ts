import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { createRun } from '../claude/probe'
import { createChatterbox } from './chatterbox'
import { speakCloned } from './clone-narration'
import type { NarrationProgress } from './clone-narration'
import { enginePaths } from './voice-engine-paths'
import { readWav } from './wav'

vi.setConfig({ testTimeout: 1_800_000 })

/**
 * End to end with the real voice engine and a real ffmpeg (ADR 0017). Opt in with MW_REAL_SPEECH=1,
 * MW_VOICE_ENGINE_DIR (an installed engine folder, never the user's own tools folder) and MW_FFMPEG (path of an
 * ffmpeg binary). Slow on the CPU. Skipped otherwise.
 */
const moduleDir = process.env['MW_REAL_SPEECH'] ? process.env['MW_VOICE_ENGINE_DIR'] : undefined
const ffmpegPath = process.env['MW_FFMPEG']
const paths = moduleDir ? enginePaths(moduleDir) : undefined
const reference = join(import.meta.dirname, '..', '..', '..', 'assets', 'voices', 'Zephyr.wav')
const ready = paths && existsSync(paths.python) && existsSync(reference) && ffmpegPath
const real = ready ? describe : describe.skip

const run = (file: string, args: string[]): Promise<void> =>
  new Promise((resolve, reject) =>
    execFile(file, args, { timeout: 180_000 }, (e) => (e ? reject(e) : resolve())),
  )

real('speakCloned with the real voice engine', () => {
  it('speaks two short lines with two takes on the CPU and lines the times up', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'mw-clone-real-'))
    const events: NarrationProgress[] = []
    const started = Date.now()
    try {
      const out = await speakCloned(
        {
          lines: [
            { text: 'Welcome back to the show.', pause: 'beat' },
            { text: 'Today we look at three ideas.' },
          ],
          voice: { reference },
          workDir: dir,
          takes: 2,
          seed: 11,
          onProgress: (e) => events.push(e),
        },
        {
          port: createChatterbox({
            engine: async () => paths,
            script: join(import.meta.dirname, 'sidecar', 'chatterbox.py'),
            run: createRun(180_000),
            device: 'cpu',
          }),
          ffmpeg: async () => ffmpegPath,
          run,
        },
      )
      const wav = readWav(await readFile(out.file))
      const [a, b] = out.sentences
      console.info(
        `speakCloned: ${String((Date.now() - started) / 1000)} s wall, narration ${String(out.seconds)} s, ` +
          `sentences ${JSON.stringify(out.sentences)}, report ${JSON.stringify(
            out.report.pieces.map((p) => ({
              id: p.id,
              take: p.take,
              degraded: p.degraded,
              reasons: p.reasons,
            })),
          )}`,
      )
      expect(wav.seconds).toBeCloseTo(out.seconds, 2)
      expect(out.sentences).toHaveLength(2)
      expect(a!.start).toBeLessThan(0.3)
      expect(a!.end).toBeGreaterThan(0.8)
      expect(b!.start - a!.end).toBeCloseTo(0.4, 2) // a beat
      expect(b!.end).toBeCloseTo(out.seconds, 2)
      expect(events.some((e) => e.phase === 'speaking')).toBe(true)
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })
})

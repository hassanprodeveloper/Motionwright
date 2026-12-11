import { existsSync } from 'node:fs'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { createRun } from '../../../../claude/probe'
import { REAL } from '../../../../verify/testing/real-tools'
import { runTool } from '../live/voice-engine'
import { createChatterbox } from './chatterbox'
import { enginePaths } from './engine-paths'
import { narrate } from './narrate'
import { readWav } from './wav-read'

vi.setConfig({ testTimeout: 1_800_000 })

/**
 * End to end with the real voice engine and a real ffmpeg (ADR 0017). Opt in with
 * `MW_REAL_TOOLS=1 MW_REAL_VOICE_ENGINE=<installed engine folder> MW_REAL_FFMPEG=<ffmpeg binary>`. Slow on the CPU.
 */
const moduleDir = REAL ? process.env['MW_REAL_VOICE_ENGINE'] : undefined
const ffmpeg = process.env['MW_REAL_FFMPEG']
const paths = moduleDir ? enginePaths(moduleDir) : undefined
const reference = join(import.meta.dirname, '../../../../../../assets/voices/Zephyr.wav')
const ready = paths && existsSync(paths.python) && existsSync(reference) && ffmpeg
const real = ready ? describe : describe.skip

real('real Chatterbox narration', () => {
  it('speaks two lines, picks the best takes and measures the joined audio', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'mw-real-narrate-'))
    try {
      const port = createChatterbox({
        engine: async () => paths,
        script: join(import.meta.dirname, '../../../../audio/sidecar/chatterbox.py'),
        run: createRun(180_000),
      })
      const out = await narrate(
        {
          lines: [{ text: 'Welcome back to the show.' }, { text: 'Let us begin.', pause: 'beat' }],
          reference,
          workDir: dir,
          seed: 7,
        },
        { port, ffmpeg: async () => ffmpeg, run: runTool },
      )
      expect(out.sentences).toHaveLength(2)
      expect(readWav(await readFile(out.file)).seconds).toBeCloseTo(out.seconds, 1)
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })
})

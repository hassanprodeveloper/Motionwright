import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { describe, vi } from 'vitest'
import { createRun } from '../claude/probe'
import { createChatterbox } from './chatterbox'
import { runCloneContract } from './contract-clone'
import { enginePaths } from './voice-engine-paths'

vi.setConfig({ testTimeout: 900_000 })

/**
 * Contract run against the real voice engine (ADR 0017). Opt in with MW_REAL_SPEECH=1 and MW_VOICE_ENGINE_DIR set to an
 * installed engine folder (`python/` and `weights/` inside, never the user's own tools folder). Slow: about a minute
 * per few seconds of speech on a 2019 Intel Mac. Skipped otherwise.
 */
const moduleDir = process.env['MW_REAL_SPEECH'] ? process.env['MW_VOICE_ENGINE_DIR'] : undefined
const paths = moduleDir ? enginePaths(moduleDir) : undefined
const reference = join(import.meta.dirname, '..', '..', '..', 'assets', 'voices', 'Zephyr.wav')
const real = paths && existsSync(paths.python) && existsSync(reference) ? describe : describe.skip

real('real Chatterbox voice engine', () => {
  runCloneContract(
    'Chatterbox',
    () =>
      createChatterbox({
        engine: async () => paths,
        script: join(import.meta.dirname, 'sidecar', 'chatterbox.py'),
        run: createRun(180_000),
        device: process.env['MW_VOICE_ENGINE_DEVICE'],
      }),
    async () => reference,
    [{ id: 'a', text: 'Welcome back, today we look at three simple ideas.' }],
    1,
  )
})

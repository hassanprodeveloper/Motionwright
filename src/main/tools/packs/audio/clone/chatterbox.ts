import { existsSync } from 'node:fs'
import voiceEngine from '../../../../modules/manifests/voice-engine.json'
import type { ModuleManifest } from '@shared/modules'
import type { Run } from '../../../../claude/probe'
import { checkHealth } from '../../../../modules/health'
import { checkCloneRequest } from './check'
import { CloneError } from './port'
import type { CloneVoicePort } from './port'
import type { EnginePaths } from './engine-paths'
import { runSidecar } from './chatterbox-run'

type Deps = {
  /** Python and weights of the installed voice-engine module, or undefined when it is not installed. */
  engine: () => Promise<EnginePaths | undefined>
  /** Absolute path of chatterbox.py. */
  script: string
  /** Runs the manifest health command. */
  run: Run
  /** Passed to the sidecar: `cuda`, `mps` or `cpu`. Automatic when absent. */
  device?: string
}

/** Chatterbox through the downloaded voice-engine program (ADR 0017): JSON in on stdin, JSON events out on stdout. */
export function createChatterbox(deps: Deps): CloneVoicePort {
  const usable = async (): Promise<EnginePaths | undefined> => {
    const paths = await deps.engine()
    return paths && existsSync(paths.python) && existsSync(paths.weightsDir) ? paths : undefined
  }
  return {
    name: 'chatterbox',
    status: async () => {
      const paths = await usable()
      if (!paths) return { installed: false }
      const health = await checkHealth(
        voiceEngine as ModuleManifest,
        { file: paths.python, args: [] },
        deps.run,
      )
      return health.ok
        ? { installed: true, healthy: true }
        : { installed: true, healthy: false, reason: health.reason }
    },
    speak: async (r) => {
      await checkCloneRequest(r)
      const paths = await usable()
      if (!paths)
        throw new CloneError(
          'EngineNotInstalled',
          'The voice engine is not installed. Install it on the Setup page.',
        )
      return runSidecar(deps, paths, r)
    },
  }
}

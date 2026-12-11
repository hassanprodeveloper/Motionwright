import { childEnv } from '../../claude/probe'
import { createDictationExtras } from '../../ipc/harness/handlers/dictation-extras'
import type { HarnessDeps } from './types'

/** Cloud speech keys, cloud transcription and AI cleanup (spec 060): handlers plus the cloud port for the engine. */
export function composeDictationExtras(deps: HarnessDeps) {
  return createDictationExtras({
    root: deps.root,
    ...(deps.dictationCipher && { cipher: deps.dictationCipher }),
    settings: () => deps.settings.current().dictation,
    claudePath: async () => {
      const status = await deps.engineSetup.getStatus()
      return status.state === 'ready' ? status.path : undefined
    },
    env: () => childEnv(),
    log: (message) => deps.log(message),
  })
}

import { join } from 'node:path'
import { createCleanupService } from '../../../dictation/cleanup/service'
import { spawnCleanupRunner, type CleanupRunner } from '../../../dictation/cleanup/runner'
import { createCloudTranscription } from '../../../dictation/cloud'
import type { FetchLike } from '../../../dictation/cloud/http'
import { createCloudKeys } from '../../../dictation/cloud/keys'
import { noCipher, type SecretCipher } from '../../../dictation/cloud/secret-file'
import { saveVerifiedOpenAiKey, saveVerifiedProvider } from '../../../dictation/cloud/verify'
import type { CloudTranscription } from '../../../dictation/ports'
import type { DictationSettings } from '@shared/dictation/settings'
import type { HandlerGroup } from '.'

export type DictationExtrasDeps = {
  /** `<userData>`: the keys are saved in `<root>/dictation/`. */
  root: string
  /** The OS keychain; without it nothing is encrypted at rest (the status says so). */
  cipher?: SecretCipher
  settings: () => DictationSettings
  /** Path of the user's `claude`, or undefined when it is not ready. */
  claudePath: () => Promise<string | undefined>
  env: () => NodeJS.ProcessEnv
  /** Test seams. */
  fetch?: FetchLike
  run?: CleanupRunner
  log?: (message: string) => void
}

/** AI cleanup and cloud key channels (spec 060 slices 5 and 6), plus the cloud transcription the speech service uses. */
export function createDictationExtras(deps: DictationExtrasDeps): {
  handlers: HandlerGroup
  cloud: CloudTranscription
} {
  const cipher = deps.cipher ?? noCipher
  const fetchFn: FetchLike = deps.fetch ?? ((input, init) => fetch(input, init))
  const keys = createCloudKeys({ dir: join(deps.root, 'dictation'), cipher, warn: deps.log })
  const verify = { keys, fetch: fetchFn }
  const cleanup = createCleanupService({
    settings: deps.settings,
    claudePath: deps.claudePath,
    env: deps.env,
    run: deps.run ?? spawnCleanupRunner,
  })
  const keyStatus = async () => ({
    configured: await keys.openAi.has(),
    encrypted: (await keys.openAi.has()) ? await keys.openAi.encrypted() : cipher.isAvailable(),
  })
  const handlers: HandlerGroup = {
    'dictation:cleanUp': (input) => cleanup.cleanUp(input),
    'dictation:cancelCleanUp': ({ requestId }) => cleanup.cancel(requestId),
    'dictation:openAiKeyStatus': keyStatus,
    'dictation:saveOpenAiKey': async ({ apiKey }) => {
      await saveVerifiedOpenAiKey(verify, apiKey)
      return keyStatus()
    },
    'dictation:clearOpenAiKey': async () => {
      await keys.openAi.clear()
      return keyStatus()
    },
    'dictation:compatibleProvider': () => keys.compatible.summary(),
    'dictation:saveCompatibleProvider': (input) => saveVerifiedProvider(verify, input),
    'dictation:clearCompatibleProvider': () => keys.compatible.clear(),
  }
  return { handlers, cloud: createCloudTranscription(verify) }
}

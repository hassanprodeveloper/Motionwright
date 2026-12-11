import type { ModuleView } from '@shared/modules'
import type { AudioPorts } from '../../dictation/audio-port'
import { createDictationService } from '../../dictation/dictation-service'
import type { MicAccess } from '../../dictation/mic-permission'
import type { CloudTranscription } from '../../dictation/ports'
import { startSpeechModelWarmup } from '../../dictation/speech-model-warmup'
import { createSpeechModels } from '../../dictation/speech-models'
import { reconcileUnsupportedSpeechSettings } from '../../dictation/speech-platform-settings'
import { createSpeechService } from '../../dictation/speech-runtime-service'
import type { SpawnSttWorkerProcess } from '../../dictation/stt-worker-process'
import type { ModuleService } from '../../modules/types'
import type { HarnessDeps } from './types'

/** What on-device dictation needs from outside the harness (spec 057); absent in tests that do not use it. */
export type SpeechDeps = {
  /** The module service: speech models are modules (`capability: dictation-model`). */
  modules: Pick<ModuleService, 'list' | 'install' | 'cancel' | 'remove'>
  /** `<userData>/tools`, where modules are installed. */
  toolsDir: string
  /** Subscribes to the module service's change events. */
  moduleChanges: (listener: (view: ModuleView) => void) => () => void
  mic: MicAccess
  /** Audio ports the preload posted, filled by main's `dictation:audioPort` listener. */
  ports: AudioPorts
  /** Cloud transcription (slice 6); cloud models fail to start without it. */
  cloud?: CloudTranscription
  /** Test seam: replaces the utility process. */
  spawnWorker?: SpawnSttWorkerProcess
}

/** The speech service, its handlers' backing service, and the boot and quit steps (warm-up, unload). */
export function composeDictation(deps: HarnessDeps, speech: SpeechDeps) {
  const models = createSpeechModels({
    modules: speech.modules,
    toolsDir: speech.toolsDir,
    moduleChanges: speech.moduleChanges,
  })
  models.onChange((state) => deps.push('dictation:modelState', state))
  const stt = createSpeechService({
    settings: deps.settings,
    models,
    root: deps.root,
    cloud: speech.cloud,
    spawnWorker: speech.spawnWorker,
  })
  const service = createDictationService({
    stt,
    models,
    settings: deps.settings,
    push: deps.push,
    ports: speech.ports,
    mic: speech.mic,
  })
  let rewarm: (() => void) | undefined
  return {
    service,
    /** Re-warms the selected model, e.g. when the window gains focus. */
    warmUp: () => rewarm?.(),
    start: async (): Promise<void> => {
      await reconcileUnsupportedSpeechSettings(deps.settings).catch((e: unknown) =>
        deps.log('dictation settings check failed', e),
      )
      rewarm = startSpeechModelWarmup(deps.settings, stt)
    },
    stop: async (): Promise<void> => {
      await service.discardAll()
      await stt.unloadIdleModel().catch(() => undefined)
    },
  }
}

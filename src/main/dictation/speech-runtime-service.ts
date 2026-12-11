// Adapted from Orca src/main/speech/speech-runtime-service.ts and src/main/host/electron-speech-services.ts (MIT, © 2026 Lovecast Inc.).
import { join } from 'node:path'
import type { AppSettingsService } from '../boot/app-settings'
import type { CloudTranscription } from './ports'
import type { SpeechModels } from './speech-models'
import { createSttGpuPolicy } from './stt-gpu-failure-marker'
import { SttService } from './stt-service'
import { spawnSttWorkerWithCpuFallback } from './stt-worker-cpu-fallback'
import type { SpawnSttWorkerProcess } from './stt-worker-process'
import { spawnSttUtilityProcess } from './stt-worker-utility-process'

export type SpeechRuntimeDeps = {
  settings: Pick<AppSettingsService, 'current'>
  models: SpeechModels
  /** `<userData>`: the GPU-failure marker is kept in `<root>/dictation`. */
  root: string
  cloud?: CloudTranscription
  /** Test seam: replaces the utility process. */
  spawnWorker?: SpawnSttWorkerProcess
}

/** The one speech service of the app: a recognizer in a utility process, GPU first with a CPU fallback. */
export function createSpeechService(deps: SpeechRuntimeDeps): SttService {
  const gpu = createSttGpuPolicy(
    join(deps.root, 'dictation'),
    () => deps.settings.current().dictation.speechGpu !== 'off',
  )
  const spawn: SpawnSttWorkerProcess =
    deps.spawnWorker ?? (() => spawnSttWorkerWithCpuFallback(spawnSttUtilityProcess, gpu))
  return new SttService(deps.models, spawn, deps.cloud)
}

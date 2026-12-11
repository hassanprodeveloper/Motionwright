import type { SpeechModelState } from '@shared/ipc/harness/contract-dictation'
import type { ModuleView } from '@shared/modules'
import { join } from 'node:path'
import { SPEECH_MODEL_CATALOG } from './catalog/models'
import { SILERO_VAD_MODEL } from './catalog/silero'
import { DICTATION_MODULE_VERSION, dictationModuleId } from '../modules/dictation-manifests'
import type { ModuleService } from '../modules/types'

/**
 * What the speech service needs from the model files. Orca's `ModelManager` is replaced by our module
 * system (spec 060): each model is a module, so downloads, hashes, resume and removal are the module
 * service's. Ids here are speech-model ids (`whisper-tiny`), never module ids.
 */
export type SpeechModels = {
  getModelState(modelId: string): Promise<SpeechModelState>
  getModelStates(): Promise<SpeechModelState[]>
  /** The folder holding the model's file(s); the same path whether or not they are downloaded yet. */
  getModelDir(modelId: string): string
  /** Resolves when the download ends; throws when it failed. */
  downloadModel(modelId: string): Promise<void>
  cancelDownload(modelId: string): void
  deleteModel(modelId: string): Promise<void>
  /** Called on every state change of any model, the Silero VAD included. */
  onChange(listener: (state: SpeechModelState) => void): () => void
}

const modelIds = (): string[] => [
  ...SPEECH_MODEL_CATALOG.filter((m) => m.provider === 'local' && m.downloadFiles).map((m) => m.id),
  SILERO_VAD_MODEL.id,
]

/** A module's state as Orca's model state: downloading and installing become downloading and extracting. */
export function speechStateFromModule(
  modelId: string,
  view: ModuleView | undefined,
): SpeechModelState {
  const base = { id: modelId }
  if (!view) return { ...base, status: 'not-downloaded' }
  switch (view.state) {
    case 'ready':
      return { ...base, status: 'ready' }
    case 'downloading': {
      const total = view.progress?.totalBytes ?? 0
      const progress = total > 0 ? Math.min(1, (view.progress?.doneBytes ?? 0) / total) : 0
      return { ...base, status: 'downloading', progress }
    }
    case 'installing':
      return { ...base, status: 'extracting', progress: 1 }
    case 'broken':
      return { ...base, status: 'error', error: view.error ?? 'The model could not be installed.' }
    case 'missing':
      return view.error
        ? { ...base, status: 'error', error: view.error }
        : { ...base, status: 'not-downloaded' }
    default:
      return { ...base, status: 'not-downloaded' }
  }
}

type Deps = {
  modules: Pick<ModuleService, 'list' | 'install' | 'cancel' | 'remove'>
  toolsDir: string
  /** Subscribes to the module service's change events (`onChange` of its deps). */
  moduleChanges: (listener: (view: ModuleView) => void) => () => void
}

export function createSpeechModels(deps: Deps): SpeechModels {
  const byModule = new Map(modelIds().map((id) => [dictationModuleId(id), id]))
  const moduleOf = (modelId: string): string => {
    const moduleId = dictationModuleId(modelId)
    if (!byModule.has(moduleId)) throw new Error(`Unknown model: ${modelId}`)
    return moduleId
  }
  const stateOf = async (modelId: string): Promise<SpeechModelState> => {
    const moduleId = moduleOf(modelId)
    return speechStateFromModule(
      modelId,
      (await deps.modules.list()).find((v) => v.id === moduleId),
    )
  }
  return {
    getModelState: stateOf,
    getModelStates: () => Promise.all(modelIds().map(stateOf)),
    getModelDir: (modelId) => join(deps.toolsDir, moduleOf(modelId), DICTATION_MODULE_VERSION),
    downloadModel: async (modelId) => {
      const view = await deps.modules.install(moduleOf(modelId))
      const state = speechStateFromModule(modelId, view)
      if (state.status === 'error') throw new Error(state.error)
    },
    cancelDownload: (modelId) => deps.modules.cancel(moduleOf(modelId)),
    deleteModel: async (modelId) => void (await deps.modules.remove(moduleOf(modelId))),
    onChange: (listener) =>
      deps.moduleChanges((view) => {
        const modelId = byModule.get(view.id)
        if (modelId) listener(speechStateFromModule(modelId, view))
      }),
  }
}

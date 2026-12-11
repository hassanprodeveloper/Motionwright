import type { ModuleManifest } from '@shared/modules'
import type { SpeechModelDownloadFile } from '@shared/dictation/types'
import { SPEECH_MODEL_CATALOG } from '../dictation/catalog/models'
import { SILERO_VAD_MODEL } from '../dictation/catalog/silero'

export const DICTATION_MODEL_CAPABILITY = 'dictation-model'
/** Pinned file revisions change only with the catalog; bump when a model is re-pinned. */
export const DICTATION_MODULE_VERSION = '1.0.0'

/** The module id of a speech model (or the Silero VAD helper): `stt-` + the id with dots as dashes. */
export const dictationModuleId = (modelId: string): string => `stt-${modelId.replaceAll('.', '-')}`

const PLATFORMS = ['darwin-arm64', 'darwin-x64', 'win32-x64'] as const

function manifestFor(
  id: string,
  name: string,
  purpose: string,
  licence: string,
  file: SpeechModelDownloadFile,
): ModuleManifest {
  const artifact = {
    url: file.url,
    sha256: file.sha256,
    sizeBytes: file.sizeBytes,
    archive: 'none' as const,
    binPath: file.name,
  }
  const repo = new URL(file.url).pathname.split('/').slice(1, 3).join('/')
  return {
    id: dictationModuleId(id),
    name,
    capability: DICTATION_MODEL_CAPABILITY,
    purpose,
    version: DICTATION_MODULE_VERSION,
    license: licence,
    source: `https://huggingface.co/${repo}`,
    required: false,
    sizeBytes: file.sizeBytes,
    delivery: {
      kind: 'download',
      artifacts: Object.fromEntries(PLATFORMS.map((p) => [p, artifact])),
    },
    health: { args: [], expect: '', fileOnly: true },
  }
}

/** One module per on-device speech model, plus the Silero VAD, generated from the catalog (spec 060). */
export function dictationManifests(): ModuleManifest[] {
  const models = SPEECH_MODEL_CATALOG.flatMap((m) => {
    const file = m.provider === 'local' ? m.downloadFiles?.[0] : undefined
    return file ? [manifestFor(m.id, m.label, m.description, m.licence ?? 'unknown', file)] : []
  })
  const [vad] = SILERO_VAD_MODEL.downloadFiles
  return [
    ...models,
    manifestFor(SILERO_VAD_MODEL.id, 'Silero VAD', 'Finds pauses in speech.', 'MIT', vad),
  ]
}

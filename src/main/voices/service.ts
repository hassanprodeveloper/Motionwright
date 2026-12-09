import { access } from 'node:fs/promises'
import { join } from 'node:path'
import { findVoiceSample, VOICE_SAMPLES, type VoiceSample } from '@shared/voice-samples'
import type { ModuleService } from '../modules/service'
import type { StateStore } from '../modules/state'
import { importVoicePack } from './import'
import { samplePath, voicePackDir, VOICE_PACK_BIN } from './pack'

const exists = (path: string): Promise<boolean> =>
  access(path).then(
    () => true,
    () => false,
  )

export type VoicesService = {
  importPack: (path: string) => Promise<{ imported: number }>
  /** Asks the user for a pack file (native dialog in main) and installs it; null when cancelled. */
  pickAndImportPack: () => Promise<{ imported: number } | null>
  list: () => Promise<{ packInstalled: boolean; samples: VoiceSample[] }>
  sampleUrl: (id: string) => Promise<{ url: string } | { missing: true }>
}

/** Voice sample actions (spec 038). After an import the module views are re-checked so Setup shows it ready. */
export function createVoicesService(deps: {
  toolsDir: string
  state: StateStore
  modules: Pick<ModuleService, 'recheckAll'>
  /** The native open dialog; undefined when cancelled. Absent in tests that never pick. */
  pickFile?: () => Promise<string | undefined>
}): VoicesService {
  const importPack: VoicesService['importPack'] = async (path) => {
    const result = await importVoicePack({
      zipPath: path,
      toolsDir: deps.toolsDir,
      state: deps.state,
    })
    await deps.modules.recheckAll()
    return result
  }
  return {
    importPack,
    pickAndImportPack: async () => {
      const path = await deps.pickFile?.()
      return path ? importPack(path) : null
    },
    list: async () => ({
      packInstalled: await exists(join(voicePackDir(deps.toolsDir), VOICE_PACK_BIN)),
      samples: [...VOICE_SAMPLES],
    }),
    sampleUrl: async (id) => {
      if (!findVoiceSample(id)) throw new Error('Unknown voice sample')
      const file = samplePath(deps.toolsDir, id)
      return file && (await exists(file))
        ? { url: `app-media://voice-sample/${id}` }
        : { missing: true }
    },
  }
}

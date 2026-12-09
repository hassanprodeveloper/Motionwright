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
  list: () => Promise<{ packInstalled: boolean; samples: VoiceSample[] }>
  sampleUrl: (id: string) => Promise<{ url: string } | { missing: true }>
}

/** Voice sample actions (spec 038). After an import the module views are re-checked so Setup shows it ready. */
export function createVoicesService(deps: {
  toolsDir: string
  state: StateStore
  modules: Pick<ModuleService, 'recheckAll'>
}): VoicesService {
  return {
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
    importPack: async (path) => {
      const result = await importVoicePack({
        zipPath: path,
        toolsDir: deps.toolsDir,
        state: deps.state,
      })
      await deps.modules.recheckAll()
      return result
    },
  }
}

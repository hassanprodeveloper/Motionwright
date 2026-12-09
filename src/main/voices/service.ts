import type { ModuleService } from '../modules/service'
import type { StateStore } from '../modules/state'
import { importVoicePack } from './import'

export type VoicesService = { importPack: (path: string) => Promise<{ imported: number }> }

/** Voice sample actions (spec 038). After an import the module views are re-checked so Setup shows it ready. */
export function createVoicesService(deps: {
  toolsDir: string
  state: StateStore
  modules: Pick<ModuleService, 'recheckAll'>
}): VoicesService {
  return {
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

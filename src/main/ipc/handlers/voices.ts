import type { SettingsStore } from '../../settings/store'
import type { VoicesService } from '../../voices/service'
import type { IpcHandlers } from '../register'

export const voicesHandlers = (
  voices: VoicesService,
  settings: SettingsStore,
): Pick<
  IpcHandlers,
  | 'voices:importPack'
  | 'voices:pickPack'
  | 'voices:list'
  | 'voices:sampleUrl'
  | 'settings:setVoicePackSkipped'
> => ({
  'voices:importPack': ({ path }) => voices.importPack(path),
  'voices:pickPack': () => voices.pickAndImportPack(),
  'voices:list': async () => ({ ...(await voices.list()), uploads: [] }),
  'voices:sampleUrl': ({ id }) => voices.sampleUrl(id),
  'settings:setVoicePackSkipped': ({ skipped }) =>
    settings.update((s) => ({ ...s, voicePack: { skipped } })),
})

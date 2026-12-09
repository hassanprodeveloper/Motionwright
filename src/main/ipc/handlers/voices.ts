import type { SettingsStore } from '../../settings/store'
import type { OwnVoices } from '../../voices/own'
import type { VoicesService } from '../../voices/service'
import type { IpcHandlers } from '../register'

export const voicesHandlers = (
  voices: VoicesService,
  settings: SettingsStore,
  own: OwnVoices,
): Pick<
  IpcHandlers,
  | 'voices:importPack'
  | 'voices:pickPack'
  | 'voices:list'
  | 'voices:sampleUrl'
  | 'settings:setVoicePackSkipped'
  | 'voices:pickOwn'
  | 'voices:addOwn'
  | 'voices:addOwnFromRecording'
  | 'voices:renameOwn'
  | 'voices:deleteOwn'
> => ({
  'voices:importPack': ({ path }) => voices.importPack(path),
  'voices:pickPack': () => voices.pickAndImportPack(),
  'voices:list': async () => ({ ...(await voices.list()), uploads: await own.list() }),
  'voices:sampleUrl': ({ id }) => voices.sampleUrl(id),
  'voices:pickOwn': () => own.pick().then((path) => path ?? null),
  'voices:addOwn': (input) => own.add(input),
  'voices:addOwnFromRecording': (input) => own.addRecording(input),
  'voices:renameOwn': ({ id, name }) => own.rename(id, name),
  'voices:deleteOwn': ({ id }) => own.remove(id),
  'settings:setVoicePackSkipped': ({ skipped }) =>
    settings.update((s) => ({ ...s, voicePack: { skipped } })),
})

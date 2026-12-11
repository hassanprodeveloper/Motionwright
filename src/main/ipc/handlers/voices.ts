import type { OwnVoices } from '../../voices/own'
import type { VoicesService } from '../../voices/service'
import type { IpcHandlers } from '../register'

export const voicesHandlers = (
  voices: VoicesService,
  own: OwnVoices,
  usage: (id: string) => Promise<string[]>,
): Pick<
  IpcHandlers,
  | 'voices:importPack'
  | 'voices:pickPack'
  | 'voices:list'
  | 'voices:sampleUrl'
  | 'voices:pickOwn'
  | 'voices:addOwn'
  | 'voices:addOwnFromRecording'
  | 'voices:renameOwn'
  | 'voices:deleteOwn'
  | 'voices:usage'
> => ({
  'voices:importPack': ({ path }) => voices.importPack(path),
  'voices:pickPack': () => voices.pickAndImportPack(),
  'voices:list': async () => ({ ...(await voices.list()), uploads: await own.list() }),
  'voices:sampleUrl': ({ id }) => voices.sampleUrl(id),
  'voices:pickOwn': () => own.pick().then((path) => path ?? null),
  'voices:addOwn': (input) => own.add(input),
  'voices:addOwnFromRecording': (input) => own.addRecording(input),
  'voices:renameOwn': ({ id, name }) => own.rename(id, name),
  'voices:usage': ({ id }) => usage(id),
  'voices:deleteOwn': ({ id }) => own.remove(id),
})

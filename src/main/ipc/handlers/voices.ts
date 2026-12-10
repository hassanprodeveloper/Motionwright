import type { VoicesService } from '../../voices/service'
import type { IpcHandlers } from '../register'

export const voicesHandlers = (
  voices: VoicesService,
): Pick<
  IpcHandlers,
  'voices:importPack' | 'voices:pickPack' | 'voices:list' | 'voices:sampleUrl'
> => ({
  'voices:importPack': ({ path }) => voices.importPack(path),
  'voices:pickPack': () => voices.pickAndImportPack(),
  'voices:list': async () => ({ ...(await voices.list()), uploads: [] }),
  'voices:sampleUrl': ({ id }) => voices.sampleUrl(id),
})

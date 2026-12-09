import type { VoicesService } from '../../voices/service'
import type { IpcHandlers } from '../register'

export const voicesHandlers = (voices: VoicesService): Pick<IpcHandlers, 'voices:importPack'> => ({
  'voices:importPack': ({ path }) => voices.importPack(path),
})

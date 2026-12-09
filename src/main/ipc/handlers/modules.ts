import type { MachineInfo } from '@shared/modules'
import type { ModuleService } from '../../modules/service'
import type { IpcHandlers } from '../register'

type Keys =
  | 'machine:info'
  | 'modules:list'
  | 'modules:install'
  | 'modules:cancel'
  | 'modules:repair'
  | 'modules:recheckAll'
  | 'modules:remove'

export const moduleHandlers = (
  modules: ModuleService,
  machine: () => Promise<MachineInfo>,
): Pick<IpcHandlers, Keys> => ({
  'machine:info': () => machine(),
  'modules:list': () => modules.list(),
  'modules:install': ({ id }) => modules.install(id),
  'modules:cancel': ({ id }) => modules.cancel(id),
  'modules:repair': ({ id }) => modules.repair(id),
  'modules:recheckAll': () => modules.recheckAll(),
  'modules:remove': ({ id }) => modules.remove(id),
})

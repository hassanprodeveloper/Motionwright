import { z } from 'zod'
import { MachineInfo, ModuleView } from '../modules'

/** Machine and module channels, spread into the main contract. */
export const modulesContract = {
  'machine:info': { input: z.void(), output: MachineInfo },
  'modules:list': { input: z.void(), output: z.array(ModuleView) },
  'modules:install': { input: z.object({ id: z.string() }), output: ModuleView },
  'modules:cancel': { input: z.object({ id: z.string() }), output: z.void() },
  'modules:repair': { input: z.object({ id: z.string() }), output: ModuleView },
  'modules:recheckAll': { input: z.void(), output: z.array(ModuleView) },
  /** Deletes a downloaded module's files; refused for bundled modules and while a job runs. */
  'modules:remove': { input: z.object({ id: z.string() }), output: ModuleView },
} as const

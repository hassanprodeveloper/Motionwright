import type { EngineSetup } from '../../../engine/setup'
import type { HarnessHandlers } from '../register'

type EngineChannels =
  | 'engine:info'
  | 'engine:status'
  | 'engine:recheck'
  | 'engine:login'
  | 'engine:install'
  | 'engine:update'
  | 'engine:usage'
  | 'engine:openTerminal'
  | 'engine:installCommand'

/** Thin mapping from `engine:*` channels to the engine setup service (spec 047 AC-33). */
export const engineHandlers = (setup: EngineSetup): Pick<HarnessHandlers, EngineChannels> => ({
  'engine:info': () => ({ active: setup.info() }),
  'engine:status': () => setup.getStatus(),
  'engine:recheck': () => setup.recheck(),
  'engine:login': () => setup.login(),
  'engine:install': () => setup.install(),
  'engine:update': () => setup.update(),
  'engine:usage': () => setup.getUsage(),
  'engine:openTerminal': () => setup.openTerminal(),
  'engine:installCommand': () => setup.installCommand(),
})

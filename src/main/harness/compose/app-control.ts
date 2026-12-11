import { createActionLog } from '../../assets/activity/action-log'
import { moduleHandlers } from '../../ipc/handlers/modules'
import { appControlHandlers } from '../../ipc/harness/handlers/app-control'
import { createConfirmer } from '../../tools/packs/app/confirmer'
import { createConfirmStore } from '../../tools/packs/app/confirm'
import { createAppPack } from '../../tools/packs/app'
import type { AppPorts, Invoke } from '../../tools/packs/app/types'
import type { Core } from './core'
import type { HarnessDeps } from './types'

type Handler = (input: unknown) => unknown

/**
 * Wires the app tools (spec 056) to the same handlers the UI calls. The handler map does not exist yet
 * when the packs are built, so `bind` hands it over after `composeHandlerSet`; tools only look it up at
 * call time. Module channels (a kept domain) come from the module service.
 */
export function composeAppControl(deps: HarnessDeps, core: Core) {
  const actionLog = createActionLog(deps.dataDir)
  let harness: Record<string, Handler> = {}
  const kept: Record<string, Handler> = deps.moduleControl
    ? (moduleHandlers(deps.moduleControl.modules, deps.moduleControl.machine) as Record<
        string,
        Handler
      >)
    : {}
  const invoke: Invoke = async (channel, input) => {
    const handler = harness[channel] ?? kept[channel]
    if (!handler) throw new Error(`Not available here: ${channel}`)
    return handler(input)
  }
  const now = deps.now ?? Date.now
  const ports: AppPorts = {
    invoke,
    navigate: (target) => deps.push('ui:navigate', target),
    chat: core.chat,
    log: (entry) => actionLog.add(entry),
    now,
  }
  const store = createConfirmStore(now)
  return {
    pack: createAppPack(ports, store),
    handlers: appControlHandlers(createConfirmer(store, ports)),
    bind: (handlers: object): void => {
      harness = handlers as Record<string, Handler>
    },
    store,
  }
}
export type AppControl = ReturnType<typeof composeAppControl>

import { childEnv } from '../../claude/probe'
import { harnessContract } from '@shared/ipc/harness/contract'
import { engineHandlers } from '../../ipc/harness/handlers/engine'
import { brandHandlers } from '../../ipc/harness/handlers/brand'
import { dictationHandlers } from '../../ipc/harness/handlers/dictation'
import { createDictationExtras } from '../../ipc/harness/handlers/dictation-extras'
import { elementsHandlers } from '../../ipc/harness/handlers/elements'
import { composeHandlers, createW4Handlers } from '../../ipc/harness/handlers'
import { jobsHandlers } from '../../ipc/harness/handlers/jobs'
import { outputsHandlers } from '../../ipc/harness/handlers/outputs'
import { toolsHandlers } from '../../ipc/harness/handlers/tools'
import { createChatService } from '../../sessions/chat/service'
import { createSessionService } from '../../sessions/service'
import { createTabsService } from '../../sessions/tabs-service'
import { createBrandKitStore } from '../../tools/packs/brand-kit/store'
import type { JobQueue, TurnRunner } from '../ports'
import type { Assets } from './assets'
import type { Core } from './core'
import type { composeTools } from './tools'
import type { HarnessDeps } from './types'

type Tools = Awaited<ReturnType<typeof composeTools>>

/** The session, tab and chat services plus every handler group, composed so each channel is handled once. */
export function composeHandlerSet(
  deps: HarnessDeps,
  core: Core,
  assets: Assets,
  queue: JobQueue,
  turns: TurnRunner,
  tools: Tools,
) {
  const { store, bus } = core
  const chat = createChatService({
    store,
    turns,
    chat: core.chat,
    bus,
    elements: assets.elements,
    images: (sessionId, ids) => assets.attachments.resolve(sessionId, ids),
  })
  const tabs = createTabsService({
    store,
    markRead: (id) => sessions.markRead(id),
    changed: bus.sessionsChanged,
  })
  const sessions = createSessionService({
    store,
    tabs,
    dataDir: deps.dataDir,
    chat,
    turns,
    jobs: queue,
    trash: assets.trash,
    bus,
  })
  const extras = createDictationExtras({
    root: deps.root,
    ...(deps.dictationCipher && { cipher: deps.dictationCipher }),
    settings: () => deps.settings.current().dictation,
    claudePath: async () => {
      const status = await deps.engineSetup.getStatus()
      return status.state === 'ready' ? status.path : undefined
    },
    env: () => childEnv(),
    log: (message) => deps.log(message),
  })
  const handlers = composeHandlers(harnessContract, [
    createW4Handlers({ sessions, tabs, chat, settings: deps.settings, info: deps.appInfo }),
    engineHandlers(deps.engineSetup),
    toolsHandlers(tools.platform),
    jobsHandlers({
      queue,
      afterRetry: (job) => tools.trackJob(job.sessionId, job),
      log: (message, error) => deps.log(message, error),
    }),
    outputsHandlers(assets),
    elementsHandlers(assets.elementService, assets.attachments),
    brandHandlers({
      store: createBrandKitStore(deps.dataDir),
      dataDir: deps.dataDir,
      trash: assets.trash,
    }),
    dictationHandlers(),
    extras.handlers,
  ])
  return { handlers, sessions, tabs, chat, cloud: extras.cloud }
}

import { harnessContract } from '@shared/ipc/harness/contract'
import { engineHandlers } from '../../ipc/harness/handlers/engine'
import { brandHandlers } from '../../ipc/harness/handlers/brand'
import type { HandlerGroup } from '../../ipc/harness/handlers'
import { fontsHandlers } from '../../ipc/harness/handlers/fonts'
import { elementsHandlers } from '../../ipc/harness/handlers/elements'
import { composeHandlers, createW4Handlers } from '../../ipc/harness/handlers'
import { jobsHandlers } from '../../ipc/harness/handlers/jobs'
import { memoryHandlers } from '../../ipc/harness/handlers/memory'
import { recoveryHandlers } from '../../ipc/harness/handlers/recovery'
import { outputsHandlers } from '../../ipc/harness/handlers/outputs'
import { toolsHandlers } from '../../ipc/harness/handlers/tools'
import { createChatService } from '../../sessions/chat/service'
import { createSessionService } from '../../sessions/service'
import { createTabsService } from '../../sessions/tabs-service'
import type { RecoveryHandlerDeps } from '../../ipc/harness/handlers/recovery'
import type { JobHold, JobQueue, TurnRunner } from '../ports'
import type { Assets } from './assets'
import type { BrandChoices } from './brand-choices'
import type { Fonts } from './fonts'
import type { Core } from './core'
import type { MemoryParts } from './memory'
import type { composeTools } from './tools'
import type { HarnessDeps } from './types'

type Tools = Awaited<ReturnType<typeof composeTools>>

/** The session, tab and chat services plus every handler group, composed so each channel is handled once. */
export function composeHandlerSet(
  deps: HarnessDeps,
  core: Core,
  assets: Assets,
  queue: JobQueue & JobHold,
  turns: TurnRunner,
  tools: Tools,
  memory: Pick<MemoryParts, 'store' | 'notices'>,
  recovery: Pick<RecoveryHandlerDeps, 'autoRetry' | 'pauser'>,
  brand: { brand: BrandChoices; fonts: Fonts },
  extra: HandlerGroup[] = [],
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
  const handlers = composeHandlers(harnessContract, [
    createW4Handlers({ sessions, tabs, chat, settings: deps.settings, info: deps.appInfo }),
    engineHandlers(deps.engineSetup),
    toolsHandlers(tools.platform),
    jobsHandlers({
      queue,
      afterRetry: (job) => tools.trackJob(job.sessionId, job),
      log: (message, error) => deps.log(message, error),
    }),
    recoveryHandlers({ ...recovery, hold: queue }),
    outputsHandlers(assets),
    elementsHandlers(assets.elementService, assets.attachments),
    memoryHandlers(memory.store, memory.notices, core.access),
    brandHandlers({
      store: brand.brand.kits,
      dataDir: deps.dataDir,
      trash: assets.trash,
      drafts: brand.brand.drafts,
      usePalette: brand.brand.usePalette,
      setKitFont: brand.brand.kitFont,
      addKitFontFile: brand.brand.addKitFile,
    }),
    fontsHandlers({
      service: brand.fonts.service,
      use: brand.brand.useFont,
      addFile: brand.brand.addFile,
    }),
    ...extra,
  ])
  return { handlers, sessions, tabs, chat }
}

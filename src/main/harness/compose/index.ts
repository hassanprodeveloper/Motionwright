import { bootHarness } from '../../boot'
import { startRecoveryTurns } from '../../boot/recovery'
import { wipeLegacyData } from '../../boot/legacy-wipe'
import type { AutoResume } from '../turn/auto-resume'
import { composeAppControl } from './app-control'
import type { Pauser } from '../turn/pauser'
import { composeAssets } from './assets'
import type { Assets } from './assets'
import { composeBrandChoices } from './brand-choices'
import { composeFonts } from './fonts'
import { createBusy } from './busy'
import { composeCore } from './core'
import { composeDictation } from './dictation'
import { composeDictationExtras } from './dictation-extras'
import { dictationHandlers } from '../../ipc/harness/handlers/dictation'
import { composeHandlerSet } from './handlers'
import { composeJobs } from './jobs'
import { composeMemory } from './memory'
import { composePacks } from './packs'
import { composeTools } from './tools'
import { composeTurns } from './turns'
import type { HarnessDeps } from './types'

export type { HarnessDeps, Native } from './types'
export type { Overrides } from './overrides'
export { createClaudeEngine } from './engine'

/**
 * The composition root of the creative harness (BUILD-PLAN phase 2): builds the real W1 to W7 services on
 * one data folder and hands back the IPC handlers plus the boot and quit steps.
 *
 * Boot: `wipeLegacyData → queue.recover → bootHarness → startAutoResume`. Quit: `autoResume.stop() →
 * queue.shutdown()`.
 */
export async function createHarness(deps: HarnessDeps) {
  const core = composeCore(deps)
  const busy = createBusy()
  const appControl = composeAppControl(deps, core)
  const memory = composeMemory(deps, core)
  // The font library is the element service, built with the assets after the packs: reached late.
  const assetsRef: { current?: Assets } = {}
  const fonts = composeFonts(deps.fontPorts, () => {
    if (!assetsRef.current) throw new Error('The element library is not ready yet.')
    return assetsRef.current.elementService
  })
  const packs = composePacks(deps, core, memory, appControl.pack, fonts.brandPorts)
  // The queue needs the outputs built in assets; assets read the queue only when called.
  const queueRef: { current?: ReturnType<typeof composeJobs> } = {}
  const lateQueue = () => {
    if (!queueRef.current) throw new Error('The job queue is not ready yet.')
    return queueRef.current
  }
  const assets = composeAssets(deps, core, busy, lateQueue)
  assetsRef.current = assets
  const brand = composeBrandChoices(deps, core, assets, fonts)
  const queue = composeJobs(deps, core, assets, packs)
  queueRef.current = queue
  // The pauser needs the turn runner, which is built after the tools: the tools reach it late.
  const pauserRef: { current?: Pauser } = {}
  const control = (act: 'pause' | 'continue' | 'stop') => async (sessionId: string) => {
    if (!pauserRef.current) throw new Error('The app is still starting.')
    await pauserRef.current[act](sessionId)
  }
  const sessionControl = {
    pause: control('pause'),
    continue: control('continue'),
    stop: control('stop'),
  }
  const tools = await composeTools(deps, core, assets, queue, packs, memory, sessionControl)
  const { runner, startResume, autoRetry, pauser } = composeTurns(
    deps,
    core,
    assets,
    queue,
    tools,
    memory,
  )
  pauserRef.current = pauser
  const extras = composeDictationExtras(deps)
  const dictation = deps.speech
    ? composeDictation(deps, { ...deps.speech, cloud: extras.cloud })
    : undefined
  const set = composeHandlerSet(
    deps,
    core,
    assets,
    queue,
    runner,
    tools,
    memory,
    { autoRetry, pauser },
    { brand, fonts },
    [appControl.handlers, dictationHandlers(dictation?.service), extras.handlers],
  )
  appControl.bind(set.handlers)

  let autoResume: AutoResume | undefined
  let stopBusy: (() => void) | undefined
  return {
    handlers: set.handlers,
    queue,
    runner,
    store: core.store,
    chat: core.chat,
    bus: core.bus,
    trash: assets.trash,
    outputs: assets.outputFiles,
    tools,
    /** Re-warms the selected speech model (window focus); a no-op without on-device dictation. */
    warmUpDictation: () => dictation?.warmUp(),
    /** Drops every dictation's audio (the page that recorded it is gone). */
    discardDictations: async () => dictation?.service.discardAll(),
    autoRetry,
    pauser,
    /** Boot order from the review: wipe, recover jobs, reset stale sessions, then start auto-resume. */
    start: async (): Promise<void> => {
      const bootedAt = Date.now()
      await wipeLegacyData(deps.dataDir)
      await queue.recover()
      const { resetIds } = await bootHarness(core.store, queue)
      stopBusy = busy.start(queue, runner)
      autoResume = await startResume(bootedAt)
      await autoRetry.rearm()
      await startRecoveryTurns(
        { sessions: core.store, jobs: queue, chat: core.chat, runner, settings: deps.settings },
        resetIds,
      )
      await dictation?.start()
      void assets.storage.start().catch((e: unknown) => deps.log('trash sweep failed', e))
    },
    /** Quit order: auto-resume stops first, so no turn starts while jobs are shut down. */
    stop: async (): Promise<void> => {
      autoResume?.stop()
      autoRetry.stop()
      stopBusy?.()
      await dictation?.stop()
      await queue.shutdown()
      await tools.platform.server.close()
    },
    /** Waits until every job change and turn end seen so far is fully handled (tests). */
    settled: async (): Promise<void> => {
      await queue.idle()
      await autoResume?.settled()
    },
  }
}

export type Harness = Awaited<ReturnType<typeof createHarness>>

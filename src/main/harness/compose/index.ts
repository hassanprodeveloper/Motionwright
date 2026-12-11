import { bootHarness } from '../../boot'
import { wipeLegacyData } from '../../boot/legacy-wipe'
import type { AutoResume } from '../turn/auto-resume'
import { composeAssets } from './assets'
import { createBusy } from './busy'
import { composeCore } from './core'
import { composeDictation } from './dictation'
import { composeDictationExtras } from './dictation-extras'
import { composeHandlerSet } from './handlers'
import { composeJobs } from './jobs'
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
  const packs = composePacks(deps, core)
  // The queue needs the outputs built in assets; assets read the queue only when called.
  const queueRef: { current?: ReturnType<typeof composeJobs> } = {}
  const lateQueue = () => {
    if (!queueRef.current) throw new Error('The job queue is not ready yet.')
    return queueRef.current
  }
  const assets = composeAssets(deps, core, busy, lateQueue)
  const queue = composeJobs(deps, core, assets, packs)
  queueRef.current = queue
  const tools = await composeTools(deps, core, assets, queue, packs)
  const { runner, startResume } = composeTurns(deps, core, assets, queue, tools)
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
    dictation?.service,
    extras.handlers,
  )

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
    /** Boot order from the review: wipe, recover jobs, reset stale sessions, then start auto-resume. */
    start: async (): Promise<void> => {
      await wipeLegacyData(deps.dataDir)
      await queue.recover()
      await bootHarness(core.store, queue)
      stopBusy = busy.start(queue, runner)
      autoResume = await startResume()
      await dictation?.start()
      void assets.storage.start().catch((e: unknown) => deps.log('trash sweep failed', e))
    },
    /** Quit order: auto-resume stops first, so no turn starts while jobs are shut down. */
    stop: async (): Promise<void> => {
      autoResume?.stop()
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

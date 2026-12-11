import { z } from 'zod'
import { PackManifest } from '@shared/tools/manifest'
import { AppSettings } from '@shared/ipc/harness/contract-app'
import { createAppSettings } from '../../boot/app-settings'
import { fakeClock } from '../../jobs/test-fakes'
import { JobPaused } from '../../tools/job-paused'
import { defineRunner } from '../../tools/types'
import type { PackDefinition } from '../../tools/types'
import type { SystemPort } from '../system'

/** Test kit for the recovery e2e (spec 054 T15): a resumable runner with checkpoints, a fake clock and network. */

export type PartsState = {
  /** Finished parts: the checkpoints, shared by every "run of the app". */
  done: Set<number>
  /** Parts a run actually worked on, in order. */
  ran: number[]
  /** Parts wait here until the test releases them; `auto` releases every part at once. */
  auto: boolean
  gates: Map<number, () => void>
  release: (part: number) => void
  roots: string[]
}

export const partsState = (auto = false): PartsState => {
  const state: PartsState = {
    done: new Set(),
    ran: [],
    auto,
    gates: new Map(),
    release: (part) => state.gates.get(part)?.(),
    roots: [],
  }
  return state
}

const wait = (state: PartsState, part: number, signal: AbortSignal): Promise<void> =>
  new Promise((resolve, reject) => {
    if (state.auto) return resolve()
    state.gates.set(part, resolve)
    signal.addEventListener('abort', () => reject(new Error('aborted')), { once: true })
  })

/** A pack with one resumable runner that does 3 parts, skips finished ones and pauses at a boundary. */
export const partsPack = (state: PartsState): PackDefinition => ({
  manifest: PackManifest.parse({
    id: 'partstest',
    title: 'Parts test',
    summary: 'A resumable runner for tests.',
    tier: 'free',
    version: '1.0.0',
  }),
  skill: 'Test pack.',
  tools: [],
  runners: [
    defineRunner({
      kind: 'test.parts',
      lane: 'audio',
      payload: z.object({ parts: z.number().int().min(1) }),
      resumable: true,
      run: async ({ parts }, ctx) => {
        state.roots.push(ctx.rootJobId ?? '')
        for (let n = 1; n <= parts; n++) {
          if (state.done.has(n)) continue
          if (ctx.pauseRequested?.()) throw new JobPaused()
          ctx.report({ step: `Part ${n} of ${parts}`, progress: n / parts })
          state.ran.push(n)
          await wait(state, n, ctx.signal)
          state.done.add(n)
        }
        return { summary: `Made ${parts} parts.`, handles: [] }
      },
    }),
  ],
})

/** A fake network the test flips, and the wake events it fires. */
export const fakeNet = () => {
  const net = { online: true, wake: [] as (() => void)[] }
  const system: SystemPort = {
    isOnline: () => net.online,
    onWake: (l) => (net.wake.push(l), () => undefined),
  }
  return { net, system, wakeUp: () => net.wake.forEach((l) => l()) }
}

export const kitClock = fakeClock

/** App settings with `continueAfterBreak` set as given. */
export const settingsWith = async (continueAfterBreak: boolean) => {
  const settings = createAppSettings({
    read: async () => AppSettings.parse({ continueAfterBreak }),
    write: async () => {},
  })
  await settings.load()
  return settings
}

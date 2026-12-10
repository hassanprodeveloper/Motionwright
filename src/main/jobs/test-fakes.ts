import { join } from 'node:path'
import type { ElementResolver, OutputStore } from '../harness/ports'
import type { Clock } from './clock'
import type { DeviceInfo } from './lanes'

/** Fake ports for spec 049 tests. Not shipped code. */

export const highEndDevice: DeviceInfo = {
  cpus: 16,
  totalMemBytes: 64 * 1024 ** 3,
  freeMemBytes: 24 * 1024 ** 3,
}

export const noOutputs: OutputStore = {
  create: () => Promise.reject(new Error('outputs not used in this test')),
  addVersion: () => Promise.reject(new Error('outputs not used in this test')),
  get: () => Promise.resolve(undefined),
  list: () => Promise.resolve([]),
  rollback: () => Promise.reject(new Error('outputs not used in this test')),
  absolutePath: (s, o, r) => join('/tmp', s, o, r),
}

export const noModulePath = (): Promise<string | undefined> => Promise.resolve(undefined)

export const noElements: ElementResolver = {
  get: () => Promise.resolve(undefined),
  resolve: () => Promise.reject(new Error('elements not used in this test')),
  search: () => Promise.resolve([]),
}

/** A clock whose time and timers move only when the test calls `advance` (due timers fire in order). */
export type FakeClock = Clock & { advance: (ms: number) => void }
export const fakeClock = (start = Date.parse('2026-12-11T10:00:00.000Z')): FakeClock => {
  let t = start
  let timers: { at: number; fn: () => void }[] = []
  return {
    now: () => t,
    setTimer: (fn, ms) => {
      const timer = { at: t + ms, fn }
      timers.push(timer)
      return () => void (timers = timers.filter((x) => x !== timer))
    },
    advance: (ms) => {
      t += ms
      const due = timers.filter((x) => x.at <= t).sort((a, b) => a.at - b.at)
      timers = timers.filter((x) => x.at > t)
      for (const x of due) x.fn()
    },
  }
}

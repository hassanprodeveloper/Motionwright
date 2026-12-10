import { join } from 'node:path'
import type { ElementResolver, OutputStore } from '../harness/ports'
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

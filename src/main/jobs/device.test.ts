import type * as Os from 'node:os'
import { describe, expect, it, vi } from 'vitest'
import { readDeviceInfo } from './lanes'

const GB = 1024 ** 3
const fake = vi.hoisted(() => ({
  availableParallelism: vi.fn(() => 6),
  cpus: vi.fn(() => Array.from({ length: 99 }, () => ({}))),
  totalmem: vi.fn(() => 16 * 1024 ** 3),
  freemem: vi.fn(() => 5 * 1024 ** 3),
}))

vi.mock('node:os', async () => {
  const actual = await vi.importActual<typeof Os>('node:os')
  return { ...actual, ...fake, default: { ...actual, ...fake } }
})

describe('AC-23 readDeviceInfo reads this machine through node:os', () => {
  it('uses availableParallelism (not cpus().length), totalmem and freemem', () => {
    expect(readDeviceInfo()).toEqual({ cpus: 6, totalMemBytes: 16 * GB, freeMemBytes: 5 * GB })
    expect(fake.availableParallelism).toHaveBeenCalled()
    expect(fake.cpus).not.toHaveBeenCalled()
  })
})

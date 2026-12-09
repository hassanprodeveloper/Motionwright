import { describe, expect, it } from 'vitest'
import { detectMachine } from './detect'

describe('detectMachine', () => {
  it('combines OS, RAM, free disk and GPU', async () => {
    const info = await detectMachine({
      platform: 'darwin',
      arch: 'arm64',
      totalmem: () => 16_000,
      freeDiskBytes: async () => 5_000,
      gpuName: async () => 'Apple M2',
    })
    expect(info).toEqual({
      os: 'darwin',
      arch: 'arm64',
      ramBytes: 16_000,
      freeDiskBytes: 5_000,
      gpu: 'Apple M2',
    })
  })

  it('omits the GPU when it cannot be read and survives a disk error', async () => {
    const info = await detectMachine({
      platform: 'win32',
      arch: 'x64',
      totalmem: () => 8_000,
      freeDiskBytes: async () => {
        throw new Error('nope')
      },
      gpuName: async () => undefined,
    })
    expect(info.gpu).toBeUndefined()
    expect(info.freeDiskBytes).toBe(0)
  })
})

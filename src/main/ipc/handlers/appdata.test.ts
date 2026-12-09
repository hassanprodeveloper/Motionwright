import { describe, expect, it, vi } from 'vitest'
import { ipcContract } from '@shared/ipc/contract'
import { appDataHandlers } from './appdata'

describe('app data channels', () => {
  it('are in the contract', () => {
    expect('app:dataFolder' in ipcContract).toBe(true)
    expect('app:revealDataFolder' in ipcContract).toBe(true)
  })

  it('returns the data folder path', async () => {
    const h = appDataHandlers({ path: '/data', reveal: vi.fn() })
    const out = await h['app:dataFolder'](undefined)
    expect(ipcContract['app:dataFolder'].output.parse(out)).toEqual({ path: '/data' })
  })

  it('reveals only the data folder', async () => {
    const reveal = vi.fn()
    await appDataHandlers({ path: '/data', reveal })['app:revealDataFolder'](undefined)
    expect(reveal).toHaveBeenCalledWith('/data')
  })
})

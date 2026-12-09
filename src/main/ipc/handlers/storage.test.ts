import { describe, expect, it, vi } from 'vitest'
import { ipcContract, ipcEvents } from '@shared/ipc/contract'
import type { StorageService } from '../../storage/service'
import { storageHandlers } from './storage'

const service = {
  usage: vi.fn(async () => ({ ok: 'usage' })),
  clearCaches: vi.fn(async () => ({ bytes: 1 })),
  clearHistory: vi.fn(async () => ({ bytes: 2, perGeneration: [] })),
  trashList: vi.fn(async () => []),
  trashRestore: vi.fn(async () => undefined),
  trashEmpty: vi.fn(async () => ({ bytes: 3 })),
  export: vi.fn(async () => ({ saved: true })),
  exportCancel: vi.fn(),
}

describe('storage channels', () => {
  it('declares the channels and the progress event', () => {
    for (const c of [
      'storage:usage',
      'storage:clearCaches',
      'storage:clearHistory',
      'storage:trashList',
      'storage:trashRestore',
      'storage:trashEmpty',
      'storage:export',
      'storage:exportCancel',
      'modules:remove',
    ])
      expect(c in ipcContract).toBe(true)
    expect('storage:exportProgress' in ipcEvents).toBe(true)
  })

  it('validates clear history input: ids or all, and dryRun required', () => {
    const { input } = ipcContract['storage:clearHistory']
    expect(input.safeParse({ ids: 'all', dryRun: true }).success).toBe(true)
    expect(input.safeParse({ ids: 'all' }).success).toBe(false)
  })
})

describe('storage handlers', () => {
  const handlers = storageHandlers(service as unknown as StorageService)

  it('passes each channel to the service', async () => {
    await handlers['storage:usage']({ fresh: true })
    expect(service.usage).toHaveBeenCalledWith(true)
    expect(await handlers['storage:clearCaches']({ dryRun: true })).toEqual({ bytes: 1 })
    expect(service.clearCaches).toHaveBeenCalledWith({ dryRun: true })
    await handlers['storage:clearHistory']({ ids: 'all', dryRun: true })
    expect(service.clearHistory).toHaveBeenCalledWith({ ids: 'all', dryRun: true })
    await handlers['storage:trashList']({})
    await handlers['storage:trashRestore']({ trashId: 't:x' })
    expect(service.trashRestore).toHaveBeenCalledWith('t:x')
    expect(await handlers['storage:trashEmpty']({ dryRun: true })).toEqual({ bytes: 3 })
    expect(await handlers['storage:export']({})).toEqual({ saved: true })
    await handlers['storage:exportCancel']({})
    expect(service.exportCancel).toHaveBeenCalled()
  })
})

import { describe, expect, it, vi } from 'vitest'
import { killTree } from './kill-tree'

describe('killTree', () => {
  it('kills the whole process group on macOS', () => {
    const killGroup = vi.fn()
    killTree({ pid: 42, kill: vi.fn() }, { platform: 'darwin', killGroup })
    expect(killGroup).toHaveBeenCalledWith(42)
  })
  it('uses taskkill on Windows', () => {
    const taskkill = vi.fn()
    killTree({ pid: 42, kill: vi.fn() }, { platform: 'win32', taskkill })
    expect(taskkill).toHaveBeenCalledWith(42)
  })
  it('falls back to killing the process when the group is gone', () => {
    const kill = vi.fn(() => true)
    killTree(
      { pid: 42, kill },
      {
        platform: 'darwin',
        killGroup: () => {
          throw new Error('ESRCH')
        },
      },
    )
    expect(kill).toHaveBeenCalled()
  })
})

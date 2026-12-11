import { describe, expect, it } from 'vitest'
import { createCatalog } from '../catalog'
import { fakeChecker } from '../catalog/fakes'
import { createDiscoveryPack } from '../discovery'
import { createRegistry, loadDefaultPacks } from '../registry'
import { MEMORY_CASES } from './cases-memory'
import { EXPECTED_CORE_TOOLS } from './expected-tools'

describe('spec 055 memory requests in the tool eval', () => {
  const discovery = createDiscoveryPack(() => {
    throw new Error('not run')
  })
  const registry = createRegistry([discovery, ...loadDefaultPacks()])
  const catalog = createCatalog({ registry, requirements: fakeChecker() })

  it('covers save, forget and read, each as a core tool', () => {
    expect(new Set(MEMORY_CASES.map(([, tool]) => tool))).toEqual(
      new Set(['memory_save', 'memory_forget', 'memory_read']),
    )
    for (const [, tool] of MEMORY_CASES) expect(EXPECTED_CORE_TOOLS).toContain(tool)
    const core = new Set(catalog.core().map((m) => m.name))
    for (const [, tool] of MEMORY_CASES) expect(core.has(tool)).toBe(true)
  })

  it('tools_find never needs to return a memory tool: no memory tool is in the search index', async () => {
    for (const [request] of MEMORY_CASES) {
      const names = (await catalog.find(request, { loaded: [], limit: 5 })).map((c) => c.name)
      expect(names.filter((n) => n.startsWith('memory_'))).toEqual([])
    }
  })
})

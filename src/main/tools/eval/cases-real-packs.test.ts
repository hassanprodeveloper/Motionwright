import { describe, expect, it } from 'vitest'
import { createCatalog } from '../catalog'
import { fakeChecker } from '../catalog/fakes'
import { createDiscoveryPack } from '../discovery'
import { createRegistry, loadDefaultPacks } from '../registry'
import { EXPECTED_CORE_TOOLS, EXPECTED_TOOLS } from './expected-tools'

describe('spec 048 search eval fixture against the real packs', () => {
  it('AC-36 the real packs ship every expected tool, and the expected core tools as core', () => {
    const tools = loadDefaultPacks().flatMap((p) => p.tools.map((t) => t.manifest))
    const byName = new Map(tools.map((m) => [m.name, m]))
    for (const n of Object.values(EXPECTED_TOOLS).flat()) expect(byName.get(n)?.core).toBe(false)
    for (const n of EXPECTED_CORE_TOOLS) expect(byName.get(n)?.core).toBe(true)
  })

  it('AC-36 the core set is exactly discovery + EXPECTED_CORE_TOOLS (12)', () => {
    const discovery = createDiscoveryPack(() => {
      throw new Error('not run')
    })
    const registry = createRegistry([discovery, ...loadDefaultPacks()])
    const catalog = createCatalog({ registry, requirements: fakeChecker() })
    const core = new Set(catalog.core().map((m) => m.name))
    const expected = new Set(['tools_find', 'tools_load', 'tools_run', ...EXPECTED_CORE_TOOLS])
    expect(core).toEqual(expected)
    expect(core.size).toBe(12)
  })

  it('AC-36 the real packs ship no non-core tools beyond EXPECTED_TOOLS (review m6)', () => {
    const live = loadDefaultPacks()
      .flatMap((p) => p.tools.map((t) => t.manifest))
      .filter((m) => !m.core)
      .map((m) => m.name)
    expect(new Set(live)).toEqual(new Set(Object.values(EXPECTED_TOOLS).flat()))
  })
})

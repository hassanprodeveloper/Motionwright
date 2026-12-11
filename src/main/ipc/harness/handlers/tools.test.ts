import { describe, expect, it } from 'vitest'
import { fixtureCatalog } from '../../../tools/catalog/catalog-fixture'
import { toolsHandlers } from './tools'

describe('spec 048 tools IPC handler', () => {
  it('AC-38 tools:list answers with the pack statuses', async () => {
    const { registry, catalog } = fixtureCatalog(['speech'])
    const list = await toolsHandlers({ registry, catalog })['tools:list']({})
    expect(list.map((p) => p.id)).toEqual(['audio', 'image-design', 'studio', 'video'])
    expect(list[0]?.availability.state).toBe('missing')
  })
})

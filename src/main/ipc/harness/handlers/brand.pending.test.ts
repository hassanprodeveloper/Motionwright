import { randomUUID } from 'node:crypto'
import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { brandContract } from '@shared/ipc/harness/contract-brand'
import { createBrandKitStore } from '../../../tools/packs/brand-kit/store'
import { draftKit } from '../../../verify/testing/fixtures'
import { brandHandlers } from './brand'

describe('AC-27 brand viewer IPC handlers', () => {
  it('list, get and delete go through the store and match the contract', async () => {
    const store = createBrandKitStore(await mkdtemp(join(tmpdir(), 'mw-data-')))
    const kit = await store.create(draftKit())
    const h = brandHandlers(store)
    const list = brandContract['brand:list'].output.parse(await h['brand:list']())
    expect(list).toEqual([expect.objectContaining({ id: kit.id, name: 'Acme' })])
    expect(brandContract['brand:get'].output.parse(await h['brand:get']({ id: kit.id }))).toEqual(
      kit,
    )
    expect(await h['brand:get']({ id: randomUUID() })).toBeNull()
    expect(await h['brand:delete']({ id: kit.id })).toEqual({ deleted: true })
    expect(await h['brand:delete']({ id: kit.id })).toEqual({ deleted: false })
  })
})

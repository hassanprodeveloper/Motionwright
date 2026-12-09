import { describe, expect, it } from 'vitest'
import type { MessageBlock } from '@shared/blocks'
import { ipcContract } from '@shared/ipc/contract'
import { createActivityService } from '../../activity/service'
import { activityHandlers } from './activity'

const ids = ['11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-222222222222']
const chats: Record<string, MessageBlock[]> = {
  [ids[0]!]: [{ type: 'progress', id: 'p', at: 100, stage: 'final', state: 'done' }],
  [ids[1]!]: [{ type: 'progress', id: 'q', at: 200, stage: 'draft', state: 'failed' }],
}
const store = {
  list: async () => ids.map((id, i) => ({ id, title: `G${i}` }) as never),
  readChat: async (id: string) => chats[id] ?? [],
}

describe('activity:list', () => {
  it('is in the contract and returns valid runs across generations, newest first', async () => {
    expect('activity:list' in ipcContract).toBe(true)
    const out = await activityHandlers(createActivityService(store))['activity:list'](undefined)
    const parsed = ipcContract['activity:list'].output.parse(out)
    expect(parsed.map((r) => r.generationTitle)).toEqual(['G1', 'G0'])
  })

  it('skips a generation whose chat cannot be read', async () => {
    const broken = {
      ...store,
      readChat: async (id: string) => {
        if (id === ids[0]) throw new Error('corrupt')
        return chats[id] ?? []
      },
    }
    const out = await createActivityService(broken).list()
    expect(out).toHaveLength(1)
  })
})

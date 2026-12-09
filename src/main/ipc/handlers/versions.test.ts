import { describe, expect, it } from 'vitest'
import { makeChat } from '../../chat/chat-kit'
import { versionHandlers } from './versions'

describe('version handlers', () => {
  it('lists, describes and rolls back versions', async () => {
    const kit = await makeChat()
    await kit.finishV1()
    await kit.chat.send(kit.id, { kind: 'text', text: 'Change' })
    const h = versionHandlers(kit.versions, kit.chat)
    expect((await h['versions:list']({ id: kit.id })).map((v) => v.id)).toEqual(['v2', 'v1'])
    const detail = await h['versions:detail']({ id: kit.id, versionId: 'v1' })
    expect(detail.settings).toMatchObject({ kind: 'video', destination: 'youtube-short' })
    expect(detail.files).toContain('output.mp4')
    expect(detail.files).toContain('composition/index.html')
    expect((await h['versions:rollback']({ id: kit.id, to: 'v1' })).map((v) => v.id)).toEqual([
      'v1',
    ])
  })
  it('rejects an unknown version', async () => {
    const kit = await makeChat()
    const h = versionHandlers(kit.versions, kit.chat)
    await expect(h['versions:detail']({ id: kit.id, versionId: 'v7' })).rejects.toThrow(/exist/i)
  })
})

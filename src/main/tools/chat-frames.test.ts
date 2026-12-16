import { mkdtemp, mkdir, writeFile, readdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { ChatBlock } from '@shared/chat-blocks'
import { postFrames } from './chat-frames'

const SID = '11111111-1111-4111-8111-111111111111'

async function setup() {
  const dir = await mkdtemp(join(tmpdir(), 'frames-'))
  await mkdir(join(dir, 'work'), { recursive: true })
  const blocks: ChatBlock[] = []
  const ctx = {
    sessionDir: dir,
    session: { id: SID } as never,
    emit: async (b: ChatBlock) => {
      blocks.push(b)
      return 'id'
    },
  }
  return { dir, ctx, blocks }
}

describe('AC-4 postFrames', () => {
  it('copies images into progress/ and posts a frames block with app-media urls', async () => {
    const { dir, ctx, blocks } = await setup()
    await writeFile(join(dir, 'work', 'a.png'), 'x')
    const r = await postFrames(ctx, {
      title: 'Scenes',
      files: [{ path: 'work/a.png', label: '0:01' }],
    })
    expect(r).toEqual({ ok: true, shown: 1 })
    expect(blocks[0]).toMatchObject({ type: 'frames', title: 'Scenes' })
    const item = (blocks[0] as Extract<ChatBlock, { type: 'frames' }>).items[0]
    expect(item?.url).toMatch(new RegExp(`^app-media://progress/${SID}/[\\w.%-]+a\\.png$`))
    expect(item?.label).toBe('0:01')
    expect(await readdir(join(dir, 'progress'))).toHaveLength(1)
  })
  it('refuses a path outside the session folder', async () => {
    const { ctx, blocks } = await setup()
    const r = await postFrames(ctx, { title: 't', files: [{ path: '/etc/hosts' }] })
    expect(r.ok).toBe(false)
    expect(blocks).toHaveLength(0)
  })
  it('refuses non-images and more than 12 files', async () => {
    const { dir, ctx } = await setup()
    await writeFile(join(dir, 'work', 'a.html'), 'x')
    expect((await postFrames(ctx, { title: 't', files: [{ path: 'work/a.html' }] })).ok).toBe(false)
    const many = Array.from({ length: 13 }, () => ({ path: 'work/a.png' }))
    expect((await postFrames(ctx, { title: 't', files: many })).ok).toBe(false)
  })
})

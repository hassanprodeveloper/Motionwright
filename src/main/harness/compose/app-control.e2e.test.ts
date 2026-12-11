import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { FakeStep } from '../../engine/fake'
import { buildKit } from './e2e-kit'

const run = (name: string, input: unknown): FakeStep => ({
  tool: 'tools_run',
  input: { name, input },
})

describe('agent controls the app end to end (spec 056)', () => {
  it('deletes an output only after the card click, into the trash, once', async () => {
    const target: { sessionId: string; outputId: string } = { sessionId: '', outputId: '' }
    const kit = await buildKit((_turn, i) =>
      i === 0
        ? [
            { tool: 'tools_load', input: { names: ['app_outputs'] } },
            run('app_outputs', { action: 'delete_output', args: target }),
            { stream: 'Asked.' },
          ]
        : [{ stream: 'ok' }],
    )
    const id = (await kit.h['sessions:create']({})).session.id
    const file = join(kit.root, 'teaser.png')
    await writeFile(file, 'png')
    const out = await kit.harness.outputs.create({
      sessionId: id,
      kind: 'image',
      title: 'Teaser',
      files: [file],
    })
    Object.assign(target, { sessionId: id, outputId: out.id })

    await kit.send(id, 'delete the teaser')
    await kit.harness.runner.idle(id)

    expect(await kit.harness.outputs.get(id, out.id)).toBeDefined()
    const card = (await kit.blocks(id)).findLast((b) => b.type === 'confirm')
    if (card?.type !== 'confirm') throw new Error('no confirmation card')
    expect(card).toMatchObject({ state: 'pending', description: expect.stringContaining('Teaser') })

    const click = { sessionId: id, blockId: card.id, token: card.token }
    expect(await kit.h['app:confirm']({ ...click, decision: 'approve' })).toMatchObject({
      state: 'done',
    })
    expect(await kit.harness.outputs.get(id, out.id)).toBeUndefined()
    expect(await kit.h['storage:trashList']()).toHaveLength(1)
    expect((await kit.blocks(id)).findLast((b) => b.type === 'confirm')).toMatchObject({
      state: 'done',
    })
    const activity = await kit.h['activity:list']({ sessionId: id })
    expect(activity.find((r) => r.kind === 'action')).toMatchObject({ actor: 'user' })

    expect(await kit.h['app:confirm']({ ...click, decision: 'approve' })).toMatchObject({
      state: 'expired',
    })
  })

  it('a safe action runs at once and is logged for the agent', async () => {
    const kit = await buildKit((_turn, i) =>
      i === 0
        ? [
            { tool: 'tools_load', input: { names: ['app_navigate'] } },
            run('app_navigate', { action: 'open', args: { to: 'page', page: 'storage' } }),
            { stream: 'Opened.' },
          ]
        : [{ stream: 'ok' }],
    )
    const id = await kit.create('open storage')
    await kit.harness.runner.idle(id)
    const activity = await kit.h['activity:list']({ sessionId: id })
    expect(activity.find((r) => r.kind === 'action')).toMatchObject({ actor: 'agent' })
  })
})

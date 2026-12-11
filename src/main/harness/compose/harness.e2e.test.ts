import { describe, expect, it } from 'vitest'
import type { FakeStep } from '../../engine/fake'
import { buildKit, until } from './e2e-kit'

const STATUS: FakeStep = { tool: 'studio_note', input: { text: 'Launch video for small bakeries' } }

describe('harness end to end (fake engine, real MCP server)', () => {
  it('send, tool call, blocks, done', async () => {
    const kit = await buildKit([STATUS, { stream: 'Noted.' }])
    const id = await kit.create('Make a launch video')
    await kit.harness.runner.idle(id)

    const types = (await kit.blocks(id)).map((b) => b.type)
    expect(types).toEqual(expect.arrayContaining(['text', 'tool-call', 'turn']))
    const turn = (await kit.blocks(id)).findLast((b) => b.type === 'turn')
    expect(turn).toMatchObject({ state: 'done' })
    const call = (await kit.blocks(id)).find((b) => b.type === 'tool-call')
    expect(call).toMatchObject({ name: 'studio_note', state: 'done' })
    const session = await kit.harness.store.get(id)
    expect(session?.status).toBe('done')
    expect(session?.unread).toBe(true)
  })

  it('a second turn resumes the saved engine session', async () => {
    const kit = await buildKit([{ stream: 'Hi.' }])
    const id = await kit.create('First')
    await kit.harness.runner.idle(id)
    await kit.send(id, 'Second')
    await kit.harness.runner.idle(id)

    const [first, second] = kit.fake.turns
    expect(first?.newEngineSessionId).toBeTruthy()
    expect(second?.engineSessionId).toBe(first?.newEngineSessionId)
  })

  it('a cancelled first turn still leaves a session to continue', async () => {
    const kit = await buildKit((_turn, i) => (i === 0 ? [{ hang: true }] : [{ stream: 'Back.' }]))
    const id = await kit.create('First')
    await until(async () => kit.fake.turns.length === 1)
    await kit.h['chat:cancel']({ id })
    await kit.harness.runner.idle(id)
    await kit.send(id, 'Again')
    await kit.harness.runner.idle(id)

    expect(kit.fake.turns[1]?.engineSessionId).toBe(kit.fake.turns[0]?.newEngineSessionId)
  })

  it('a lost engine session is rebuilt from the saved chat', async () => {
    const kit = await buildKit((turn, i) =>
      i === 0
        ? [{ stream: 'Sure, blue it is.' }]
        : turn.engineSessionId
          ? [{ fail: 'gone', code: 'session-lost' }]
          : [{ stream: 'Continuing.' }],
    )
    const id = await kit.create('Use blue')
    await kit.harness.runner.idle(id)
    await kit.send(id, 'Go on')
    await kit.harness.runner.idle(id)

    const rebuilt = kit.fake.turns.at(-1)
    expect(rebuilt?.engineSessionId).toBeUndefined()
    expect(rebuilt?.transcript).toContain('Use blue')
  })

  it('deleting a session moves it to the trash', async () => {
    const kit = await buildKit([{ stream: 'Hi.' }])
    const id = await kit.create('Delete me')
    await kit.harness.runner.idle(id)
    await kit.h['sessions:delete']({ id })

    expect(await kit.harness.store.get(id)).toBeUndefined()
    const trash = await kit.h['storage:trashList']()
    expect(trash).toMatchObject([{ kind: 'session', name: expect.stringContaining('Delete me') }])
    expect(await kit.h['sessions:list']()).toEqual([])
    await kit.h['storage:trashRestore']({ trashId: trash[0]!.id })
    expect(await kit.h['sessions:list']()).toMatchObject([{ id }])
  })
})

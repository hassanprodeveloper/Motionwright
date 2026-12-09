import { beforeEach, describe, expect, it } from 'vitest'
import { makeChat } from './chat-kit'

let kit: Awaited<ReturnType<typeof makeChat>>
beforeEach(async () => {
  kit = await makeChat()
})

describe('edit turns after a final version', () => {
  it('a new message after v1 is final builds v2 with the request, and leaves v1 alone', async () => {
    await kit.finishV1()
    await kit.chat.send(kit.id, { kind: 'text', text: 'Make the intro slower' })
    const [v2, v1] = await kit.versions.list(kit.id)
    expect(v2).toMatchObject({ id: 'v2', stage: 'draft', request: 'Make the intro slower' })
    expect(v1).toMatchObject({ id: 'v1', stage: 'final' })
    expect(v1?.request).toBeUndefined()
    expect(await kit.blocks()).toContainEqual(
      expect.objectContaining({ type: 'result', versionId: 'v2', stage: 'draft' }),
    )
  })

  it('needs no new plan approval', async () => {
    await kit.finishV1()
    await kit.chat.send(kit.id, { kind: 'text', text: 'Another change' })
    expect((await kit.blocks()).filter((b) => b.type === 'plan')).toHaveLength(1)
    expect((await kit.versions.current(kit.id))?.id).toBe('v2')
  })

  it('request changes on the final stores the note as feedback by code and as the request', async () => {
    await kit.finishV1()
    await kit.decide('changes-requested', 'Bigger title')
    expect(await kit.store.readFeedback(kit.id)).toEqual(['Bigger title'])
    expect((await kit.versions.current(kit.id))?.request).toBe('Bigger title')
    expect(kit.turns.at(-1)?.prompt).toMatch(/final video.*Bigger title/s)
  })

  it('approving the v2 draft renders the v2 final and v1 stays untouched', async () => {
    await kit.finishV1()
    await kit.chat.send(kit.id, { kind: 'text', text: 'Change it' })
    await kit.decide('approved')
    const [v2, v1] = await kit.versions.list(kit.id)
    expect(v2).toMatchObject({ id: 'v2', stage: 'final', outputFile: 'versions/v2/output.mp4' })
    expect(v1).toMatchObject({ id: 'v1', outputFile: 'versions/v1/output.mp4' })
  })

  it('a failed edit render never creates a version or changes the current one', async () => {
    await kit.finishV1()
    const failing = await makeFailing()
    await failing.chat.send(failing.id, { kind: 'text', text: 'x' })
    expect((await failing.versions.list(failing.id)).map((v) => v.id)).toEqual(['v1'])
    expect((await failing.versions.current(failing.id))?.stage).toBe('final')
  })
})

/** Same flow, but the renderer fails every edit render. */
async function makeFailing() {
  const k = await makeChat()
  await k.finishV1()
  const { createRenderQueue } = await import('../render/queue')
  const { createFakeRenderer } = await import('../render/fake')
  const { createChatService } = await import('./service')
  const { createFakeAgent } = await import('../agent/fake')
  const { build } = await import('./chat-kit')
  const chat = createChatService({
    store: k.store,
    versions: k.versions,
    agent: { runTurn: (t) => createFakeAgent([...build]).runTurn(t) },
    isReady: async () => true,
    emit: () => undefined,
    queue: createRenderQueue(createFakeRenderer([{ fail: 'boom' }])),
  })
  return { ...k, chat }
}

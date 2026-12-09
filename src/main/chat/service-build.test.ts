import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import type { MessageBlock } from '@shared/blocks'
import { createFakeAgent } from '../agent/fake'
import type { FakeStep } from '../agent/fake'
import type { Agent, AgentTurn } from '../agent/port'
import { createGenerationStore } from '../generations/store'
import type { GenerationStore } from '../generations/store'
import { createFakeRenderer } from '../render/fake'
import type { FakeRenderStep } from '../render/fake'
import { createRenderQueue } from '../render/queue'
import { createVersionStore } from '../versions/store'
import type { VersionStore } from '../versions/store'
import { createChatService } from './service'

let store: GenerationStore
let versions: VersionStore
let id: string
let turns: AgentTurn[]
let renders: FakeRenderStep[][]

beforeEach(async () => {
  store = createGenerationStore(await mkdtemp(join(tmpdir(), 'mw-build-chat-')))
  versions = createVersionStore(store.folder)
  id = (await store.create({ kind: 'video', destination: 'youtube-short', title: 'T' })).id
  turns = []
  renders = []
})

const html = { files: [{ path: 'index.html', content: '<p/>' }] }
const build: FakeStep[] = [
  { tool: 'write_files', input: html },
  { tool: 'render', input: {} },
]
const plan: FakeStep = {
  tool: 'show_plan',
  input: { title: 'P', summary: 's', steps: [{ title: 'a' }] },
}

/** Agent that shows a plan on the first turn, then runs `after` on every later turn. */
const agent = (after: FakeStep[]): Agent => ({
  runTurn: (t) => (turns.push(t), createFakeAgent(turns.length === 1 ? [plan] : after).runTurn(t)),
})
let n: number
const make = (a: Agent) => {
  n = 0
  return createChatService({
    store,
    agent: a,
    isReady: async () => true,
    emit: () => undefined,
    versions,
    queue: createRenderQueue(
      createFakeRenderer(() => renders[Math.min(n++, renders.length - 1)] ?? []),
    ),
  })
}
const blocks = async (): Promise<MessageBlock[]> =>
  (await store.readChat(id)).filter((b) => b.type !== 'turn')
const types = async () => (await blocks()).filter((b) => b.type !== 'turn').map((b) => b.type)
const planThenApprove = async (chat: ReturnType<typeof make>) => {
  await chat.send(id, { kind: 'text', text: 'plan it' })
  const p = (await blocks()).find((b) => b.type === 'plan')
  await chat.send(id, { kind: 'plan-decision', planId: p?.id ?? '', decision: 'approved' })
}
const decide = async (
  chat: ReturnType<typeof make>,
  decision: 'approved' | 'changes-requested',
  note?: string,
) => {
  const r = (await blocks()).findLast((b) => b.type === 'result')
  await chat.send(id, { kind: 'result-decision', resultId: r?.id ?? '', decision, note })
}

describe('build flow in the chat', () => {
  it('approving the plan starts a build turn that renders a draft v1', async () => {
    renders = [[{ progress: 0.5 }]]
    const chat = make(agent([...build, { say: 'Draft ready' }]))
    await planThenApprove(chat)
    expect(turns[1]?.prompt).toMatch(/write the composition.*render/i)
    expect(await types()).toEqual(['text', 'plan', 'progress', 'result', 'text'])
    expect((await versions.current(id))?.stage).toBe('draft')
  })

  it('fixes a failed render inside the same turn without any error block', async () => {
    renders = [[{ fail: 'ReferenceError' }], []]
    const chat = make(agent([...build, ...build]))
    await planThenApprove(chat)
    const log = await blocks()
    expect(log.some((b) => b.type === 'error')).toBe(false)
    expect(log.filter((b) => b.type === 'progress')).toHaveLength(2)
    expect(log.find((b) => b.type === 'progress')).toMatchObject({ state: 'retrying' })
    expect(turns).toHaveLength(2)
  })

  it('after the capped retries shows Retry, which re-renders without a new agent turn', async () => {
    renders = [[{ fail: 'bad' }], [{ fail: 'bad' }], [{ fail: 'bad' }], []]
    const chat = make(agent([...build, ...build, ...build]))
    await planThenApprove(chat)
    expect((await blocks()).at(-1)).toMatchObject({ type: 'error', canRetry: true })
    await chat.retry(id)
    expect(turns).toHaveLength(2)
    expect((await blocks()).at(-1)).toMatchObject({ type: 'result', stage: 'draft' })
  })

  it('approving the draft renders the final with no agent turn', async () => {
    const chat = make(agent(build))
    await planThenApprove(chat)
    await decide(chat, 'approved')
    expect(turns).toHaveLength(2)
    expect((await blocks()).at(-1)).toMatchObject({
      type: 'result',
      stage: 'final',
      file: 'versions/v1/output.mp4',
    })
    expect((await versions.current(id))?.stage).toBe('final')
    expect(await store.readDecisions(id)).toEqual(['Plan approved', 'Draft approved'])
  })

  it('a failed final shows Retry and Retry runs the final again', async () => {
    renders = [[], [{ fail: 'disk full' }], []]
    const chat = make(agent(build))
    await planThenApprove(chat)
    await decide(chat, 'approved')
    expect((await blocks()).at(-1)).toMatchObject({
      type: 'error',
      message: expect.stringContaining('disk full'),
    })
    expect((await versions.current(id))?.stage).toBe('draft')
    await chat.retry(id)
    expect((await blocks()).at(-1)).toMatchObject({ type: 'result', stage: 'final' })
  })

  it('requested draft changes go to the agent as a new turn with the note', async () => {
    const chat = make(agent(build))
    await planThenApprove(chat)
    await decide(chat, 'changes-requested', 'Slower intro')
    expect(turns[2]?.prompt).toContain('Slower intro')
    expect(await store.readFeedback(id)).toEqual(['Slower intro'])
    expect((await versions.current(id))?.stage).toBe('draft')
  })

  it('cancel stops a running render and ends the block as cancelled', async () => {
    renders = [[{ hang: true }]]
    const chat = make(agent(build))
    const pending = planThenApprove(chat)
    await new Promise((r) => setTimeout(r, 80))
    chat.cancel(id)
    await pending
    expect((await blocks()).find((b) => b.type === 'progress')).toMatchObject({
      state: 'cancelled',
    })
    expect(await versions.current(id)).toBeUndefined()
  })

  it('marks a render left running by a closed app as interrupted, with Retry', async () => {
    await store.appendChat(id, {
      op: 'add',
      block: { type: 'progress', id: 'p1', stage: 'final', state: 'running', fraction: 0.4 },
    })
    const chat = make(agent([]))
    const log = await chat.open(id)
    expect(log.find((b) => b.id === 'p1')).toMatchObject({ state: 'interrupted' })
    await chat.retryRender(id)
    expect((await blocks()).at(-1)).toMatchObject({ type: 'error' }) // no draft exists, so the final cannot be made
  })
})

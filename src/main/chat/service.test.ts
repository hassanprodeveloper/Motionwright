import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import type { ChatEvent } from '@shared/chat'
import { createFakeAgent } from '../agent/fake'
import type { FakeStep } from '../agent/fake'
import type { Agent, AgentTurn } from '../agent/port'
import { createGenerationStore } from '../generations/store'
import type { GenerationStore } from '../generations/store'
import { createFakeRenderer } from '../render/fake'
import { createRenderQueue } from '../render/queue'
import { createVersionStore } from '../versions/store'
import { createChatService } from './service'

let store: GenerationStore
let id: string
let events: ChatEvent[]

beforeEach(async () => {
  store = createGenerationStore(await mkdtemp(join(tmpdir(), 'mw-chat-')))
  id = (await store.create({ kind: 'video', destination: 'youtube-short', title: 'T' })).id
  events = []
})

const make = (agent: Agent, ready = true) =>
  createChatService({
    store,
    agent,
    isReady: async () => ready,
    emit: (e) => void events.push(e),
    versions: createVersionStore(store.folder),
    queue: createRenderQueue(createFakeRenderer()),
  })

const scripted = (steps: FakeStep[], seen: AgentTurn[] = []): Agent => {
  const inner = createFakeAgent(steps, 'sess-1')
  return { runTurn: (t) => (seen.push(t), inner.runTurn(t)) }
}

describe('chat service', () => {
  it('opens with the app-drawn start form, once', async () => {
    const chat = make(scripted([]))
    expect((await chat.open(id)).map((b) => b.id)).toEqual(['start-form'])
    expect(await chat.open(id)).toHaveLength(1)
  })

  it('opening twice at the same time still draws the start form once', async () => {
    const chat = make(scripted([]))
    const [a, b] = await Promise.all([chat.open(id), chat.open(id)])
    expect(a).toHaveLength(1)
    expect(b).toHaveLength(1)
  })

  it('submitting the start form saves settings, marks it submitted and sends it to the agent', async () => {
    const seen: AgentTurn[] = []
    const chat = make(scripted([{ say: 'Great, a few questions…' }], seen))
    await chat.open(id)
    await chat.send(id, {
      kind: 'form',
      formId: 'start-form',
      values: { description: 'Launch teaser', style: '', voice: 'sample:arlo', music: true },
    })
    expect(await store.readSettings(id)).toMatchObject({
      description: 'Launch teaser',
      voice: 'sample:arlo',
      music: 'generated',
      style: null,
    })
    const chatLog = (await store.readChat(id)).filter((b) => b.type !== 'turn')
    expect(chatLog[0]).toMatchObject({ type: 'form', isSubmitted: true })
    expect(chatLog.at(-1)).toMatchObject({
      type: 'text',
      role: 'agent',
      text: 'Great, a few questions…',
    })
    expect(seen[0]?.prompt).toContain('Describe it: Launch teaser')
    expect(seen[0]?.context).toContain('Kind: video (locked)')
  })

  it('adds the user text, runs the turn and reports thinking then idle', async () => {
    const chat = make(scripted([{ say: 'Hi' }]))
    await chat.send(id, { kind: 'text', text: 'Hello' })
    const log = (await store.readChat(id)).filter((b) => b.type !== 'turn')
    expect(log.map((b) => (b.type === 'text' ? `${b.role}:${b.text}` : b.type))).toEqual([
      'user:Hello',
      'agent:Hi',
    ])
    const statuses = events.flatMap((e) => (e.type === 'status' ? [e.status] : []))
    expect(statuses).toEqual(['thinking', 'idle'])
  })

  it('tool calls become blocks and a plan decision is recorded', async () => {
    const chat = make(
      scripted([
        { tool: 'show_plan', input: { title: 'Plan', summary: 's', steps: [{ title: 'Intro' }] } },
      ]),
    )
    await chat.send(id, { kind: 'text', text: 'plan it' })
    const plan = (await store.readChat(id)).find((b) => b.type === 'plan')
    expect(plan).toBeDefined()
    await chat.send(id, { kind: 'plan-decision', planId: plan?.id ?? '', decision: 'approved' })
    expect((await store.readChat(id)).find((b) => b.type === 'plan')).toMatchObject({
      decision: 'approved',
    })
    expect(await store.readDecisions(id)).toEqual(['Plan approved'])
  })

  it('requested plan changes go to the feedback log', async () => {
    const chat = make(
      scripted([
        { tool: 'show_plan', input: { title: 'P', summary: 's', steps: [{ title: 'a' }] } },
      ]),
    )
    await chat.send(id, { kind: 'text', text: 'plan it' })
    const plan = (await store.readChat(id)).find((b) => b.type === 'plan')
    await chat.send(id, {
      kind: 'plan-decision',
      planId: plan?.id ?? '',
      decision: 'changes-requested',
      note: 'Shorter intro',
    })
    expect(await store.readFeedback(id)).toEqual(['Shorter intro'])
  })

  it('keeps the session id and continues it on the next turn', async () => {
    const seen: AgentTurn[] = []
    const chat = make(scripted([{ say: 'ok' }], seen))
    await chat.send(id, { kind: 'text', text: 'one' })
    await chat.send(id, { kind: 'text', text: 'two' })
    expect(seen[0]?.sessionId).toBeUndefined()
    expect(seen[1]?.sessionId).toBe('sess-1')
  })

  it('rebuilds a lost session once, from state files and the transcript', async () => {
    const seen: AgentTurn[] = []
    let first = true
    const agent: Agent = {
      runTurn: (t) => {
        seen.push(t)
        const steps: FakeStep[] =
          first && t.sessionId ? [{ fail: 'gone', code: 'session-lost' }] : [{ say: 'rebuilt' }]
        first = false
        return createFakeAgent(steps, 'sess-2').runTurn(t)
      },
    }
    const chat = make(agent)
    await store.saveSessionId(id, 'old')
    await chat.send(id, { kind: 'text', text: 'hello again' })
    expect(seen).toHaveLength(2)
    expect(seen[1]?.sessionId).toBeUndefined()
    expect(seen[1]?.transcript).toContain('User: hello again')
    expect((await store.get(id))?.sessionId).toBe('sess-2')
  })

  it('shows an error block with retry, and retry runs the same message again', async () => {
    let fail = true
    const seen: AgentTurn[] = []
    const agent: Agent = {
      runTurn: (t) => (
        seen.push(t),
        createFakeAgent(fail ? [{ fail: 'boom' }] : [{ say: 'fine' }]).runTurn(t)
      ),
    }
    const chat = make(agent)
    await chat.send(id, { kind: 'text', text: 'go' })
    expect((await store.readChat(id)).filter((b) => b.type !== 'turn').at(-1)).toMatchObject({
      type: 'error',
      message: 'boom',
      canRetry: true,
    })
    fail = false
    await chat.retry(id)
    expect((await store.readChat(id)).filter((b) => b.type !== 'turn').at(-1)).toMatchObject({
      type: 'text',
      text: 'fine',
    })
    expect(seen[1]?.prompt).toBe('go')
  })

  it('does not call the agent when Claude is not ready', async () => {
    const seen: AgentTurn[] = []
    const chat = make(scripted([], seen), false)
    await chat.send(id, { kind: 'text', text: 'go' })
    expect(seen).toHaveLength(0)
    expect((await store.readChat(id)).filter((b) => b.type !== 'turn').at(-1)).toMatchObject({
      type: 'error',
      message: expect.stringMatching(/claude/i),
    })
  })

  it('cancel stops the turn without an error block', async () => {
    const chat = make(scripted([{ hang: true }]))
    const pending = chat.send(id, { kind: 'text', text: 'go' })
    await new Promise((r) => setTimeout(r, 30))
    chat.cancel(id)
    await pending
    expect((await store.readChat(id)).some((b) => b.type === 'error')).toBe(false)
    expect(events.at(-1)).toMatchObject({ type: 'status', status: 'idle' })
  })

  it('refuses an answer to a block while a turn is running (typed text steers instead, spec 024)', async () => {
    const chat = make(scripted([{ hang: true }]))
    const first = chat.send(id, { kind: 'text', text: 'one' })
    await new Promise((r) => setTimeout(r, 30))
    await expect(
      chat.send(id, { kind: 'choice', choicesId: 'c', selected: ['a'] }),
    ).rejects.toThrow(/running/i)
    chat.cancel(id)
    await first
  })
})

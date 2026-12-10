import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { ChatEvent } from '@shared/chat'
import { createFakeAgent } from '../agent/fake'
import type { FakeStep } from '../agent/fake'
import type { Agent, AgentTurn } from '../agent/port'
import { createBrandChat } from './chat'
import type { BrandChat } from './chat'
import { createBrandSessionStore } from './store'
import type { BrandSessionStore } from './store'

let base: string
let store: BrandSessionStore
let events: ChatEvent[]
let id: string
beforeEach(async () => {
  base = await mkdtemp(join(tmpdir(), 'mw-bc-'))
  store = createBrandSessionStore({ root: join(base, 's'), trashRoot: join(base, 't') })
  id = (await store.create({ kitId: null })).id
  events = []
})
afterEach(() => rm(base, { recursive: true, force: true }))

const scripted = (steps: FakeStep[], seen: AgentTurn[] = []): Agent => {
  const inner = createFakeAgent(steps, 'sess-1')
  return { runTurn: (t) => (seen.push(t), inner.runTurn(t)) }
}
const make = (agent: Agent, ready = true): BrandChat =>
  createBrandChat({
    store,
    agent,
    isReady: () => Promise.resolve(ready),
    emit: (e) => void events.push(e),
    context: () => Promise.resolve('CTX'),
    tools: () => ({ call: () => Promise.resolve({ ok: true, message: 'ok' }) }),
  })

describe('brand chat', () => {
  it('opens empty: no start form for a new session', async () => {
    const chat = make(scripted([]))
    expect(await chat.open(id)).toEqual([])
  })
  it('runs a turn in the brand-kit scope with the draft context and the session folder', async () => {
    const seen: AgentTurn[] = []
    const chat = make(scripted([{ say: 'Hello' }], seen))
    await chat.send(id, { kind: 'text', text: 'a bakery' })
    expect(seen[0]).toMatchObject({
      scope: 'brand-kit',
      context: 'CTX',
      prompt: 'a bakery',
      workingDir: store.folder(id),
    })
    const blocks = await chat.history(id)
    expect(blocks.map((b) => (b.type === 'text' ? `${b.role}:${b.text}` : b.type))).toEqual([
      'user:a bakery',
      'agent:Hello',
      'turn',
    ])
    expect((await store.get(id))?.sessionId).toBe('sess-1')
  })
  it('still answers the start form of an older session', async () => {
    const seen: AgentTurn[] = []
    await store.appendChat(id, {
      op: 'add',
      block: {
        type: 'form',
        id: 'brand-start',
        title: 'Tell me',
        fields: [{ kind: 'text', name: 'description', label: 'D' }],
        submitLabel: 'Start',
        isSubmitted: false,
      },
    })
    const chat = make(scripted([], seen))
    await chat.send(id, {
      kind: 'form',
      formId: 'brand-start',
      values: { description: 'cosy bakery', website: 'https://acme.example' },
    })
    expect(seen[0]?.prompt).toContain('cosy bakery')
    expect((await chat.history(id)).find((b) => b.id === 'brand-start')).toMatchObject({
      isSubmitted: true,
    })
  })
  it('validates and records the answers of a questions card, then runs a turn', async () => {
    const seen: AgentTurn[] = []
    await store.appendChat(id, {
      op: 'add',
      block: {
        type: 'questions',
        id: 'q1',
        questions: [
          {
            id: 'tone',
            header: 'Tone',
            question: 'Which tone?',
            options: [
              { id: 'warm', label: 'Warm', recommended: true, reason: 'Fits a bakery' },
              { id: 'bold', label: 'Bold' },
            ],
            allowOther: true,
          },
        ],
      },
    })
    const chat = make(scripted([], seen))
    await chat.send(id, {
      kind: 'questions',
      questionsId: 'q1',
      answers: [{ questionId: 'tone', optionIds: ['warm'] }],
    })
    expect((await chat.history(id)).find((b) => b.id === 'q1')).toMatchObject({
      answers: [{ questionId: 'tone', optionIds: ['warm'] }],
    })
    expect(seen).toHaveLength(1)
    await chat.send(id, {
      kind: 'questions',
      questionsId: 'q1',
      answers: [{ questionId: 'tone', optionIds: ['bold'] }],
    })
    expect(seen).toHaveLength(1) // already answered: refused, agent not run
  })
  it('queues a message typed during a turn and runs it next', async () => {
    const seen: AgentTurn[] = []
    let release = (): void => undefined
    const agent: Agent = {
      runTurn: async function* (t) {
        seen.push(t)
        if (seen.length === 1) await new Promise<void>((r) => (release = r))
        yield { type: 'done' as const }
      },
    }
    const chat = make(agent)
    const first = chat.send(id, { kind: 'text', text: 'one' })
    await new Promise((r) => setTimeout(r, 20))
    await chat.send(id, { kind: 'text', text: 'two' })
    expect(seen).toHaveLength(1)
    release()
    await first
    expect(seen.map((t) => t.prompt)).toEqual(['one', 'two'])
    expect(events.some((e) => e.type === 'queue')).toBe(true)
  })
  it('says Claude is not ready with a retry, and retry runs the last message', async () => {
    const seen: AgentTurn[] = []
    let ready = false
    const inner = scripted([{ say: 'Hi' }], seen)
    const chat = createBrandChat({
      store,
      agent: inner,
      isReady: () => Promise.resolve(ready),
      emit: () => undefined,
      context: () => Promise.resolve('C'),
      tools: () => ({ call: () => Promise.resolve({ ok: true, message: '' }) }),
    })
    await chat.send(id, { kind: 'text', text: 'hello' })
    expect((await chat.history(id)).at(-1)).toMatchObject({ type: 'error', canRetry: true })
    ready = true
    await chat.retry(id)
    expect((await chat.history(id)).at(-2)).toMatchObject({ type: 'text', text: 'Hi' })
  })
  it('cancel stops a hanging turn quietly', async () => {
    const chat = make(scripted([{ hang: true }]))
    const turn = chat.send(id, { kind: 'text', text: 'x' })
    await new Promise((r) => setTimeout(r, 20))
    expect(chat.isBusy(id)).toBe(true)
    chat.cancel(id)
    await turn
    expect(chat.isBusy(id)).toBe(false)
    expect((await chat.history(id)).some((b) => b.type === 'error')).toBe(false)
  })
  it('shows an agent failure as an error block and refuses a retry while a turn runs', async () => {
    const chat = make(scripted([{ fail: 'boom' }]))
    await chat.send(id, { kind: 'text', text: 'x' })
    expect((await chat.history(id)).at(-2)).toMatchObject({ type: 'error', message: 'boom' })
    const slow = make(scripted([{ hang: true }]))
    void slow.send(id, { kind: 'text', text: 'y' })
    await new Promise((r) => setTimeout(r, 20))
    await expect(slow.retry(id)).rejects.toThrow(/already running/)
    slow.cancel(id)
  })
  it('rebuilds a lost CLI session once, with the transcript', async () => {
    const seen: AgentTurn[] = []
    let first = true
    const agent: Agent = {
      runTurn: (t) => {
        seen.push(t)
        const steps: FakeStep[] =
          first && t.sessionId ? [{ fail: 'gone', code: 'session-lost' }] : [{ say: 'back' }]
        first = false
        return createFakeAgent(steps, 'sess-2').runTurn(t)
      },
    }
    await store.saveSessionId(id, 'old')
    const chat = make(agent)
    await chat.send(id, { kind: 'text', text: 'hi' })
    expect(seen).toHaveLength(2)
    expect(seen[1]?.sessionId).toBeUndefined()
    expect(seen[1]?.transcript).toContain('hi')
    expect((await store.get(id))?.sessionId).toBe('sess-2')
  })
})

import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import type { MessageBlock } from '@shared/blocks'
import type { ChatEvent } from '@shared/chat'
import { createFakeAgent } from '../agent/fake'
import type { FakeStep } from '../agent/fake'
import type { Agent, AgentTurn } from '../agent/port'
import { createGenerationStore } from '../generations/store'
import type { GenerationStore } from '../generations/store'
import type { Renderer } from '../render/port'
import { createRenderQueue } from '../render/queue'
import { createVersionStore } from '../versions/store'
import { createChatService } from './service'
import type { ChatService } from './types'

let store: GenerationStore
let id: string
let turns: AgentTurn[]
let script: (n: number) => FakeStep[]
let release: () => void
let chat: ChatService
let events: ChatEvent[]

const tick = (ms = 20) => new Promise((r) => setTimeout(r, ms))
/** Waits until the agent has been started for the first turn and is working. */
const working = async (): Promise<void> => {
  for (let i = 0; i < 100 && !(turns.length > 0 && chat.isBusy(id)); i++) await tick(10)
}
const blocks = (): Promise<MessageBlock[]> => store.readChat(id)
const userTexts = async () =>
  (await blocks()).flatMap((b) => (b.type === 'text' && b.role === 'user' ? [b.text] : []))

/** A renderer that finishes only when the test says so. */
const gatedRenderer = (): Renderer => ({
  async *render(req) {
    await new Promise<void>((resolve) => {
      release = resolve
      req.signal.addEventListener('abort', () => resolve(), { once: true })
    })
    if (req.signal.aborted) return yield { type: 'error', error: 'Cancelled' }
    await mkdir(dirname(req.outFile), { recursive: true })
    await writeFile(req.outFile, 'video')
    yield { type: 'done', outFile: req.outFile }
  },
})

beforeEach(async () => {
  store = createGenerationStore(await mkdtemp(join(tmpdir(), 'mw-harness-')))
  id = (await store.create({ kind: 'video', destination: 'youtube-short', title: 'T' })).id
  turns = []
  events = []
  script = () => [{ say: 'ok' }]
  const agent: Agent = {
    runTurn: (t) => (turns.push(t), createFakeAgent(script(turns.length)).runTurn(t)),
  }
  chat = createChatService({
    store,
    agent,
    isReady: async () => true,
    emit: (e) => void events.push(e),
    versions: createVersionStore(store.folder),
    queue: createRenderQueue(gatedRenderer()),
  })
})

describe('forms never block (spec 024)', () => {
  it('a typed message supersedes the open form and tells the agent', async () => {
    script = (n) =>
      n === 1
        ? [
            {
              tool: 'show_form',
              input: { title: 'Brand', fields: [{ kind: 'text', name: 'c', label: 'Colour' }] },
            },
          ]
        : [{ say: 'Thanks' }]
    await chat.send(id, { kind: 'text', text: 'make a video' })
    await chat.send(id, { kind: 'text', text: 'colours are #112233 and #ff5500' })
    const form = (await blocks()).find((b) => b.type === 'form')
    expect(form).toMatchObject({ isSubmitted: false, superseded: true })
    expect(turns[1]?.prompt).toContain('answered in the message box')
    expect(turns[1]?.prompt).toContain('Colour')
    expect(turns[1]?.prompt).toContain('#112233')
  })

  it('does not mark anything when no form is open', async () => {
    await chat.send(id, { kind: 'text', text: 'hello' })
    expect(turns[0]?.prompt).not.toContain('message box')
  })
})

describe('streaming and timeline (spec 024)', () => {
  it('streams text, thinking and tool calls into stamped blocks and closes them', async () => {
    script = () => [
      { stream: 'Let me think about it', channel: 'thinking' },
      { tool: 'record_decision', input: { text: 'blue' }, trace: true },
      { stream: 'Hello there friend ' },
    ]
    await chat.send(id, { kind: 'text', text: 'hi' })
    const all = await blocks()
    const think = all.find((b) => b.type === 'thinking')
    expect(think).toMatchObject({ text: 'Let me think about it', streaming: false })
    const tool = all.find((b) => b.type === 'tool-call')
    expect(tool).toMatchObject({
      name: 'record_decision',
      state: 'done',
      label: 'Recording a decision',
    })
    expect(tool?.type === 'tool-call' && tool.endedAt).toBeGreaterThan(0)
    const reply = all.find((b) => b.type === 'text' && b.role === 'agent')
    expect(reply).toMatchObject({ text: 'Hello there friend ', streaming: false })
    expect(all.every((b) => typeof b.at === 'number')).toBe(true)
    const turn = all.findLast((b) => b.type === 'turn')
    expect(turn).toMatchObject({ state: 'done' })
    const closing = events.findLast((e) => e.type === 'status')
    expect(closing).toMatchObject({
      status: 'idle',
      turn: { startedAt: expect.any(Number), endedAt: expect.any(Number) },
    })
  })

  it('a stopped turn closes its open blocks and records a stopped turn', async () => {
    script = () => [{ stream: 'partial ', delayMs: 0 }, { hang: true }]
    const first = chat.send(id, { kind: 'text', text: 'go' })
    await working()
    chat.cancel(id)
    await first
    const all = await blocks()
    expect(all.some((b) => b.type === 'text' && b.streaming === true)).toBe(false)
    expect(all.findLast((b) => b.type === 'turn')).toMatchObject({ state: 'stopped' })
  })
})

describe('steer, queue and stop (spec 024)', () => {
  it('a message while the agent works interrupts it and runs as the next turn', async () => {
    script = (n) => (n === 1 ? [{ hang: true }] : [{ say: 'Done it your way' }])
    const first = chat.send(id, { kind: 'text', text: 'first' })
    await working()
    expect(chat.isBusy(id)).toBe(true)
    await chat.send(id, { kind: 'text', text: 'actually, do this' }, 'interrupt')
    await first
    expect(turns).toHaveLength(2)
    expect(turns[0]?.signal.aborted).toBe(true)
    expect(turns[1]?.prompt).toContain('actually, do this')
    expect(turns[1]?.prompt).toContain('while you were working')
    expect(chat.isBusy(id)).toBe(false)
    expect(await userTexts()).toEqual(['first', 'actually, do this'])
  })

  it('messages sent while one is waiting are all read by the agent', async () => {
    script = (n) => (n === 1 ? [{ hang: true }] : [{ say: 'ok' }])
    const first = chat.send(id, { kind: 'text', text: 'one' })
    await working()
    await Promise.all([
      chat.send(id, { kind: 'text', text: 'two' }, 'interrupt'),
      chat.send(id, { kind: 'text', text: 'three' }, 'interrupt'),
    ])
    await first
    const later = turns
      .slice(1)
      .map((t) => t.prompt)
      .join('\n')
    expect(later).toContain('two')
    expect(later).toContain('three')
    expect(chat.isBusy(id)).toBe(false)
  })

  it('Stop cancels the turn, drops waiting messages and leaves an idle, consistent chat', async () => {
    script = (n) => (n === 1 ? [{ hang: true }] : [{ say: 'ok' }])
    const first = chat.send(id, { kind: 'text', text: 'go' })
    await working()
    chat.cancel(id)
    await first
    expect(chat.isBusy(id)).toBe(false)
    expect(turns).toHaveLength(1)
    expect((await blocks()).some((b) => b.type === 'error')).toBe(false)
    await chat.send(id, { kind: 'text', text: 'again' })
    expect(turns).toHaveLength(2)
  })

  it('a queued message waits for the turn, shows in the queue, then becomes a line (default mode)', async () => {
    script = (n) =>
      n === 1
        ? [
            { stream: 'working on it ', delayMs: 40 },
            { stream: 'still ', delayMs: 40 },
          ]
        : [{ say: 'ok' }]
    const first = chat.send(id, { kind: 'text', text: 'first' })
    await working()
    await chat.send(id, { kind: 'text', text: 'and then this' })
    expect(await userTexts()).toEqual(['first'])
    expect(turns[0]?.signal.aborted).toBe(false)
    await first
    expect(turns).toHaveLength(2)
    expect(turns[1]?.prompt).toContain('and then this')
    expect(turns[1]?.prompt).not.toContain('while you were working')
    expect(await userTexts()).toEqual(['first', 'and then this'])
    const ops = events.flatMap((e) => (e.type === 'queue' ? [e.change.op] : []))
    expect(ops).toEqual(['queued', 'dequeued'])
    const queued = events.find((e) => e.type === 'queue')
    expect(queued).toMatchObject({ change: { item: { text: 'and then this', mode: 'queue' } } })
  })

  it('a queued message can be taken back before it runs', async () => {
    script = (n) => (n === 1 ? [{ stream: 'busy ', delayMs: 60 }] : [{ say: 'ok' }])
    const first = chat.send(id, { kind: 'text', text: 'first' })
    await working()
    await chat.send(id, { kind: 'text', text: 'never mind' })
    const q = events.findLast((e) => e.type === 'queue')
    if (q?.type !== 'queue') throw new Error('no queue event')
    chat.cancelQueued(id, q.change.item.id)
    await first
    expect(turns).toHaveLength(1)
    expect(await userTexts()).toEqual(['first'])
    expect(events.findLast((e) => e.type === 'queue')).toMatchObject({
      change: { op: 'cancelled', queue: [] },
    })
  })

  it('a message during a render waits for it instead of killing it', async () => {
    script = (n) =>
      n === 1
        ? [{ tool: 'show_plan', input: { title: 'P', summary: 's', steps: [{ title: 'a' }] } }]
        : n === 2
          ? [
              { tool: 'write_files', input: { files: [{ path: 'index.html', content: '<p/>' }] } },
              { tool: 'render', input: {} },
              { say: 'Draft ready' },
            ]
          : [{ say: 'Changed' }]
    await chat.send(id, { kind: 'text', text: 'plan' })
    const plan = (await blocks()).find((b) => b.type === 'plan')
    const approving = chat.send(id, {
      kind: 'plan-decision',
      planId: plan?.id ?? '',
      decision: 'approved',
    })
    await tick(80)
    expect(turns).toHaveLength(2)
    await chat.send(id, { kind: 'text', text: 'make it blue' })
    expect(turns[1]?.signal.aborted).toBe(false)
    expect(turns).toHaveLength(2)
    release()
    await approving
    expect(turns).toHaveLength(3)
    expect(turns[2]?.prompt).toContain('make it blue')
    expect(turns[2]?.prompt).not.toContain('while you were working')
  })

  it('a form submit during a turn is still refused', async () => {
    script = () => [{ hang: true }]
    const first = chat.send(id, { kind: 'text', text: 'go' })
    await working()
    await expect(
      chat.send(id, { kind: 'choice', choicesId: 'x', selected: ['a'] }),
    ).rejects.toThrow(/already running/)
    chat.cancel(id)
    await first
  })
})

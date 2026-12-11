import { beforeEach, describe, expect, it } from 'vitest'
import type { ChatBlock } from '@shared/chat-blocks'
import type { Session } from '@shared/sessions'
import { blocks, fakeBus, fakeChatLog, fakeElements, fakeTurns, tmpData } from '../fakes'
import { createSessionStore, type SessionStore } from '../store'
import { SessionErrors } from '../types'
import { createChatService } from './service'

let store: SessionStore
let session: Session
let bus: ReturnType<typeof fakeBus>
let log: ReturnType<typeof fakeChatLog>
let turns: ReturnType<typeof fakeTurns>
let running: Set<string>
let known: Set<string>
let goneImages: Set<string>
const chat = () =>
  createChatService({
    store,
    turns,
    chat: log,
    bus,
    elements: fakeElements(known),
    images: async (_sid, ids) => {
      if (ids.some((i) => goneImages.has(i))) throw new Error('An attached image is gone.')
    },
  })
const seed = async (list: ChatBlock[]) => log.seed(session.id, list)
beforeEach(async () => {
  store = createSessionStore(await tmpData())
  session = await store.create('S')
  bus = fakeBus()
  log = fakeChatLog(bus)
  running = new Set()
  turns = fakeTurns(running)
  known = new Set(['el1'])
  goneImages = new Set()
})

describe('AC-25 answers', () => {
  const answers = [{ questionId: 'q1', optionIds: ['bold'] }]
  it('AC-25 patches the questions block and sends a prompt about it', async () => {
    await seed([blocks.questions('qs')])
    await chat().send(session.id, { kind: 'questions', questionsId: 'qs', answers }, 'queue')
    expect(bus.events).toEqual([
      expect.objectContaining({ type: 'patch', id: 'qs', patch: { answers } }),
    ])
    const sent = turns.calls[0]
    expect(sent?.op).toBe('send')
    const prompt = JSON.stringify(sent?.args)
    expect(prompt).toContain('Style')
    expect(prompt).toContain('Bold')
    expect(prompt).not.toContain('Calm')
  })
  it('AC-25 refuses answered, superseded, missing or unknown-question answers', async () => {
    const answered = { ...blocks.questions('qa'), answers } as ChatBlock
    const replaced = { ...blocks.questions('qr'), superseded: true } as ChatBlock
    await seed([answered, replaced, blocks.questions('qs')])
    const send = (questionsId: string, a = answers) =>
      chat().send(session.id, { kind: 'questions', questionsId, answers: a }, 'queue')
    await expect(send('qa')).rejects.toThrow(SessionErrors.questionsGone)
    await expect(send('qr')).rejects.toThrow(SessionErrors.questionsGone)
    await expect(send('none')).rejects.toThrow(SessionErrors.questionsGone)
    await expect(send('qs', [{ questionId: 'zz', optionIds: [] }])).rejects.toThrow(
      SessionErrors.unknownQuestion,
    )
    expect(turns.calls).toEqual([])
  })
})

describe('AC-26 plan decision', () => {
  it('AC-26 patches the decision and sends it', async () => {
    await seed([blocks.plan('p1')])
    await chat().send(
      session.id,
      { kind: 'plan-decision', planId: 'p1', decision: 'changes-requested', note: 'Shorter' },
      'queue',
    )
    expect(bus.events).toEqual([
      expect.objectContaining({
        type: 'patch',
        id: 'p1',
        patch: { decision: 'changes-requested' },
      }),
    ])
    expect(JSON.stringify(turns.calls[0]?.args)).toContain('Shorter')
  })
  it('AC-26 refuses a decided or missing plan', async () => {
    await seed([{ ...blocks.plan('p1'), decision: 'approved' } as ChatBlock])
    for (const planId of ['p1', 'none'])
      await expect(
        chat().send(session.id, { kind: 'plan-decision', planId, decision: 'approved' }, 'queue'),
      ).rejects.toThrow(SessionErrors.planGone)
  })
})

describe('AC-27 output decision', () => {
  it('AC-27 patches the decision and sends it', async () => {
    await seed([blocks.output('o1')])
    await chat().send(
      session.id,
      { kind: 'output-decision', outputBlockId: 'o1', decision: 'approved' },
      'queue',
    )
    expect(bus.events).toEqual([
      expect.objectContaining({ type: 'patch', id: 'o1', patch: { decision: 'approved' } }),
    ])
    expect(turns.calls).toHaveLength(1)
  })
  it('AC-27 refuses a removed, decided or missing output', async () => {
    await seed([
      { ...blocks.output('o1'), removed: true } as ChatBlock,
      { ...blocks.output('o2'), decision: 'approved' } as ChatBlock,
    ])
    for (const outputBlockId of ['o1', 'o2', 'none'])
      await expect(
        chat().send(
          session.id,
          { kind: 'output-decision', outputBlockId, decision: 'approved' },
          'queue',
        ),
      ).rejects.toThrow(SessionErrors.outputGone)
  })
})

describe('AC-28 cancelQueued, cancel, retry', () => {
  it('AC-28 delegates cancelQueued and cancel to the TurnRunner', async () => {
    await chat().cancelQueued(session.id, 'q9')
    await chat().cancel(session.id)
    expect(turns.calls.map((c) => [c.op, c.args])).toEqual([
      ['cancelQueued', ['q9']],
      ['cancel', []],
    ])
  })
  it('AC-28 retries only after a retryable error', async () => {
    await seed([blocks.userText('u1', 'hi'), blocks.error('e1', false)])
    await expect(chat().retry(session.id)).rejects.toThrow(SessionErrors.nothingToRetry)
    await seed([blocks.userText('u1', 'hi'), blocks.error('e1', true)])
    await chat().retry(session.id)
    expect(turns.calls.map((c) => c.op)).toEqual(['retry'])
  })
})

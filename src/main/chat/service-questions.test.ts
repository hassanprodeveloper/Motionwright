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
import { createRenderQueue } from '../render/queue'
import { createVersionStore } from '../versions/store'
import { createChatService } from './service'
import type { ChatService } from './types'

type Qs = Extract<MessageBlock, { type: 'questions' }>

const input = {
  title: 'A few choices',
  questions: [
    {
      id: 'hook',
      header: 'Hook',
      question: 'Which hook?',
      options: [
        { id: 'bold', label: 'Bold claim', recommended: true, reason: 'Works for shorts' },
        { id: 'ask', label: 'A question' },
      ],
    },
    {
      id: 'tone',
      header: 'Tone',
      question: 'Which tone?',
      multiSelect: true,
      options: [
        { id: 'fun', label: 'Fun', recommended: true, reason: 'Matches the topic' },
        { id: 'calm', label: 'Calm' },
      ],
    },
  ],
}

let store: GenerationStore
let id: string
let turns: AgentTurn[]
let script: (n: number) => FakeStep[]
let chat: ChatService

const blocks = (): Promise<MessageBlock[]> => store.readChat(id)
const card = async (): Promise<Qs | undefined> =>
  (await blocks()).find((b): b is Qs => b.type === 'questions')

beforeEach(async () => {
  store = createGenerationStore(await mkdtemp(join(tmpdir(), 'mw-questions-')))
  id = (await store.create({ kind: 'video', destination: 'youtube-short', title: 'T' })).id
  turns = []
  script = (n) => (n === 1 ? [{ tool: 'ask_questions', input }] : [{ say: 'Thanks' }])
  const agent: Agent = {
    runTurn: (t) => (turns.push(t), createFakeAgent(script(turns.length)).runTurn(t)),
  }
  chat = createChatService({
    store,
    agent,
    isReady: async () => true,
    emit: () => undefined,
    versions: createVersionStore(store.folder),
    queue: createRenderQueue({ async *render() {} }),
  })
  await chat.send(id, { kind: 'text', text: 'make a video' })
})

describe('ask_questions (spec 027)', () => {
  it('draws one open questions card', async () => {
    const c = await card()
    expect(c).toMatchObject({ title: 'A few choices' })
    expect(c?.answers).toBeUndefined()
  })

  it('refuses a second card while the first is open', async () => {
    script = () => [
      { tool: 'ask_questions', input },
      { tool: 'ask_questions', input },
    ]
    await chat.send(id, { kind: 'text', text: 'again' })
    // the typed text supersedes the first card; of the two new calls only the first opens
    const open = (await blocks()).filter((b) => b.type === 'questions' && !b.superseded)
    expect(open).toHaveLength(1)
  })

  it('records answers and gives the agent a readable list and JSON', async () => {
    const c = await card()
    if (!c) throw new Error('no card')
    await chat.send(id, {
      kind: 'questions',
      questionsId: c.id,
      answers: [
        { questionId: 'hook', optionIds: [], other: 'A story' },
        { questionId: 'tone', optionIds: ['fun', 'calm'] },
      ],
    })
    expect((await card())?.answers).toHaveLength(2)
    const prompt = turns[1]?.prompt ?? ''
    expect(prompt).toContain('- Which hook?: A story')
    expect(prompt).toContain('- Which tone?: Fun; Calm')
    expect(prompt).toContain('"questionId":"hook"')
  })

  it('refuses incomplete answers and does not run the agent', async () => {
    const c = await card()
    if (!c) throw new Error('no card')
    await chat.send(id, {
      kind: 'questions',
      questionsId: c.id,
      answers: [{ questionId: 'hook', optionIds: ['bold'] }],
    })
    const after = await card()
    expect(after?.answers).toBeUndefined()
    expect(after?.error).toMatch(/Tone/)
    expect(turns).toHaveLength(1)
  })

  it('a typed message supersedes the card and the agent is told', async () => {
    await chat.send(id, { kind: 'text', text: 'go bold and fun' })
    expect(await card()).toMatchObject({ superseded: true })
    expect(turns[1]?.prompt).toContain('answered in the message box')
    expect(turns[1]?.prompt).toContain('Which hook?')
  })
})

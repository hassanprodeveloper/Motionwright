import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import type { MessageBlock } from '@shared/blocks'
import type { ChatEvent } from '@shared/chat'
import type { Agent, AgentTurn } from '../agent/port'
import { fakeImages } from '../attachments/fake-images'
import { png } from '../attachments/fixtures'
import { createAttachmentService } from '../attachments/service'
import { createAttachmentStore } from '../attachments/store'
import { createGenerationStore } from '../generations/store'
import { createFakeRenderer } from '../render/fake'
import { createRenderQueue } from '../render/queue'
import { createVersionStore } from '../versions/store'
import { createChatService } from './service'
import type { ChatService } from './types'

let id: string
let chat: ChatService
let turns: AgentTurn[]
let events: ChatEvent[]
let gate: Promise<void>
let open: () => void
let stage: (name: string) => Promise<string>
let readChat: () => Promise<MessageBlock[]>

const tick = (ms = 15) => new Promise((r) => setTimeout(r, ms))
const until = async (ok: () => boolean) => {
  for (let i = 0; i < 200 && !ok(); i++) await tick()
}

beforeEach(async () => {
  const store = createGenerationStore(await mkdtemp(join(tmpdir(), 'mw-chat-att-')))
  id = (await store.create({ kind: 'video', destination: 'youtube-short', title: 'T' })).id
  const images = fakeImages()
  const attachments = createAttachmentService({
    store: createAttachmentStore({ folderOf: store.folder, images }),
    images,
    isSent: async (g, a) =>
      (await store.readChat(g)).some(
        (b) => b.type === 'text' && b.attachments?.some((r) => r.id === a),
      ),
    pickFiles: async () => [],
  })
  stage = async (name) => {
    const r = await attachments.add(id, name, png(8, 6), 'paste')
    if (!r.added[0]) throw new Error('stage failed')
    return r.added[0].id
  }
  turns = []
  events = []
  gate = new Promise<void>((r) => (open = r))
  const agent: Agent = {
    async *runTurn(t) {
      turns.push(t)
      if (turns.length === 1) await gate
      yield { type: 'text', text: 'I see it' }
      yield { type: 'done', sessionId: 's' }
    },
  }
  chat = createChatService({
    store,
    agent,
    attachments,
    isReady: async () => true,
    emit: (e) => void events.push(e),
    versions: createVersionStore(store.folder),
    queue: createRenderQueue(createFakeRenderer(() => [])),
  })
  readChat = () => store.readChat(id)
  open()
})

describe('chat with attachments', () => {
  it('saves refs on the user block and gives the agent the pictures and a note', async () => {
    const a = await stage('logo.png')
    const b = await stage('photo.png')
    await chat.send(id, { kind: 'text', text: 'use these', attachments: [a, b] })
    const user = (await readChat()).find((x) => x.type === 'text' && x.role === 'user')
    expect(user?.type === 'text' && user.attachments?.map((r) => r.name)).toEqual([
      'logo.png',
      'photo.png',
    ])
    const turn = turns[0]
    expect(turn?.images).toHaveLength(2)
    expect(turn?.images?.[0]).toEqual({
      mime: 'image/png',
      base64: expect.stringMatching(/^iVBOR/),
    })
    expect(turn?.prompt).toContain('2 images')
    expect(turn?.prompt).toContain(a)
    expect(turn?.prompt).toContain('use these')
  })
  it('sends images with no text', async () => {
    const a = await stage('only.png')
    await chat.send(id, { kind: 'text', text: '', attachments: [a] })
    expect(turns[0]?.images).toHaveLength(1)
    expect(turns[0]?.prompt).toContain('only sent the images')
  })
  it('refuses a message with an unknown image and runs nothing', async () => {
    await expect(
      chat.send(id, {
        kind: 'text',
        text: 'x',
        attachments: ['3f2b8a1e-9c4d-4e7a-8b1f-0a2c4d6e8f10'],
      }),
    ).rejects.toThrow(/no longer available/)
    expect(turns).toHaveLength(0)
    expect(await readChat()).toEqual([])
  })
  it('queues a message with images while a turn runs and delivers it with the pictures', async () => {
    gate = new Promise<void>((r) => (open = r))
    const first = chat.send(id, { kind: 'text', text: 'first' })
    await until(() => turns.length === 1)
    const a = await stage('later.png')
    await chat.send(id, { kind: 'text', text: 'then this', attachments: [a] })
    const queued = events.find((e) => e.type === 'queue' && e.change.op === 'queued')
    expect(queued?.type === 'queue' && queued.change.item.attachments?.[0]?.name).toBe('later.png')
    expect(turns).toHaveLength(1)
    open()
    await first
    await until(() => turns.length === 2 && !chat.isBusy(id))
    expect(turns[1]?.images).toHaveLength(1)
    const user = (await readChat()).filter((x) => x.type === 'text' && x.role === 'user')
    expect(user.at(-1)?.type === 'text' && user.at(-1)).toMatchObject({ text: 'then this' })
  })
})

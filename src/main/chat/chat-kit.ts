import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { ChatEvent } from '@shared/chat'
import type { MessageBlock } from '@shared/blocks'
import { createFakeAgent } from '../agent/fake'
import type { FakeStep } from '../agent/fake'
import type { AgentTurn } from '../agent/port'
import { createGenerationStore } from '../generations/store'
import { createFakeRenderer } from '../render/fake'
import { createRenderQueue } from '../render/queue'
import { createVersionStore } from '../versions/store'
import { createChatService } from './service'

const html = { files: [{ path: 'index.html', content: '<p/>' }] }
export const build: FakeStep[] = [
  { tool: 'write_files', input: html },
  { tool: 'render', input: {} },
]
const plan: FakeStep = {
  tool: 'show_plan',
  input: { title: 'P', summary: 's', steps: [{ title: 'a' }] },
}

/** A chat service on fake agent and renderer: turn 1 shows a plan, every later turn builds a draft. */
export async function makeChat() {
  const state = { hang: false }
  const store = createGenerationStore(await mkdtemp(join(tmpdir(), 'mw-chat-kit-')))
  const versions = createVersionStore(store.folder)
  const id = (await store.create({ kind: 'video', destination: 'youtube-short', title: 'T' })).id
  const turns: AgentTurn[] = []
  const events: ChatEvent[] = []
  const agent = {
    runTurn: (t: AgentTurn) => (
      turns.push(t),
      createFakeAgent(turns.length === 1 ? [plan] : [...build, { say: 'Done' }]).runTurn(t)
    ),
  }
  const queue = createRenderQueue(createFakeRenderer(() => (state.hang ? [{ hang: true }] : [])))
  const chat = createChatService({
    store,
    agent,
    isReady: async () => true,
    emit: (e) => void events.push(e),
    versions,
    queue,
  })
  const blocks = (): Promise<MessageBlock[]> => store.readChat(id)
  const lastResult = async () => (await blocks()).findLast((b) => b.type === 'result')
  const decide = async (decision: 'approved' | 'changes-requested', note?: string) => {
    await chat.send(id, {
      kind: 'result-decision',
      resultId: (await lastResult())?.id ?? '',
      decision,
      note,
    })
  }
  /** Plan, approve it, get the v1 draft, approve it for the v1 final. */
  const finishV1 = async () => {
    await chat.send(id, { kind: 'text', text: 'plan it' })
    const p = (await blocks()).find((b) => b.type === 'plan')
    await chat.send(id, { kind: 'plan-decision', planId: p?.id ?? '', decision: 'approved' })
    await decide('approved')
  }
  return {
    store,
    versions,
    id,
    turns,
    events,
    chat,
    queue,
    state,
    blocks,
    decide,
    finishV1,
    lastResult,
  }
}

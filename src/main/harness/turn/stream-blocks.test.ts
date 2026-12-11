import { describe, expect, it } from 'vitest'
import { createStreamBlocks } from './stream-blocks'
import { createMemoryChat, tick } from './test-fakes'
import type { Activity } from '@shared/blocks-stream'

function rig() {
  const chat = createMemoryChat()
  const activity: Omit<Activity, 'queued'>[] = []
  let n = 0
  const blocks = createStreamBlocks({
    sessionId: 's',
    chat,
    activity: (a) => void activity.push(a),
    label: (name) => ({ label: `Label ${name}` }),
    now: () => 100,
    newId: () => `b${++n}`,
    throttleMs: 0,
  })
  return { chat, activity, blocks }
}

describe('stream blocks', () => {
  it('AC-18 streams a text block: saved start, live patches with the whole text, saved final', async () => {
    const { chat, blocks } = rig()
    await blocks.handle({ type: 'delta', channel: 'text', key: 'k', text: 'Hel' })
    await blocks.handle({ type: 'delta', channel: 'text', key: 'k', text: 'lo' })
    await tick(5)
    expect(chat.blocks('s')).toEqual([
      expect.objectContaining({ type: 'text', role: 'agent', streaming: true }),
    ])
    expect(chat.transients.at(-1)?.patch).toEqual({ text: 'Hello' })
    await blocks.handle({ type: 'block-end', key: 'k' })
    expect(chat.blocks('s')[0]).toMatchObject({ text: 'Hello', streaming: false, endedAt: 100 })
  })

  it('AC-18 streams thinking the same way and sets the activity', async () => {
    const { chat, blocks, activity } = rig()
    await blocks.handle({ type: 'delta', channel: 'thinking', key: 't', text: 'hmm' })
    await blocks.handle({ type: 'block-end', key: 't' })
    expect(chat.blocks('s')[0]).toMatchObject({ type: 'thinking', text: 'hmm', streaming: false })
    expect(activity[0]).toMatchObject({ kind: 'thinking' })
  })

  it('AC-18 follows a tool call from running to done with a short result', async () => {
    const { chat, blocks, activity } = rig()
    await blocks.handle({ type: 'tool-start', id: 'tu1', name: 'mcp__motionwright__video_render' })
    expect(chat.blocks('s')[0]).toMatchObject({
      type: 'tool-call',
      toolUseId: 'tu1',
      name: 'video_render',
      state: 'running',
    })
    expect(activity.at(-1)).toMatchObject({ kind: 'tool' })
    await blocks.handle({ type: 'tool-input', id: 'tu1', input: { title: 'Launch' } })
    await blocks.handle({ type: 'tool-result', id: 'tu1', ok: true, text: 'x'.repeat(900) })
    const b = chat.blocks('s')[0]
    expect(b).toMatchObject({ state: 'done', endedAt: 100 })
    expect(b?.type === 'tool-call' && b.result?.length).toBe(400)
  })

  it('AC-18 marks a failed tool and shows retries', async () => {
    const { chat, blocks, activity } = rig()
    await blocks.handle({ type: 'tool-start', id: 'tu1', name: 'mcp__motionwright__logo_make' })
    await blocks.handle({ type: 'tool-result', id: 'tu1', ok: false, text: 'bad input' })
    await blocks.handle({ type: 'retry', attempt: 2, max: 5 })
    expect(chat.blocks('s')[0]).toMatchObject({ state: 'failed', result: 'bad input' })
    expect(activity.at(-1)).toEqual({ kind: 'retrying', label: 'Retrying (2 of 5)' })
  })

  it('AC-18 finish closes open blocks and fails running tool calls', async () => {
    const { chat, blocks } = rig()
    await blocks.handle({ type: 'delta', channel: 'text', key: 'k', text: 'half' })
    await blocks.handle({ type: 'tool-start', id: 'tu1', name: 'mcp__motionwright__video_render' })
    await blocks.finish()
    expect(chat.blocks('s')[0]).toMatchObject({ text: 'half', streaming: false })
    expect(chat.blocks('s')[1]).toMatchObject({
      state: 'failed',
      result: expect.stringMatching(/stopped/i),
    })
  })
})

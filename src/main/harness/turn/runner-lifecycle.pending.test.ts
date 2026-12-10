import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { ChatBlock } from '@shared/chat-blocks'
import { createFakeEngine } from '../../engine/fake'
import type { FakeEngine } from '../../engine/fake'
import type { ChatLog } from '../ports'
import { SYSTEM_PROMPT_FILE } from '../prompt/system-prompt'
import { statuses } from './test-fakes'
import { createRunnerRig } from './test-setup'

const kinds = (blocks: ChatBlock[]): string[] =>
  blocks.map((b) => (b.type === 'text' ? `${b.type}:${b.role}` : b.type))

describe('turn runner lifecycle', () => {
  it('AC-17 records the message, sets working and runs the engine with prompt, bearings, tools and folder', async () => {
    const engine = createFakeEngine([{ stream: 'On it' }])
    const rig = await createRunnerRig(() => engine)
    const s = await rig.newSession({
      state: { brief: 'Logo for Acme', plan: [], notes: [], loadedTools: [], waitingOn: [] },
    })
    await rig.runner.send(s.id, { text: 'make a logo' }, 'queue')
    await rig.runner.idle(s.id)
    expect(kinds(rig.chat.blocks(s.id))).toEqual(['text:user', 'text:agent', 'turn'])
    expect(statuses(rig.bus, s.id)[0]).toBe('working')
    const turn = engine.turns[0]
    expect(turn?.prompt).toContain('make a logo')
    expect(turn?.bearings).toContain('Logo for Acme')
    expect(turn?.workingDir).toBe(rig.deps.sessionDir(s.id))
    expect(turn?.engineSessionId).toBeUndefined()
    expect(turn?.mcp).toMatchObject({ serverName: 'motionwright', token: 'token-1' })
    expect(rig.tools.turnIds[0]).toEqual(expect.any(String))
    expect(rig.chat.blocks(s.id).at(-1)).toMatchObject({ type: 'turn', id: rig.tools.turnIds[0] })
    expect(turn?.systemPrompt).toBe(
      await readFile(join(rig.deps.sessionDir(s.id), SYSTEM_PROMPT_FILE), 'utf8'),
    )
    expect(turn?.systemPrompt).toContain('video: motion-graphics videos')
    expect(rig.tools.closed).toBe(1)
    expect(rig.runner.isRunning(s.id)).toBe(false)
  })

  it('AC-16 rebuilds bearings from session.json every turn while the system prompt stays fixed', async () => {
    const engine = createFakeEngine([{ stream: 'ok' }])
    const rig = await createRunnerRig(() => engine)
    const s = await rig.newSession()
    await rig.runner.send(s.id, { text: 'one' }, 'queue')
    await rig.runner.idle(s.id)
    await rig.sessions.update(s.id, {
      state: { ...s.state, brief: 'Changed brief', loadedTools: ['video_render'] },
    })
    rig.packLines.push('audio: voiceover')
    await rig.runner.send(s.id, { text: 'two' }, 'queue')
    await rig.runner.idle(s.id)
    expect(engine.turns[1]?.bearings).toContain('Changed brief')
    expect(engine.turns[1]?.bearings).toContain('video_render')
    expect(engine.turns[1]?.systemPrompt).toBe(engine.turns[0]?.systemPrompt)
    expect(engine.turns[1]?.engineSessionId).toBe('fake-session')
  })

  it('AC-19 saves the engine session id, writes a done turn block and ends done + unread', async () => {
    const rig = await createRunnerRig(() =>
      createFakeEngine([{ stream: 'ok' }], { engineSessionId: 'e-77' }),
    )
    const s = await rig.newSession()
    await rig.runner.send(s.id, { text: 'hi' }, 'queue')
    await rig.runner.idle(s.id)
    expect(await rig.sessions.get(s.id)).toMatchObject({
      engineSessionId: 'e-77',
      status: 'done',
      unread: true,
    })
    expect(rig.chat.blocks(s.id).at(-1)).toMatchObject({ type: 'turn', state: 'done' })
    expect(statuses(rig.bus, s.id).at(-1)).toBe('done')
    expect(rig.bus.changed).toBeGreaterThan(0)
  })

  it('AC-20 shows an engine error with retry, a failed turn block and ends failed', async () => {
    const rig = await createRunnerRig(() =>
      createFakeEngine([{ fail: 'Claude is not signed in.', code: 'not-ready' }]),
    )
    const s = await rig.newSession()
    await rig.runner.send(s.id, { text: 'hi' }, 'queue')
    await rig.runner.idle(s.id)
    expect(rig.chat.blocks(s.id)).toContainEqual(
      expect.objectContaining({
        type: 'error',
        message: 'Claude is not signed in.',
        canRetry: true,
      }),
    )
    expect(rig.chat.blocks(s.id).at(-1)).toMatchObject({ type: 'turn', state: 'failed' })
    expect(await rig.sessions.get(s.id)).toMatchObject({ status: 'failed', unread: true })
  })

  it('AC-21 ends needs-you when the turn left an open questions card', async () => {
    const ref: { add?: ChatLog['add']; sid?: string } = {}
    const card = {
      type: 'questions',
      id: 'q1',
      questions: [{ id: 'a', question: 'Style?', options: [{ label: 'Calm' }, { label: 'Bold' }] }],
    } as ChatBlock
    const engine = createFakeEngine([{ tool: 'studio_ask', input: {} }], {
      callTool: async () => (await ref.add?.(ref.sid ?? '', card), { ok: true, text: 'asked' }),
    })
    const rig = await createRunnerRig(() => engine)
    const s = await rig.newSession()
    ref.add = rig.chat.add
    ref.sid = s.id
    await rig.runner.send(s.id, { text: 'make a video' }, 'queue')
    await rig.runner.idle(s.id)
    expect(await rig.sessions.get(s.id)).toMatchObject({ status: 'needs-you', unread: true })
  })

  it('AC-22 rebuilds a lost engine session once with the recent transcript', async () => {
    const engine: FakeEngine = createFakeEngine((turn) =>
      turn.engineSessionId ? [{ fail: 'lost', code: 'session-lost' }] : [{ stream: 'back' }],
    )
    const rig = await createRunnerRig(() => engine)
    const s = await rig.newSession({ engineSessionId: 'old' })
    await rig.chat.add(s.id, { type: 'text', id: 'e1', role: 'user', text: 'earlier idea' })
    await rig.runner.send(s.id, { text: 'continue' }, 'queue')
    await rig.runner.idle(s.id)
    expect(engine.turns).toHaveLength(2)
    expect(engine.turns[1]?.engineSessionId).toBeUndefined()
    expect(engine.turns[1]?.transcript).toContain('User: earlier idea')
    expect(engine.turns[1]?.systemPrompt).toBe(engine.turns[0]?.systemPrompt)
    expect(
      rig.chat.blocks(s.id).filter((b) => b.type === 'text' && b.role === 'user'),
    ).toHaveLength(2)
    expect(await rig.sessions.get(s.id)).toMatchObject({
      engineSessionId: 'fake-session',
      status: 'done',
    })
  })

  it('AC-22 fails when the rebuilt session is lost again', async () => {
    const engine = createFakeEngine([{ fail: 'lost', code: 'session-lost' }])
    const rig = await createRunnerRig(() => engine)
    const s = await rig.newSession({ engineSessionId: 'old' })
    await rig.runner.send(s.id, { text: 'continue' }, 'queue')
    await rig.runner.idle(s.id)
    expect(engine.turns).toHaveLength(2)
    expect(await rig.sessions.get(s.id)).toMatchObject({ status: 'failed' })
  })

  it('AC-34 passes resolved images and mention text to the engine', async () => {
    const engine = createFakeEngine([{ stream: 'ok' }])
    const rig = await createRunnerRig(() => engine, {
      resolveInput: async (_id, p) => ({
        text: `${p.text}\n[image: logo.png]`,
        images: [{ mime: 'image/png', base64: 'AAA' }],
      }),
    })
    const s = await rig.newSession()
    await rig.runner.send(s.id, { text: 'use this', imageIds: ['img-1'] }, 'queue')
    await rig.runner.idle(s.id)
    expect(engine.turns[0]?.prompt).toContain('[image: logo.png]')
    expect(engine.turns[0]?.images).toEqual([{ mime: 'image/png', base64: 'AAA' }])
  })

  it('AC-34 shows a plain error and runs no engine turn when input cannot be resolved', async () => {
    const engine = createFakeEngine([{ stream: 'ok' }])
    const rig = await createRunnerRig(() => engine, {
      resolveInput: async () => {
        throw new Error('This image is too large.')
      },
    })
    const s = await rig.newSession()
    await rig.runner.send(s.id, { text: 'use this', imageIds: ['img-1'] }, 'queue')
    await rig.runner.idle(s.id)
    expect(engine.turns).toHaveLength(0)
    expect(rig.chat.blocks(s.id)).toContainEqual(
      expect.objectContaining({ type: 'error', message: 'This image is too large.' }),
    )
    expect(await rig.sessions.get(s.id)).toMatchObject({ status: 'failed' })
  })
})

import { describe, expect, it } from 'vitest'
import type { ChatBlock } from '@shared/chat-blocks'
import { createFakeEngine } from '../../engine/fake'
import { statuses, until } from './test-fakes'
import { createGatedEngine } from './test-engines'
import { NOTHING_TO_RETRY, RETRY_NOTE, TURN_RUNNING } from './runner'
import { createRunnerRig } from './test-setup'

const userTexts = (blocks: ChatBlock[]): string[] =>
  blocks.flatMap((b) => (b.type === 'text' && b.role === 'user' ? [b.text] : []))
const JOB = '6f1c1c3e-1a2b-4c3d-8e9f-0a1b2c3d4e5f'

describe('turn runner status, retry and verify budget', () => {
  it('AC-36 a turn that ends with a waited job pending leaves the session working, not unread', async () => {
    const rig = await createRunnerRig(() => createFakeEngine([{ stream: 'Rendering now' }]))
    const s = await rig.newSession()
    await rig.runner.send(s.id, { text: 'render it' }, 'queue')
    await rig.sessions.update(s.id, { state: { ...s.state, waitingOn: [JOB] } })
    await rig.runner.idle(s.id)
    expect(await rig.sessions.get(s.id)).toMatchObject({ status: 'working', unread: false })
    expect(statuses(rig.bus, s.id).at(-1)).toBe('working')
  })

  it('AC-36 resets the verify budget before a turn with a user message, not before a harness resume', async () => {
    const rig = await createRunnerRig(() => createFakeEngine([{ stream: 'ok' }]))
    const s = await rig.newSession()
    await rig.runner.send(s.id, { text: 'make it bolder' }, 'queue')
    await rig.runner.idle(s.id)
    expect(rig.budgetResets).toEqual([rig.deps.sessionDir(s.id)])
    await rig.runner.resume(s.id, '<background-result>x</background-result>', 'Resumed: x finished')
    await rig.runner.idle(s.id)
    expect(rig.budgetResets).toHaveLength(1)
  })

  it('AC-35 AC-39 retry re-runs the last user prompt after a failed turn in the same engine session', async () => {
    const engine = createFakeEngine((_t, i) =>
      i === 0 ? [{ fail: 'network down' }] : [{ stream: 'ok' }],
    )
    const rig = await createRunnerRig(() => engine)
    const s = await rig.newSession()
    await rig.runner.send(s.id, { text: 'make a poster' }, 'queue')
    await rig.runner.idle(s.id)
    expect(await rig.sessions.get(s.id)).toMatchObject({ status: 'failed', unread: true })
    await rig.runner.retry(s.id)
    await rig.runner.idle(s.id)
    expect(engine.turns).toHaveLength(2)
    expect(engine.turns[1]?.engineSessionId).toBe(engine.turns[0]?.newEngineSessionId)
    expect(engine.turns[1]?.prompt).toBe(`${RETRY_NOTE}\nmake a poster`)
    expect(userTexts(rig.chat.blocks(s.id))).toEqual(['make a poster'])
    expect(await rig.sessions.get(s.id)).toMatchObject({ status: 'done' })
  })

  it('AC-35 retry rejects when nothing failed', async () => {
    const rig = await createRunnerRig(() => createFakeEngine([{ stream: 'ok' }]))
    const s = await rig.newSession()
    await expect(rig.runner.retry(s.id)).rejects.toThrow(NOTHING_TO_RETRY)
    await rig.runner.send(s.id, { text: 'hi' }, 'queue')
    await rig.runner.idle(s.id)
    await expect(rig.runner.retry(s.id)).rejects.toThrow(NOTHING_TO_RETRY)
  })

  it('AC-35 retry rejects while a turn runs', async () => {
    const gated = createGatedEngine()
    const rig = await createRunnerRig(() => gated.engine)
    const s = await rig.newSession()
    await rig.runner.send(s.id, { text: 'go' }, 'queue')
    await until(() => rig.runner.isRunning(s.id))
    await expect(rig.runner.retry(s.id)).rejects.toThrow(TURN_RUNNING)
    gated.finish()
    await rig.runner.idle(s.id)
  })

  it('AC-42 a session deleted during its turn ends quietly: no throw, no status event', async () => {
    const gated = createGatedEngine()
    const rig = await createRunnerRig(() => gated.engine)
    const s = await rig.newSession()
    await rig.runner.send(s.id, { text: 'go' }, 'queue')
    await until(() => gated.turns.length === 1)
    await rig.sessions.delete(s.id)
    const before = statuses(rig.bus, s.id).length
    gated.finish()
    await rig.runner.idle(s.id)
    expect(statuses(rig.bus, s.id)).toHaveLength(before)
    expect(await rig.sessions.get(s.id)).toBeUndefined()
    expect(rig.runner.isRunning(s.id)).toBe(false)
  })
})

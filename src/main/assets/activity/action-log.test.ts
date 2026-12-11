import { randomUUID } from 'node:crypto'
import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { actionRun, createActionLog } from './action-log'
import { createActivityService } from './derive'

const entry = (sessionId: string, actor: 'agent' | 'user', at: number) => ({
  at,
  actor,
  sessionId,
  tool: 'app_outputs',
  action: 'delete_output',
  summary: 'Move "Teaser" to the trash.',
  ok: true,
})

describe('app action log (spec 056 AC-14)', () => {
  it('keeps who did each action and lists newest first, per session when asked', async () => {
    const log = createActionLog(await mkdtemp(join(tmpdir(), 'mw-actions-')))
    const a = randomUUID()
    const b = randomUUID()
    await log.add(entry(a, 'agent', 1))
    await log.add(entry(b, 'user', 2))
    expect((await log.list()).map((e) => e.actor)).toEqual(['user', 'agent'])
    expect((await log.list(a)).map((e) => e.actor)).toEqual(['agent'])
  })

  it('shows up in Activity as an action run with its actor', async () => {
    const id = randomUUID()
    const service = createActivityService({
      logs: async () => [{ id, title: 'Launch', blocks: [] }],
      jobs: async () => [],
      actions: async () => [entry(id, 'user', 5)],
    })
    const runs = await service.list({})
    expect(runs).toEqual([actionRun(entry(id, 'user', 5), 'Launch')])
    expect(runs[0]).toMatchObject({ kind: 'action', actor: 'user', status: 'done' })
  })
})

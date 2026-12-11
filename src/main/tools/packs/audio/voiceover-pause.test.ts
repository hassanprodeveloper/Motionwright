import { randomUUID } from 'node:crypto'
import { mkdtemp, readdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { JobPaused } from '../../job-paused'
import { fakeRunCtx } from '../studio/fakes'
import { fakeRunnerDeps } from './fakes'
import { fakeSidecar } from './fake-sidecar'
import { createVoiceoverRunner } from './voiceover-runner'

const lines = Array.from({ length: 60 }, (_, i) => ({
  text: `Sentence number ${String(i)} says something about the launch of the product.`,
}))

describe('voiceover pause (spec 054 AC-21)', () => {
  it('stops at a part boundary with JobPaused, keeps finished parts, and a continue reuses them', async () => {
    const sc = fakeSidecar()
    const runner = createVoiceoverRunner(fakeRunnerDeps([], { voice: async () => sc.voice }))
    const payload = runner.payload.parse({
      sessionId: randomUUID(),
      title: 'Long',
      lines,
      voice: 'af_heart',
      speed: 1,
    })
    const dir = await mkdtemp(join(tmpdir(), 'mw-vo-pause-'))
    const first = fakeRunCtx(dir)
    let parts = 0
    const paused = runner.run(payload, {
      ...first.ctx,
      report: (u) => {
        first.ctx.report(u)
        if (u.step?.startsWith('Part ')) parts += 1
      },
      pauseRequested: () => parts >= 2,
    })
    await expect(paused).rejects.toBeInstanceOf(JobPaused)
    const spokenBefore = sc.calls.length
    expect(spokenBefore).toBeGreaterThan(0)

    const again = fakeRunCtx(dir)
    await runner.run(payload, again.ctx)
    const all = (await readdir(dir, { recursive: true })).filter((f) => String(f).endsWith('.wav'))
    expect(all.length).toBeGreaterThan(0)
    expect(again.outputs.added).toHaveLength(1)
    // the parts finished before the pause were not spoken again
    const total = sc.calls.length
    const fresh = fakeSidecar()
    await createVoiceoverRunner(fakeRunnerDeps([], { voice: async () => fresh.voice })).run(
      payload,
      fakeRunCtx(await mkdtemp(join(tmpdir(), 'mw-vo-fresh-'))).ctx,
    )
    expect(total).toBe(fresh.calls.length)
  })
})

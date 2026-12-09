import { describe, expect, it } from 'vitest'
import type { MessageBlock } from '@shared/blocks'
import { createVoiceJobs, type VoiceRun } from './voice-jobs'

const sink = () => {
  const patches: Record<string, unknown>[] = []
  const notes: string[] = []
  return {
    patches,
    notes,
    sink: {
      add: async () => undefined,
      patch: async (_i: string, _b: string, p: Record<string, unknown>) => void patches.push(p),
      notify: (_i: string, t: string) => void notes.push(t),
    },
  }
}
const tick = () => new Promise((r) => setTimeout(r, 5))
const waitsForAbort: VoiceRun = ({ signal }) =>
  new Promise((_, no) => signal.addEventListener('abort', () => no(new Error('Stopped.'))))

describe('voice jobs', () => {
  it('shows a measured slow-computer note once the speed is known to be slower than playback', async () => {
    const s = sink()
    const jobs = createVoiceJobs()
    jobs.attach(s.sink)
    await jobs.start('g', { total: 3 }, async ({ onProgress }) => {
      for (let n = 1; n <= 3; n += 1)
        onProgress({
          linesDone: n,
          linesTotal: 3,
          remainingWords: 3 - n,
          measure: { audioSeconds: 2, wallSeconds: 4, words: 6 },
        })
      return { text: 'times', seconds: 6 }
    })
    await tick()
    const slow = s.patches.find((p) => p['slow'] === true)
    expect(slow?.['note']).toMatch(/computer is slower/)
    expect(s.patches.find((p) => p['done'] === 1)?.['note']).toBe('')
    expect(s.patches.find((p) => p['done'] === 3)?.['etaSeconds']).toBe(0)
  })

  it('cancels from the card and tells the agent once', async () => {
    const s = sink()
    const jobs = createVoiceJobs()
    jobs.attach(s.sink)
    await jobs.start('g', { total: 3 }, waitsForAbort)
    await tick()
    expect(jobs.isActive('g')).toBe(true)
    expect(jobs.cancel('g')).toBe(true)
    await tick()
    expect(s.patches.at(-1)).toMatchObject({ state: 'cancelled' })
    expect(s.notes).toHaveLength(1)
    expect(jobs.isActive('g')).toBe(false)
    expect(jobs.cancel('g')).toBe(false)
  })

  it('does not count a cancelled or failed earlier job as one ahead in the queue', async () => {
    const s = sink()
    const jobs = createVoiceJobs()
    jobs.attach(s.sink)
    await jobs.start('g', { total: 3 }, waitsForAbort)
    await tick()
    jobs.cancel('g')
    await tick()
    await jobs.start('h', { total: 3 }, async () => Promise.reject(new Error('boom')))
    await tick()
    expect((await jobs.start('g', { total: 3 }, waitsForAbort)).ahead).toBe(0)
    expect((await jobs.start('k', { total: 3 }, waitsForAbort)).ahead).toBe(1)
  })

  it('a new script replaces the running one without telling the agent it was cancelled', async () => {
    const s = sink()
    const jobs = createVoiceJobs()
    jobs.attach(s.sink)
    await jobs.start('g', { total: 3 }, waitsForAbort)
    await tick()
    await jobs.start('g', { total: 2 }, async () => ({ text: 'second', seconds: 1 }))
    await tick()
    await tick()
    expect(s.notes).toHaveLength(1)
    expect(s.notes[0]).toMatch(/second/)
  })

  it('marks a block left running by a closed app as interrupted', async () => {
    const s = sink()
    const jobs = createVoiceJobs()
    jobs.attach(s.sink)
    const stale = {
      type: 'voiceover',
      id: 'b1',
      state: 'running',
      done: 1,
      total: 4,
    } as MessageBlock
    await jobs.settle('g', [stale])
    expect(s.patches[0]).toMatchObject({ state: 'interrupted' })
  })
})

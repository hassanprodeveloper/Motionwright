import { describe, expect, it } from 'vitest'
import { voiceoverView, type VoiceoverBlockData } from './voiceover-job-view'

const block = (p: Partial<VoiceoverBlockData> = {}): VoiceoverBlockData => ({
  type: 'voiceover',
  id: 'v',
  state: 'running',
  done: 7,
  total: 22,
  startedAt: 1_000,
  ...p,
})

describe('voiceoverView', () => {
  it('shows lines done, elapsed time counting up and the measured time left', () => {
    const v = voiceoverView(block({ etaSeconds: 72 }), 31_000)
    expect(v.title).toBe('Voiceover 7 of 22 lines')
    expect(v.timing).toBe('30 s elapsed · about 1 min 12 s left')
    expect(v.percent).toBe(32)
    expect(v.canCancel).toBe(true)
  })

  it('gives no time left before it was measured', () => {
    expect(voiceoverView(block({ done: 1 }), 5_000).timing).toBe('4 s elapsed')
  })

  it('carries the slow-computer note', () => {
    const note = 'This is taking longer because this computer is slower.'
    expect(voiceoverView(block({ slow: true, note }), 9_000).note).toBe(note)
  })

  it('drops the slow note once it is done', () => {
    const done = block({ state: 'done', slow: true, note: 'taking longer', endedAt: 9_000 })
    expect(voiceoverView(done, 9_000).note).toBeUndefined()
  })

  it('says it is waiting when queued and cannot show a percentage', () => {
    const v = voiceoverView(block({ state: 'queued', done: 0, startedAt: undefined }), 0)
    expect(v.title).toBe('Voiceover waiting')
    expect(v.isIndeterminate).toBe(true)
    expect(v.canCancel).toBe(true)
  })

  it('freezes the elapsed time when it is over', () => {
    const v = voiceoverView(block({ state: 'done', done: 22, endedAt: 61_000 }), 999_000)
    expect(v.title).toBe('Voiceover ready')
    expect(v.timing).toBe('1 min elapsed')
    expect(v.percent).toBe(100)
    expect(v.canCancel).toBe(false)
  })

  it('shows the finishing phase without a percentage', () => {
    const v = voiceoverView(block({ done: 22, phase: 'finishing', etaSeconds: 3 }), 2_000)
    expect(v.title).toMatch(/captions/)
    expect(v.isIndeterminate).toBe(true)
    expect(v.timing).not.toMatch(/left/)
  })
})

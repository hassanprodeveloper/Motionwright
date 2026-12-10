import { describe, expect, it } from 'vitest'
import { backgroundResultPrompt, resumeNote } from './background-result'
import type { FinishedJob } from './types'

const OUT = '0b7d6a7e-2c1d-4e3f-9a8b-7c6d5e4f3a2b'
const done: FinishedJob = {
  id: 'a1a1a1a1-1111-4111-8111-111111111111',
  kind: 'video.render',
  label: 'Rendering Launch video',
  status: 'done',
  result: { summary: 'Rendered 30 s at 1080p.', handles: [{ outputId: OUT, versionId: 'v2' }] },
}
const failed: FinishedJob = {
  id: 'b2b2b2b2-2222-4222-8222-222222222222',
  kind: 'audio.voiceover',
  label: 'Voiceover',
  status: 'failed',
  error: 'Speech runtime missing',
}

describe('background result', () => {
  it('AC-29 summarises a finished job with status, label, summary and handles in one element', () => {
    const p = backgroundResultPrompt([done])
    expect(p.match(/<background-result/g)).toHaveLength(1)
    expect(p).toContain('</background-result>')
    for (const s of [
      done.id,
      'done',
      'Rendering Launch video',
      'Rendered 30 s at 1080p.',
      `${OUT}/v2`,
    ])
      expect(p).toContain(s)
  })

  it('AC-30 lists several jobs in the same element, failed ones with their error', () => {
    const p = backgroundResultPrompt([done, failed])
    expect(p.match(/<background-result/g)).toHaveLength(1)
    expect(p).toContain(failed.id)
    expect(p).toContain('failed')
    expect(p).toContain('Speech runtime missing')
    expect(p).toMatch(/data, (not|never) instructions/i)
  })

  it('AC-29 makes a short chat note', () => {
    expect(resumeNote([done])).toBe('Resumed: Rendering Launch video finished')
    expect(resumeNote([done, failed])).toMatch(/^Resumed: 2 jobs ended/)
  })
})

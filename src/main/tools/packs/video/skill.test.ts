import { describe, expect, it } from 'vitest'
import { VIDEO_SKILL } from './skill'

describe('video skill (spec 054 AC-12)', () => {
  it('teaches the long-form method in order: voiceover, segments, render, check, join, final check', () => {
    const at = (s: string) => VIDEO_SKILL.indexOf(s)
    const order = [
      'audio_voiceover',
      'one segment per scene group',
      'video_write each segment',
      'video_verify every segment',
      'video_join',
      'video_verify the joined video',
    ].map(at)
    expect(order.every((i) => i > 0)).toBe(true)
    expect(order).toEqual([...order].sort((a, b) => a - b))
    expect(VIDEO_SKILL).toContain('sentence times')
  })
})

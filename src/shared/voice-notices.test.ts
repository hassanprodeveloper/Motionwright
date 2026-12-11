import { describe, expect, it } from 'vitest'
import { VOICE_SLOW_NOTICE, VOICE_WATERMARK_NOTICE } from './voice-notices'

describe('voice notices', () => {
  it('say minutes on older computers and an inaudible watermark', () => {
    expect(VOICE_SLOW_NOTICE).toMatch(/several minutes.*older computers/)
    expect(VOICE_WATERMARK_NOTICE).toMatch(/inaudible watermark/)
  })
})

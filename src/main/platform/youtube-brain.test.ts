import { afterEach, describe, expect, it, vi } from 'vitest'
import { runBrainContract } from './contract-brain'
import { bundledBrain } from './index'

runBrainContract('YoutubeBrain', () => bundledBrain())

describe('YoutubeBrain', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('guides both YouTube destinations with the six official facts', () => {
    for (const destination of ['youtube-video', 'youtube-short'] as const) {
      const g = bundledBrain().guidance({ destination })
      expect(g?.facts).toHaveLength(6)
      expect(g?.guide).toContain('craft advice')
    }
  })

  it('covers no other destination', () => {
    expect(bundledBrain().guidance({ destination: 'instagram-reel' })).toBeNull()
  })

  it('reports the official page for an over-long title', () => {
    const [i] = bundledBrain().check({ destination: 'youtube-short', title: 'x'.repeat(120) })
    expect(i?.source).toBe('https://support.google.com/youtube/answer/57407')
  })

  it('makes no network request', () => {
    const fetch = vi.fn(() => {
      throw new Error('network is not allowed')
    })
    vi.stubGlobal('fetch', fetch)
    const brain = bundledBrain()
    brain.guidance({ destination: 'youtube-video' })
    brain.check({ destination: 'youtube-video', title: 'x'.repeat(101) })
    expect(fetch).not.toHaveBeenCalled()
  })
})

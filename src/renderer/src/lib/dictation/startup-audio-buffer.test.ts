import { describe, expect, it } from 'vitest'
import { StartupAudioBuffer } from './startup-audio-buffer'

const frame = (n: number): Float32Array => new Float32Array(n)

describe('StartupAudioBuffer', () => {
  it('flushes held frames in order, then stops buffering', async () => {
    const buffer = new StartupAudioBuffer()
    buffer.buffering = true
    buffer.append({ samples: frame(1), sessionId: 'a' })
    buffer.append({ samples: frame(2), sessionId: 'a' })
    const sent: number[] = []
    await buffer.flush(async (samples) => void sent.push(samples.length))
    expect(sent).toEqual([1, 2])
    expect(buffer.buffering).toBe(false)
  })

  it('drops the oldest frames past the startup time limit', async () => {
    const buffer = new StartupAudioBuffer()
    const big = 25 * 16000 // 25 s each; the limit is 60 s
    for (let i = 0; i < 3; i += 1) buffer.append({ samples: frame(big), sessionId: String(i) })
    const sessions: string[] = []
    await buffer.flush(async (_s, sessionId) => void sessions.push(sessionId))
    expect(sessions).toEqual(['1', '2'])
  })

  it('a reset during a flush ends it without clearing the new buffer', async () => {
    const buffer = new StartupAudioBuffer()
    buffer.append({ samples: frame(1), sessionId: 'a' })
    buffer.append({ samples: frame(1), sessionId: 'a' })
    let calls = 0
    await buffer.flush(async () => {
      calls += 1
      buffer.reset()
      buffer.buffering = true
    })
    expect(calls).toBe(1)
    expect(buffer.buffering).toBe(true)
  })
})

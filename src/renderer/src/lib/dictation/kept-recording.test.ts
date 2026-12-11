import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  createDictationKeptRecording,
  canRetryDictation,
  transcribeKeptRecording,
} from './kept-recording'
import { createDictationTranscriptDelivery } from './transcript-delivery'

const toasts = { retryOverlapUnmatched: vi.fn() }
const delivery = () => createDictationTranscriptDelivery({ missedText: vi.fn() })

afterEach(() => vi.unstubAllGlobals())

describe('kept recording', () => {
  it('can be retried once some audio was kept and nothing was dropped', () => {
    const kept = createDictationKeptRecording(null, delivery())
    expect(canRetryDictation(kept)).toBe(false)
    kept.keep(new Float32Array(1600))
    expect(canRetryDictation(kept)).toBe(true)
    expect(canRetryDictation(null)).toBe(false)
  })

  it('drops audio past the ten-minute cap and then cannot be retried', () => {
    const kept = createDictationKeptRecording(null, delivery())
    kept.keep(new Float32Array(10 * 60 * 16000))
    expect(kept.complete).toBe(true)
    kept.keep(new Float32Array(1600))
    expect(kept.complete).toBe(false)
    expect(canRetryDictation(kept)).toBe(false)
  })

  it('stays retryable when the host itself stopped at its cap', () => {
    const kept = createDictationKeptRecording(null, delivery())
    kept.keep(new Float32Array(10 * 60 * 16000))
    kept.reachedHostLimit()
    kept.keep(new Float32Array(1600))
    expect(canRetryDictation(kept)).toBe(true)
  })

  it('retries by starting, feeding ten-second blocks and inserting only what is new', async () => {
    const landed: string[] = []
    const target = { root: {} as HTMLElement, insert: (t: string) => (landed.push(t), true) }
    const deliver = delivery()
    const kept = createDictationKeptRecording(target, deliver)
    deliver('one two three four five', target)
    await deliver.settled()
    for (let i = 0; i < 250; i += 1) kept.keep(new Float32Array(1600)) // 25 s
    const fed: number[] = []
    vi.stubGlobal('window', {
      api: {
        dictation: {
          start: vi.fn().mockResolvedValue(undefined),
          feed: vi.fn(async (samples: Float32Array) => (fed.push(samples.length), false)),
          cancel: vi.fn().mockResolvedValue(undefined),
        },
      },
    })
    let sink: (text: string) => void = () => {}
    await transcribeKeptRecording({
      toasts,
      recording: kept,
      modelId: 'm',
      sessionId: 's',
      isCurrent: () => true,
      routeFinals: (s) => (sink = s),
      finish: async (beforeEnd) => {
        sink('one two three four five six seven')
        beforeEnd()
      },
      fail: () => {},
    })
    expect(fed).toEqual([160000, 160000, 80000])
    await deliver.settled()
    expect(landed).toEqual(['one two three four five', 'six seven'])
  })

  it('reports a failed start through fail', async () => {
    const kept = createDictationKeptRecording(null, delivery())
    vi.stubGlobal('window', {
      api: {
        dictation: {
          start: vi.fn().mockRejectedValue(new Error('no model')),
          cancel: vi.fn().mockResolvedValue(undefined),
        },
      },
    })
    const fail = vi.fn()
    await transcribeKeptRecording({
      toasts,
      recording: kept,
      modelId: 'm',
      sessionId: 's',
      isCurrent: () => true,
      routeFinals: () => {},
      finish: async () => {},
      fail,
    })
    expect(fail).toHaveBeenCalledWith('Error: no model')
  })
})

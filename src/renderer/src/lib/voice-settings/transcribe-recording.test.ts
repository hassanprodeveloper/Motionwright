import { describe, expect, it } from 'vitest'
import type { DictationEvent } from '@shared/dictation/types'
import { transcribeRecording, type TranscribeDeps } from './transcribe-recording'

function deps(
  emit: (send: (e: DictationEvent) => void) => void,
  failStart = false,
): TranscribeDeps {
  let listener: (e: DictationEvent) => void = () => undefined
  const calls: string[] = []
  const d: TranscribeDeps = {
    sessionId: 's1',
    subscribe: (l) => {
      listener = l
      return () => undefined
    },
    bridge: {
      start: async () => {
        if (failStart) throw new Error('nope')
      },
      feed: async () => false,
      stop: async () => emit((e) => listener(e)),
      cancel: async () => void calls.push('cancel'),
    },
  }
  return d
}

describe('transcribeRecording', () => {
  it('joins the finals of its own session', async () => {
    const d = deps((send) => {
      send({ type: 'final', sessionId: 's1', text: 'hello' })
      send({ type: 'final', sessionId: 'other', text: 'no' })
      send({ type: 'final', sessionId: 's1', text: 'world' })
    })
    expect(await transcribeRecording('m', new Float32Array(1), 16000, d)).toBe('hello world')
  })
  it('throws the session error', async () => {
    const d = deps((send) => send({ type: 'error', sessionId: 's1', error: 'boom' }))
    await expect(transcribeRecording('m', new Float32Array(1), 16000, d)).rejects.toThrow('boom')
  })
  it('rethrows a start failure', async () => {
    await expect(
      transcribeRecording(
        'm',
        new Float32Array(1),
        16000,
        deps(() => undefined, true),
      ),
    ).rejects.toThrow('nope')
  })
})

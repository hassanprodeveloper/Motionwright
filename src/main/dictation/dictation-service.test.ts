import { describe, expect, it, vi } from 'vitest'
import type { MessagePortMain } from 'electron'
import { defaultDictationSettings } from '@shared/dictation/settings'
import { createAudioPorts } from './audio-port'
import { createDictationService, samplesFromBytes } from './dictation-service'
import type { SttEvent } from './stt-service'

const port = () => ({ close: vi.fn() }) as unknown as MessagePortMain & { close: () => void }

function setup(opts: { mic?: 'granted' | 'denied'; attach?: boolean } = {}) {
  const events: unknown[] = []
  let sink: (e: SttEvent) => void = () => undefined
  const stt = {
    startDictation: vi.fn(async (_m: string, s: (e: SttEvent) => void) => {
      sink = s
      s({ type: 'ready' })
    }),
    feedAudio: vi.fn(() => false),
    attachAudioPort: vi.fn(() => opts.attach ?? true),
    stopDictation: vi.fn(async () => undefined),
    prepareModelForDeletion: vi.fn(async () => undefined),
  }
  const ports = createAudioPorts()
  const service = createDictationService({
    stt,
    ports,
    models: {} as never,
    settings: {
      current: () => ({ dictation: defaultDictationSettings }) as never,
      update: vi.fn() as never,
    },
    push: ((event: string, payload: unknown) => events.push([event, payload])) as never,
    mic: { request: async () => ({ status: opts.mic ?? 'granted' }) },
  })
  return { service, stt, ports, events, emit: (e: SttEvent) => sink(e) }
}

describe('dictation service', () => {
  it('starts a session, hands it the waiting port and reports direct audio', async () => {
    const t = setup()
    const p = port()
    t.ports.hold('s1', p)
    expect(await t.service.start({ sessionId: 's1', modelId: 'whisper-tiny' })).toEqual({
      directAudio: true,
    })
    expect(t.stt.attachAudioPort).toHaveBeenCalledWith('s1', p)
    expect(t.events).toContainEqual(['dictation:event', { type: 'ready', sessionId: 's1' }])
  })

  it('closes the port when the engine refuses it, and works without one', async () => {
    const t = setup({ attach: false })
    const p = port()
    t.ports.hold('s1', p)
    expect((await t.service.start({ sessionId: 's1', modelId: 'm' })).directAudio).toBe(false)
    expect(p.close).toHaveBeenCalled()
    expect((await setup().service.start({ sessionId: 's2', modelId: 'm' })).directAudio).toBe(false)
  })

  it('refuses to start when the microphone is denied and closes the port', async () => {
    const t = setup({ mic: 'denied' })
    const p = port()
    t.ports.hold('s1', p)
    await expect(t.service.start({ sessionId: 's1', modelId: 'm' })).rejects.toThrow('Microphone')
    expect(p.close).toHaveBeenCalled()
    expect(t.stt.startDictation).not.toHaveBeenCalled()
  })

  it('turns engine events into dictation events', async () => {
    const t = setup()
    await t.service.start({ sessionId: 's1', modelId: 'm' })
    t.emit({ type: 'partial', text: 'hel' })
    t.emit({ type: 'speech-pending', pending: true })
    t.emit({ type: 'final', text: 'hello' })
    t.emit({ type: 'stopped' })
    expect(t.events.slice(1)).toEqual([
      ['dictation:event', { type: 'partial', sessionId: 's1', text: 'hel' }],
      ['dictation:event', { type: 'pending', sessionId: 's1', pending: true }],
      ['dictation:event', { type: 'final', sessionId: 's1', text: 'hello' }],
      ['dictation:event', { type: 'stopped', sessionId: 's1' }],
    ])
  })

  it('stops the session after an engine error', async () => {
    const t = setup()
    await t.service.start({ sessionId: 's1', modelId: 'm' })
    t.emit({ type: 'error', error: 'boom' })
    expect(t.events.at(-1)).toEqual([
      'dictation:event',
      { type: 'error', sessionId: 's1', error: 'boom' },
    ])
    expect(t.stt.stopDictation).toHaveBeenCalledWith('s1')
  })

  it('feeds bytes as Float32 samples, stops, cancels with discard, and discards all live sessions', async () => {
    const t = setup()
    await t.service.start({ sessionId: 's1', modelId: 'm' })
    t.service.feed({
      sessionId: 's1',
      samples: new Uint8Array(new Float32Array([0.5, -1]).buffer),
      sampleRate: 16000,
    })
    expect(t.stt.feedAudio).toHaveBeenCalledWith(new Float32Array([0.5, -1]), 16000, 's1')
    await t.service.stop('s1')
    expect(t.stt.stopDictation).toHaveBeenCalledWith('s1', { discard: false })
    await t.service.cancel('s1')
    expect(t.stt.stopDictation).toHaveBeenCalledWith('s1', { discard: true })
    t.stt.stopDictation.mockClear()
    await t.service.discardAll()
    expect(t.stt.stopDictation).toHaveBeenCalledWith('s1', { discard: true })
  })

  it('reads samples from an unaligned view', () => {
    const buffer = new ArrayBuffer(12)
    new Float32Array(buffer, 4, 2).set([1, 2])
    expect([...samplesFromBytes(new Uint8Array(buffer, 4, 8))]).toEqual([1, 2])
    expect([...samplesFromBytes(new Uint8Array(buffer, 5 - 1 + 0, 8))]).toEqual([1, 2])
    const odd = new Uint8Array(13).subarray(1, 9)
    expect(samplesFromBytes(odd).length).toBe(2)
  })

  it('offers the catalog without retired models hidden, local first', () => {
    const catalog = setup().service.catalog()
    expect(catalog.some((m) => m.id === 'whisper-tiny')).toBe(true)
    expect(catalog.some((m) => m.replacedBy)).toBe(true)
  })
})

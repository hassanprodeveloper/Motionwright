import { describe, expect, it, vi } from 'vitest'
import { createDictationBridge, type DictationIpc } from './dictation-bridge'

function fakeIpc(directAudio: boolean) {
  const ports: MessagePort[] = []
  const calls: Array<[string, unknown]> = []
  const ipc: DictationIpc = {
    postMessage: (channel, message, transfer) => {
      calls.push([channel, message])
      ports.push(...transfer)
    },
    invoke: vi.fn((channel: string, input: unknown) => {
      calls.push([channel, input])
      return Promise.resolve(channel === 'dictation:start' ? { directAudio } : false)
    }),
  }
  return { ipc, ports, calls }
}

describe('createDictationBridge', () => {
  it('posts the port before invoking start', async () => {
    const { ipc, calls, ports } = fakeIpc(false)
    await createDictationBridge(ipc).start('m', 's1')
    expect(calls.map(([c]) => c)).toEqual(['dictation:audioPort', 'dictation:start'])
    expect(calls[1]?.[1]).toEqual({ modelId: 'm', sessionId: 's1' })
    expect(ports).toHaveLength(1)
    ports[0]?.close()
  })

  it('feeds over invoke as bytes when the session has no port', async () => {
    const { ipc, calls, ports } = fakeIpc(false)
    const bridge = createDictationBridge(ipc)
    await bridge.start('m', 's1')
    const samples = new Float32Array([0.5, -0.5])
    await bridge.feed(samples, 16000, 's1')
    const [channel, input] = calls[2] ?? []
    expect(channel).toBe('dictation:feed')
    const body = input as { samples: Uint8Array; sampleRate: number }
    expect(body.samples).toBeInstanceOf(Uint8Array)
    expect(body.samples.byteLength).toBe(8)
    expect(body.sampleRate).toBe(16000)
    ports[0]?.close()
  })

  it('feeds the port, ends it on stop, and never invokes feed', async () => {
    const { ipc, calls, ports } = fakeIpc(true)
    const bridge = createDictationBridge(ipc)
    await bridge.start('m', 's1')
    const received: unknown[] = []
    const remote = ports[0]
    if (!remote) throw new Error('no port')
    remote.onmessage = (e) => received.push(e.data)
    expect(await bridge.feed(new Float32Array(4), 16000, 's1')).toBe(false)
    await bridge.stop('s1')
    await new Promise((r) => setTimeout(r, 20))
    expect(received.map((m) => (m as { type: string }).type)).toEqual(['feed', 'end'])
    expect(calls.some(([c]) => c === 'dictation:feed')).toBe(false)
    expect(calls.at(-1)).toEqual(['dictation:stop', { sessionId: 's1' }])
    remote.close()
  })

  it('cancel invokes dictation:cancel', async () => {
    const { ipc, calls, ports } = fakeIpc(true)
    const bridge = createDictationBridge(ipc)
    await bridge.start('m', 's1')
    await bridge.cancel('s1')
    expect(calls.at(-1)).toEqual(['dictation:cancel', { sessionId: 's1' }])
    ports[0]?.close()
  })
})

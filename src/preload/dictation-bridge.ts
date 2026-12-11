// Adapted from Orca src/preload/api/speech/speech-bridge.ts (MIT, © 2026 Lovecast Inc.).
import type { SpeechAudioPortMessage } from '@shared/dictation/types'

/** The two `ipcRenderer` calls the bridge needs, so a test can stand in for Electron. */
export type DictationIpc = {
  invoke: (channel: string, input: unknown) => Promise<unknown>
  postMessage: (channel: string, message: unknown, transfer: MessagePort[]) => void
}

export type DictationBridge = {
  /** Offers main a port for the session's audio, then starts it. */
  start: (modelId: string, sessionId: string) => Promise<void>
  /** Resolves true when a cloud session's upload cap is full. */
  feed: (samples: Float32Array, sampleRate: number, sessionId: string) => Promise<boolean>
  stop: (sessionId: string) => Promise<void>
  cancel: (sessionId: string) => Promise<void>
}

/** Orca's speech bridge: on-device sessions get a port to the speech process, so their audio skips main. */
export function createDictationBridge(ipc: DictationIpc): DictationBridge {
  const audioPorts = new Map<string, MessagePort>()
  const closePort = (sessionId: string): void => {
    audioPorts.get(sessionId)?.close()
    audioPorts.delete(sessionId)
  }
  return {
    async start(modelId, sessionId) {
      const { port1, port2 } = new MessageChannel()
      // Sent ahead of the start on the same pipe, so main holds it when the start lands.
      ipc.postMessage('dictation:audioPort', sessionId, [port2])
      let directAudio = false
      try {
        const result = (await ipc.invoke('dictation:start', { modelId, sessionId })) as
          { directAudio?: boolean } | undefined
        directAudio = result?.directAudio === true
      } finally {
        if (directAudio) {
          audioPorts.set(sessionId, port1)
        } else {
          port1.close()
        }
      }
    },
    feed(samples, sampleRate, sessionId) {
      const port = audioPorts.get(sessionId)
      if (port) {
        port.postMessage({ type: 'feed', samples, sampleRate } satisfies SpeechAudioPortMessage)
        // Only cloud sessions have an upload cap, and they never get a port.
        return Promise.resolve(false)
      }
      // A byte view preserves sample bytes across the contextBridge/IPC boundary.
      const bytes = new Uint8Array(samples.buffer, samples.byteOffset, samples.byteLength)
      return ipc.invoke('dictation:feed', {
        sessionId,
        samples: bytes,
        sampleRate,
      }) as Promise<boolean>
    },
    stop(sessionId) {
      const port = audioPorts.get(sessionId)
      if (port) {
        // The speech process finishes the stream only after this, so the last frames land.
        port.postMessage({ type: 'end' } satisfies SpeechAudioPortMessage)
        closePort(sessionId)
      }
      return ipc.invoke('dictation:stop', { sessionId }) as Promise<void>
    },
    cancel(sessionId) {
      closePort(sessionId)
      return ipc.invoke('dictation:cancel', { sessionId }) as Promise<void>
    },
  }
}

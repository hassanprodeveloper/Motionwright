import type { MessagePortMain } from 'electron'

/** Where the preload's audio ports wait between `dictation:audioPort` and the `dictation:start` that uses it. */
export type AudioPorts = {
  /** Keeps `port` for `sessionId`, closing one already waiting. */
  hold: (sessionId: string, port: MessagePortMain) => void
  /** The waiting port, removed from the registry. */
  take: (sessionId: string) => MessagePortMain | undefined
  /** Closes every waiting port (the renderer went away). */
  closeAll: () => void
}

export function createAudioPorts(): AudioPorts {
  const waiting = new Map<string, MessagePortMain>()
  return {
    hold: (sessionId, port) => {
      waiting.get(sessionId)?.close()
      waiting.set(sessionId, port)
    },
    take: (sessionId) => {
      const port = waiting.get(sessionId)
      waiting.delete(sessionId)
      return port
    },
    closeAll: () => {
      for (const port of waiting.values()) port.close()
      waiting.clear()
    },
  }
}

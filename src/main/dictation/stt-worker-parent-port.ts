// Adapted from Orca src/main/speech/stt-worker-parent-port.ts (MIT, © 2026 Lovecast Inc.).
import type { MessagePortMain } from 'electron'

export type SttWorkerParentPort = {
  post(message: unknown): void
  onMessage(listener: (message: unknown, ports: readonly MessagePortMain[]) => void): void
}

/** The worker runs only as an Electron utility process; its parent is the main process. */
export function connectSttWorkerParentPort(): SttWorkerParentPort {
  const parentPort = process.parentPort
  return {
    post: (message) => parentPort.postMessage(message),
    onMessage: (listener) => parentPort.on('message', (event) => listener(event.data, event.ports)),
  }
}

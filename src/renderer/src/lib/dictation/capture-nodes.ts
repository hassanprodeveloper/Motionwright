// Adapted from Orca src/renderer/src/components/dictation/use-audio-capture.ts (MIT, © 2026 Lovecast Inc.).

export type Nodes = {
  stream: MediaStream | null
  context: AudioContext | null
  source: MediaStreamAudioSourceNode | null
  processor: AudioWorkletNode | null
  trackLostCleanup: (() => void) | null
}

export const closeContext = (context: AudioContext | null): void => {
  if (context && context.state !== 'closed') void context.close()
}

export const emptyNodes = (): Nodes => ({
  stream: null,
  context: null,
  source: null,
  processor: null,
  trackLostCleanup: null,
})

/** Disconnects the graph, closes the context and stops the mic's tracks. */
export function releaseNodes(nodes: Nodes): void {
  nodes.trackLostCleanup?.()
  nodes.processor?.disconnect()
  nodes.source?.disconnect()
  closeContext(nodes.context)
  nodes.stream?.getTracks().forEach((track) => track.stop())
}

/** Calls `onEnded` when the input device goes away; returns the unsubscribe. */
export function watchTrackEnded(track: MediaStreamTrack, onEnded: () => void): () => void {
  track.addEventListener('ended', onEnded)
  return () => track.removeEventListener('ended', onEnded)
}

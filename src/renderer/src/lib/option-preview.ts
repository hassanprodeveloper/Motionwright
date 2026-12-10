import { createVoicePlayer } from './voice-player'
import type { VoicePlayerState } from './voice-player'
import { invoke as ipc } from './ipc'

type Source =
  { kind: 'sample'; id: string } | { kind: 'library'; library: 'voices' | 'music'; id: string }

/** Where a dropdown option's audio lives. Presets, generated music and the brand kit have no stored sound. */
export function previewSource(value: string): Source | undefined {
  if (value.startsWith('sample:')) return { kind: 'sample', id: value.slice(7) }
  if (value.startsWith('rec:')) return { kind: 'library', library: 'voices', id: value.slice(4) }
  if (value.startsWith('own:')) return { kind: 'library', library: 'voices', id: value.slice(4) }
  if (value.startsWith('track:')) return { kind: 'library', library: 'music', id: value.slice(6) }
  return undefined
}

type Invoke = (channel: string, input: unknown) => Promise<unknown>

/** A playable URL for an option, or `missing` when the file is gone. */
export async function resolvePreviewUrl(
  value: string,
  invoke: Invoke = ipc as Invoke,
): Promise<{ url: string } | { missing: true }> {
  const source = previewSource(value)
  if (!source) return { missing: true }
  if (source.kind === 'sample')
    return (await invoke('voices:sampleUrl', { id: source.id })) as
      { url: string } | { missing: true }
  const url = await invoke('library:previewUrl', { library: source.library, id: source.id })
  return typeof url === 'string' ? { url } : { missing: true }
}

const listeners = new Set<(s: VoicePlayerState) => void>()
/** One player for every dropdown, so a voice and a track never play over each other. */
export const optionPlayer = createVoicePlayer({
  sampleUrl: (value) => resolvePreviewUrl(value),
  createAudio: (url) => new Audio(url),
  onChange: (s) => listeners.forEach((l) => l(s)),
})
optionPlayer.connect()

export const subscribeOptionPlayer = (l: (s: VoicePlayerState) => void): (() => void) => {
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}

import { EntryName } from '@shared/library'
import type { LibraryName } from '@shared/library'

export const libraryTitle = (library: LibraryName): string =>
  library === 'voices' ? 'Voices' : 'Music'

/** "0:05" style length. */
export function durationLabel(seconds: number): string {
  const whole = Math.floor(seconds)
  return `${String(Math.floor(whole / 60))}:${String(whole % 60).padStart(2, '0')}`
}

export const emptyLabel = (library: LibraryName): string =>
  library === 'voices'
    ? 'No narration recording yet. Add one to use your own voice, or pick a preset voice when the voice module is installed.'
    : 'No track yet. Generated music is always available; add a track to use your own.'

export const addLabel = (library: LibraryName): string =>
  library === 'voices' ? 'Add narration recording' : 'Add track'

/** A plain-language reason the name is not allowed, or undefined when it is fine. */
export function nameProblem(name: string): string | undefined {
  if (name.trim().length === 0) return 'Enter a name.'
  return EntryName.safeParse(name).success ? undefined : 'Use at most 60 characters.'
}

/** The delete confirmation; warns first when generations use the entry (ADR 0009). */
export function deleteLibraryPrompt(name: string, count: number): { title: string; body: string } {
  const base = 'It moves to the trash. Videos already made keep their sound.'
  return {
    title: `Delete "${name}"?`,
    body:
      count > 0
        ? `${String(count)} ${count === 1 ? 'generation uses' : 'generations use'} it. ${base} They will need another choice next time.`
        : base,
  }
}

/** Electron wraps errors thrown in main; show only the plain reason. */
export function plainReason(error: unknown, fallback: string): string {
  if (!(error instanceof Error)) return fallback
  return error.message.replace(/^Error invoking remote method '[^']*': (Error: )?/, '') || fallback
}

/** The chat message sent after an entry is added from the slide-over; the agent then sets it with update_settings. */
export const pickedMessage = (library: LibraryName, name: string): string =>
  library === 'voices'
    ? `I added the narration recording "${name}". Please use it as the voice.`
    : `I added the track "${name}". Please use it as the music.`

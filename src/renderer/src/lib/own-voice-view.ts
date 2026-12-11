import { EntryName } from '@shared/voices'

/** `m:ss` of a length in seconds. */
export function durationLabel(seconds: number): string {
  const whole = Math.floor(seconds)
  return `${String(Math.floor(whole / 60))}:${String(whole % 60).padStart(2, '0')}`
}

/** Why a name is not allowed, or undefined when it is fine. */
export function nameProblem(name: string): string | undefined {
  if (name.trim().length === 0) return 'Enter a name.'
  return EntryName.safeParse(name).success ? undefined : 'Use at most 60 characters.'
}

/** The delete confirmation. Videos already made keep their sound; a kit or chat that names it must pick again. */
export function deleteVoicePrompt(
  name: string,
  usedBy: readonly string[] = [],
): { title: string; body: string } {
  const warning = usedBy.length > 0 ? `In use by ${usedBy.join(', ')}. ` : ''
  return {
    title: `Delete "${name}"?`,
    body:
      warning +
      'The voice and its audio are removed. Videos already made keep their sound. A brand kit or chat that uses this voice will show "Voice no longer available" and ask you to pick another.',
  }
}

/** Electron wraps errors thrown in main; show only the plain reason. */
export function plainReason(error: unknown, fallback: string): string {
  if (!(error instanceof Error)) return fallback
  return error.message.replace(/^Error invoking remote method '[^']*': (Error: )?/, '') || fallback
}

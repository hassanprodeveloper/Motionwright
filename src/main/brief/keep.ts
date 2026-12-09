import type { GenerationSettings } from '@shared/generation'

/**
 * The start form is drawn before the user sees what a design brief set, so an empty answer must not wipe it:
 * style, voice and music fall back to what the brief applied; a choice the user made in the form wins.
 */
export function keepBriefLook(
  current: GenerationSettings,
  next: GenerationSettings,
): GenerationSettings {
  const voice = next.voice ?? current.voice
  return {
    ...next,
    style: next.style ?? current.style,
    voice,
    music: next.music ?? current.music,
    captions:
      voice !== null && voice === current.voice && next.voice === null
        ? current.captions
        : next.captions,
  }
}

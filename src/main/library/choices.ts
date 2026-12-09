import { PRESET_VOICES } from '@shared/library'
import type { LibraryEntry, VoicePreset } from '@shared/library'
import { findVoiceSample, voiceSampleLabel } from '@shared/voice-samples'
import type { VoiceSample } from '@shared/voice-samples'

/** What a generation can pick for sound right now: the installed presets and the user's own entries. */
export type AudioChoices = {
  presets: VoicePreset[]
  /** Sample voices; empty until the voice pack is installed (spec 038). */
  samples: VoiceSample[]
  recordings: LibraryEntry[]
  tracks: LibraryEntry[]
}

export const emptyChoices: AudioChoices = { presets: [], samples: [], recordings: [], tracks: [] }

export type Option = { value: string; label: string }

/** "No voiceover" is always first; presets only appear when the voice module is ready. */
export const voiceOptions = (c: AudioChoices): Option[] => [
  { value: '', label: 'No voiceover' },
  ...c.presets.map((p) => ({ value: p.id, label: `${p.label} (${p.language})` })),
  ...c.samples.map((v) => ({ value: `sample:${v.id}`, label: voiceSampleLabel(v) })),
  ...c.recordings.map((r) => ({ value: `rec:${r.id}`, label: `${r.name} (narration recording)` })),
]

export const musicOptions = (c: AudioChoices): Option[] => [
  { value: '', label: 'None' },
  { value: 'generated', label: 'Generated music' },
  ...c.tracks.map((t) => ({ value: `track:${t.id}`, label: t.name })),
]

/** Preset ids are valid whenever they are in the catalog, so a script can be made once the module is installed. */
export const isValidVoice = (c: AudioChoices, setting: string | null): boolean =>
  setting === null ||
  PRESET_VOICES.some((p) => p.id === setting) ||
  (setting.startsWith('sample:') && findVoiceSample(setting.slice(7)) !== undefined) ||
  c.recordings.some((r) => `rec:${r.id}` === setting)

export const isValidMusic = (c: AudioChoices, setting: string | null): boolean =>
  setting === null || setting === 'generated' || c.tracks.some((t) => `track:${t.id}` === setting)

/** The line the agent reads each turn so it never offers a choice that does not exist. */
export function describeChoices(c: AudioChoices): string {
  const voices = voiceOptions(c).map((o) =>
    o.value ? `${o.value} = ${o.label}` : `null = ${o.label}`,
  )
  const music = musicOptions(c).map((o) =>
    o.value ? `${o.value} = ${o.label}` : `null = ${o.label}`,
  )
  const note = c.presets.length === 0 ? ' Preset voices need the voice module (Setup page).' : ''
  const samples =
    c.samples.length > 0
      ? ' Sample voices are spoken by the voice engine and can take minutes: keep the script short. If make_voiceover says the voice pack or engine is missing, tell the user to install it on the Setup page.'
      : ''
  return `Voice choices: ${voices.join('; ')}.${note}${samples}\nMusic choices: ${music.join('; ')}.`
}

/** The name a version snapshot keeps, so an old version still reads right after the entry is deleted. */
export function displayName(
  c: AudioChoices,
  which: 'voice' | 'music',
  setting: string | null,
): string | undefined {
  if (!setting) return undefined
  if (which === 'voice') {
    if (setting.startsWith('rec:')) return c.recordings.find((r) => `rec:${r.id}` === setting)?.name
    if (setting.startsWith('sample:')) return findVoiceSample(setting.slice(7))?.name
    return PRESET_VOICES.find((p) => p.id === setting)?.label
  }
  if (setting === 'generated') return 'Generated music'
  return c.tracks.find((t) => `track:${t.id}` === setting)?.name
}

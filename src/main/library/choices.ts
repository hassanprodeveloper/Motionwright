import { isOwnVoice } from '@shared/library'
import type { LibraryEntry } from '@shared/library'
import { findVoiceSample, voiceSampleLabel } from '@shared/voice-samples'
import type { VoiceSample } from '@shared/voice-samples'
import type { LibraryStore } from './store'

/** What a generation can pick for sound right now: the sample voices and the user's own entries. */
export type AudioChoices = {
  /** Sample voices; empty until the voice pack is installed (spec 038). */
  samples: VoiceSample[]
  recordings: LibraryEntry[]
  /** The user's own voices (`own:<id>`), spoken by the voice engine like the samples. */
  ownVoices: LibraryEntry[]
  tracks: LibraryEntry[]
}

export const emptyChoices: AudioChoices = { samples: [], recordings: [], ownVoices: [], tracks: [] }

export type Option = { value: string; label: string }

const ownLabel = (v: LibraryEntry): string => `My voice: ${v.name}`

/** "No voiceover" is always first; sample voices appear once the voice pack is installed. */
export const voiceOptions = (c: AudioChoices): Option[] => [
  { value: '', label: 'No voiceover' },
  ...c.samples.map((v) => ({ value: `sample:${v.id}`, label: voiceSampleLabel(v) })),
  ...c.ownVoices.map((v) => ({ value: `own:${v.id}`, label: ownLabel(v) })),
  ...c.recordings.map((r) => ({ value: `rec:${r.id}`, label: `${r.name} (narration recording)` })),
]

export const musicOptions = (c: AudioChoices): Option[] => [
  { value: '', label: 'None' },
  { value: 'generated', label: 'Generated music' },
  ...c.tracks.map((t) => ({ value: `track:${t.id}`, label: t.name })),
]

/** Sample ids are valid whenever they are in the catalogue, so a script can be made once the pack is installed. */
export const isValidVoice = (c: AudioChoices, setting: string | null): boolean =>
  setting === null ||
  (setting.startsWith('sample:') && findVoiceSample(setting.slice(7)) !== undefined) ||
  c.recordings.some((r) => `rec:${r.id}` === setting) ||
  c.ownVoices.some((v) => `own:${v.id}` === setting)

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
  const samples =
    c.samples.length > 0 || c.ownVoices.length > 0
      ? ' Sample voices and own voices (My voice) are spoken by the voice engine and can take minutes: keep the script short. If make_voiceover says the voice pack or engine is missing, tell the user to install it on the Setup page.'
      : ''
  return `Voice choices: ${voices.join('; ')}.${samples}\nMusic choices: ${music.join('; ')}.`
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
    const own = c.ownVoices.find((v) => `own:${v.id}` === setting)
    if (own) return ownLabel(own)
    if (setting.startsWith('sample:')) return findVoiceSample(setting.slice(7))?.name
    return undefined
  }
  if (setting === 'generated') return 'Generated music'
  return c.tracks.find((t) => `track:${t.id}` === setting)?.name
}

/** The voices library split into narration recordings and the user's own voices. */
export async function voiceEntries(
  library: Pick<LibraryStore, 'list'>,
): Promise<Pick<AudioChoices, 'recordings' | 'ownVoices'>> {
  const all = await library.list('voices')
  return { recordings: all.filter((e) => !isOwnVoice(e)), ownVoices: all.filter(isOwnVoice) }
}

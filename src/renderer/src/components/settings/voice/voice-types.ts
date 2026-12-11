import type { DictationSettings } from '@shared/dictation/settings'

/** What every section of the Voice panel gets: the saved dictation settings and a partial writer. */
export type VoiceSectionProps = {
  voice: DictationSettings
  onChange: (patch: Partial<DictationSettings>) => void
}

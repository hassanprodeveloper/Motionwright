import type { Generation, GenerationSettings } from '@shared/generation'
import type { SpeakBlockers } from '../audio/sample-speaker'
import { noVoiceReason, refreshSkipReason } from '../audio/voice-kind'
import type { Version } from '@shared/version'
import type { RefreshOutcome, VideoVoiceStatus } from '@shared/voiceover'

type Deps = {
  generations: {
    list: () => Promise<Generation[]>
    readSettings: (id: string) => Promise<Pick<GenerationSettings, 'voice' | 'removedVoice'>>
  }
  versions: { current: (id: string) => Promise<Version | undefined> }
  refresh: (id: string) => Promise<RefreshOutcome>
  /** Tells whether a sample voice can be spoken now (voice pack and engine). */
  sample?: SpeakBlockers
  /** Cancels a generation's background voiceover (spec 047). */
  cancel?: (id: string) => boolean
}

export type VoiceoverService = {
  /** True when a background voiceover was cancelled. */
  cancel: (id: string) => boolean
  list: () => Promise<VideoVoiceStatus[]>
  refresh: (id: string) => Promise<RefreshOutcome>
}

/** Which videos can be re-voiced (spec 021) and the action itself. The renderer runs the bulk loop item by item. */
export function createVoiceoverService(deps: Deps): VoiceoverService {
  return {
    list: async () => {
      const videos = (await deps.generations.list()).filter((g) => g.kind === 'video')
      return Promise.all(
        videos.map(async (g): Promise<VideoVoiceStatus> => {
          const base = { id: g.id, title: g.title }
          const { voice, removedVoice } = await deps.generations.readSettings(g.id)
          if (!voice) return { ...base, eligible: false, reason: noVoiceReason(removedVoice) }
          const reason = await refreshSkipReason(voice, deps.sample)
          if (reason) return { ...base, eligible: false, reason }
          const current = await deps.versions.current(g.id)
          if (!current) return { ...base, eligible: false, reason: 'It has not been rendered yet.' }
          return { ...base, eligible: true, stage: current.stage }
        }),
      )
    },
    refresh: deps.refresh,
    cancel: (id) => deps.cancel?.(id) ?? false,
  }
}

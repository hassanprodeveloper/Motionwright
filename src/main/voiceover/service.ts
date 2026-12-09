import type { Generation, GenerationSettings } from '@shared/generation'
import { voiceIdOf } from '@shared/library'
import type { Version } from '@shared/version'
import type { RefreshOutcome, VideoVoiceStatus } from '@shared/voiceover'

type Deps = {
  generations: {
    list: () => Promise<Generation[]>
    readSettings: (id: string) => Promise<Pick<GenerationSettings, 'voice'>>
  }
  versions: { current: (id: string) => Promise<Version | undefined> }
  refresh: (id: string) => Promise<RefreshOutcome>
}

export type VoiceoverService = {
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
          const voice = (await deps.generations.readSettings(g.id)).voice
          if (!voice) return { ...base, eligible: false, reason: 'No voiceover.' }
          if (voiceIdOf(voice).kind !== 'preset')
            return {
              ...base,
              eligible: false,
              reason: 'It uses a narration recording, which is played as it is.',
            }
          const current = await deps.versions.current(g.id)
          if (!current) return { ...base, eligible: false, reason: 'It has not been rendered yet.' }
          return { ...base, eligible: true, stage: current.stage }
        }),
      )
    },
    refresh: deps.refresh,
  }
}

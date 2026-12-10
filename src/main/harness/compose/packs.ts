import { randomUUID } from 'node:crypto'
import type { PackDefinition } from '../../tools/types'
import { createAudioPack } from '../../tools/packs/audio'
import { liveAudioRunnerDeps, liveAudioToolDeps } from '../../tools/packs/audio/ports'
import { pack as brandKit } from '../../tools/packs/brand-kit'
import { brandVoice } from '../../tools/packs/brand-kit/store'
import { createImageDesignPack } from '../../tools/packs/image-design'
import { pack as jobs } from '../../tools/packs/jobs'
import { createLogoPack } from '../../tools/packs/logo'
import { createResearchPack } from '../../tools/packs/research'
import { liveResearchDeps } from '../../tools/packs/research/ports'
import { createStudioPack } from '../../tools/packs/studio'
import type { OpenCard } from '../../tools/packs/studio/deps'
import { createVideoPack } from '../../tools/packs/video'
import type { ChatLog } from '../ports'
import type { Core } from './core'
import type { HarnessDeps } from './types'

/** The newest questions or plan card that still waits for the user. */
const openCardOf =
  (chat: Pick<ChatLog, 'read'>) =>
  async (sessionId: string): Promise<OpenCard | undefined> => {
    const { blocks } = await chat.read(sessionId)
    const card = blocks.findLast((b) => b.type === 'questions' || b.type === 'plan')
    if (card?.type === 'questions') return card.answers ? undefined : 'questions'
    if (card?.type === 'plan') return card.decision ? undefined : 'plan'
    return undefined
  }

/**
 * The default packs in `DEFAULT_PACK_IDS` order, built from their ports. Studio, creative and brand
 * packs are wired for real. Audio engines and the research searcher and page reader are W6's adapters
 * (`live*` deps, still stubs until W6 lands); their other ports are wired here.
 */
export function composePacks(deps: HarnessDeps, core: Core): PackDefinition[] {
  const { host } = deps
  const studio = createStudioPack({
    openCard: openCardOf(core.chat),
    newId: deps.newId ?? randomUUID,
    now: deps.now ?? Date.now,
  })
  const audio = createAudioPack(
    { ...liveAudioToolDeps, brandVoice: brandVoice(deps.dataDir) },
    liveAudioRunnerDeps,
  )
  const research = createResearchPack({
    ...liveResearchDeps,
    isEnabled: async () => deps.settings.current().researchEnabled,
    userTexts: async (sessionId) => {
      const { blocks } = await core.chat.read(sessionId)
      return blocks.flatMap((b) => (b.type === 'text' && b.role === 'user' ? [b.text] : []))
    },
  })
  return [
    studio,
    jobs,
    createVideoPack(host),
    createImageDesignPack(host),
    createLogoPack(host),
    brandKit,
    audio,
    research,
  ]
}

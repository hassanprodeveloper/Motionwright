import { randomUUID } from 'node:crypto'
import type { PackDefinition } from '../../tools/types'
import { createAudioPack } from '../../tools/packs/audio'
import { createLiveAudio } from '../../tools/packs/audio/live'
import { createBrandPack } from '../../tools/packs/brand-kit'
import type { BrandPorts } from '../../tools/packs/brand-kit'
import { brandVoice } from '../../tools/packs/brand-kit/store'
import { createImageDesignPack } from '../../tools/packs/image-design'
import { pack as jobs } from '../../tools/packs/jobs'
import { createLogoPack } from '../../tools/packs/logo'
import { createMemoryPack } from '../../tools/packs/memory'
import { pack as motion } from '../../tools/packs/motion'
import { createResearchPack } from '../../tools/packs/research'
import { createLiveResearch } from '../../tools/packs/research/live'
import { createStudioPack } from '../../tools/packs/studio'
import type { OpenCard } from '../../tools/packs/studio/deps'
import { createVideoPack } from '../../tools/packs/video'
import { childEnv } from '../../claude/probe'
import type { ChatLog } from '../ports'
import type { Core } from './core'
import type { MemoryParts } from './memory'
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
 * packs are wired for real, and so are the audio engines (Chatterbox voices, Whisper, synth music from the installed
 * modules) and the research searcher (the user's `claude`) and page reader (guarded Node http).
 */
export function composePacks(
  deps: HarnessDeps,
  core: Core,
  memory: Pick<MemoryParts, 'store' | 'mode' | 'notices'>,
  app: PackDefinition,
  brandPorts: BrandPorts,
): PackDefinition[] {
  const { host } = deps
  const studio = createStudioPack({
    openCard: openCardOf(core.chat),
    newId: deps.newId ?? randomUUID,
    now: deps.now ?? Date.now,
  })
  const liveAudio = createLiveAudio({
    modulePath: deps.modules.pathOf,
    root: deps.root,
    dataDir: deps.dataDir,
  })
  const fakeAudio = deps.packPorts?.audio
  const audio = fakeAudio
    ? createAudioPack(fakeAudio.tools, fakeAudio.runners)
    : createAudioPack(
        { ...liveAudio.tools, brandVoice: brandVoice(deps.dataDir) },
        liveAudio.runners,
      )
  const liveResearch = createLiveResearch({
    claudePath: async () => {
      const status = await deps.engineSetup.getStatus()
      return status.state === 'ready' ? status.path : undefined
    },
    env: () => childEnv(),
    appVersion: deps.appVersion,
  })
  const research = createResearchPack({
    ...liveResearch,
    ...deps.packPorts?.research,
    isEnabled: async () => deps.settings.current().researchEnabled,
    userTexts: async (sessionId) => {
      const { blocks } = await core.chat.read(sessionId)
      return blocks.flatMap((b) => (b.type === 'text' && b.role === 'user' ? [b.text] : []))
    },
  })
  return [
    studio,
    jobs,
    createVideoPack(host, (fakeAudio ?? liveAudio).runners.transcriber),
    createImageDesignPack(host),
    createLogoPack(host),
    createBrandPack(brandPorts),
    audio,
    research,
    createMemoryPack({
      store: memory.store,
      mode: memory.mode,
      chatBlocks: async (sessionId) => (await core.chat.read(sessionId)).blocks,
      announce: (ctx, event) => memory.notices.announce(ctx.session.id, event),
    }),
    motion,
    app,
    ...(deps.extraPacks ?? []),
  ]
}

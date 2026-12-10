import { PackManifest } from '@shared/tools/manifest'
import type { PackDefinition } from '../../types'
import { createAskQuestions } from './ask-questions'
import { updateBrief } from './brief'
import { liveStudioDeps } from './deps'
import type { StudioDeps } from './deps'
import { destinationPresets } from './destinations'
import { note } from './note'
import { updatePlan } from './plan'
import { checkPlatformMetadata } from './platform-metadata'
import { createShowPlan } from './show-plan'
import { STUDIO_SKILL } from './skill'
import { YOUTUBE_GUIDE } from './skill-youtube'

export const studioManifest = PackManifest.parse({
  id: 'studio',
  title: 'Studio',
  summary:
    'Brief, clarifying questions, plan approval, session notes, destination presets and YouTube metadata checks.',
  tier: 'free',
  version: '1.0.0',
})

/** The studio pack (spec 052). Its first five tools are core: listed in every session from the start. */
export const createStudioPack = (deps: StudioDeps): PackDefinition => ({
  manifest: studioManifest,
  skill: [STUDIO_SKILL, YOUTUBE_GUIDE].join('\n\n'),
  tools: [
    createAskQuestions(deps),
    createShowPlan(deps),
    updateBrief,
    note,
    updatePlan,
    destinationPresets,
    checkPlatformMetadata,
  ],
})

export const pack: PackDefinition = createStudioPack(liveStudioDeps)

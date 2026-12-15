import { PackManifest } from '@shared/tools/manifest'
import type { PackDefinition } from '../../types'
import { RECIPES } from './recipes'
import { MOTION_SKILL } from './skill'
import { createMotionTools } from './tools'

export const motionManifest = PackManifest.parse({
  id: 'motion',
  title: 'Motion recipes',
  summary:
    'A library of motion-design recipes (explainers, charts, logos, 3D, captions, ads) that guide video building.',
  tier: 'free',
  version: '1.0.0',
  requires: [],
})

/** The motion pack (spec 061): craft guidance as data, searched and read on demand. */
export const pack: PackDefinition = {
  manifest: motionManifest,
  skill: MOTION_SKILL,
  tools: createMotionTools(RECIPES),
}

import type { PackDefinition } from '../../types'
import type { CreativeHost } from '../../../verify/host'
import { unwiredHost } from '../../../verify/host'
import { videoPackManifest } from './manifest'
import { createVideoRenderRunner } from './runner'
import { VIDEO_SKILL } from './skill'
import {
  videoRenderDraftTool,
  videoRenderFinalTool,
  videoVerifyTool,
  videoWriteTool,
} from './tools'

/** Video pack (spec 051): HyperFrames motion graphics. `host` gives the process runner. */
export const createVideoPack = (host: CreativeHost): PackDefinition => ({
  manifest: videoPackManifest,
  skill: VIDEO_SKILL,
  tools: [videoWriteTool, videoRenderDraftTool, videoRenderFinalTool, videoVerifyTool(host)],
  runners: [createVideoRenderRunner(host)],
})

export const pack: PackDefinition = createVideoPack(unwiredHost)

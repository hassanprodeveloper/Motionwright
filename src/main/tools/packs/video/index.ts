import type { PackDefinition } from '../../types'
import type { CreativeHost } from '../../../verify/host'
import { unwiredHost } from '../../../verify/host'
import { createVideoBatchRunner } from './batch-runner'
import { videoBatchTool } from './batch-tool'
import { videoPackManifest } from './manifest'
import { createVideoJoinRunner } from './join-runner'
import { videoJoinTool } from './join-tool'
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
  tools: [
    videoWriteTool,
    videoRenderDraftTool,
    videoRenderFinalTool,
    videoVerifyTool(host),
    videoJoinTool,
    videoBatchTool,
  ],
  runners: [
    createVideoRenderRunner(host),
    createVideoJoinRunner(host),
    createVideoBatchRunner(host),
  ],
})

export const pack: PackDefinition = createVideoPack(unwiredHost)

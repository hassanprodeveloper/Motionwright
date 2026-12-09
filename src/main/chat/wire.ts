import { join } from 'node:path'
import { app } from 'electron'
import { createClaudeCliAgent } from '../agent/claude-cli'
import { createMcpBridge } from '../agent/mcp-server'
import { sendEvent } from '../claude/wire'
import type { AttachmentService } from '../attachments/service'
import { createRealAttachments } from '../attachments/wire'
import type { BrandWiring } from '../brand/port'
import type { PlatformWiring } from '../platform/wiring'
import type { ResearchWiring } from '../research/wiring'
import type { AudioWiring } from './types'
import type { ClaudeService } from '../claude/service'
import type { GenerationStore } from '../generations/store'
import { createGenerationStore } from '../generations/store'
import { createRealGuards } from '../guard/wire'
import type { Renderer } from '../render/port'
import { createRenderQueue } from '../render/queue'
import type { StillExporter } from '../still/port'
import { createStillQueue } from '../still/queue'
import type { VersionStore } from '../versions/store'
import { createVersionStore } from '../versions/store'
import { createChatService } from './service'
import { createGuardedGet } from '../research/guarded-get'
import { createGenerationSiteReader } from './site-brand'

/** Real-process wiring of the generations store, the MCP bridge, the CLI agent and the chat service. */
export async function createRealChat(
  claude: ClaudeService,
  renderer: Renderer,
  makeAudio: (deps: { generations: GenerationStore; versions: VersionStore }) => AudioWiring,
  stillExporter: StillExporter,
  makeBrand?: (generations: GenerationStore) => BrandWiring,
  makeResearch?: (generations: GenerationStore) => ResearchWiring,
  platform?: PlatformWiring,
  collectionName?: (collectionId: string) => Promise<string | undefined>,
  makeAttachments: (generations: GenerationStore) => AttachmentService = (generations) =>
    createRealAttachments({ generations }),
) {
  const generations = createGenerationStore(join(app.getPath('userData'), 'data', 'generations'))
  const bridge = await createMcpBridge()
  app.on('will-quit', () => void bridge.close())
  const agent = createClaudeCliAgent({
    bridge,
    onLimits: (windows) => claude.recordUsage(windows),
    claudePath: async () => {
      const s = await claude.getStatus()
      return s.state === 'ready' ? s.path : undefined
    },
  })
  const research = makeResearch?.(generations)
  const queue = createRenderQueue(renderer)
  app.on('will-quit', () => queue.cancelAll()) // no render process outlives the app
  const stills = createStillQueue(stillExporter)
  app.on('will-quit', () => stills.cancelAll())
  const versions = createVersionStore(generations.folder)
  const attachments = makeAttachments(generations)
  const chat = createChatService({
    versions,
    queue,
    stills,
    guards: createRealGuards(),
    audio: makeAudio({ generations, versions }),
    brand: makeBrand?.(generations),
    research,
    siteReader: createGenerationSiteReader(
      createGuardedGet({ userAgent: `Motionwright/${app.getVersion()}` }),
    ),
    platform,
    collectionName,
    store: generations,
    attachments,
    agent,
    isReady: async () => (await claude.getStatus()).state === 'ready',
    emit: (event) => sendEvent('chat:event', event),
  })
  return { generations, chat, versions, research, agent, attachments }
}

import { join } from 'node:path'
import { app } from 'electron'
import { createClaudeCliAgent } from '../agent/claude-cli'
import { createMcpBridge } from '../agent/mcp-server'
import { sendEvent } from '../claude/wire'
import type { ClaudeService } from '../claude/service'
import { createGenerationStore } from '../generations/store'
import { createRealGuards } from '../guard/wire'
import type { Renderer } from '../render/port'
import { createRenderQueue } from '../render/queue'
import { createVersionStore } from '../versions/store'
import { createChatService } from './service'

/** Real-process wiring of the generations store, the MCP bridge, the CLI agent and the chat service. */
export async function createRealChat(claude: ClaudeService, renderer: Renderer) {
  const generations = createGenerationStore(join(app.getPath('userData'), 'data', 'generations'))
  const bridge = await createMcpBridge()
  app.on('will-quit', () => void bridge.close())
  const agent = createClaudeCliAgent({
    bridge,
    claudePath: async () => {
      const s = await claude.getStatus()
      return s.state === 'ready' ? s.path : undefined
    },
  })
  const queue = createRenderQueue(renderer)
  app.on('will-quit', () => queue.cancelAll()) // no render process outlives the app
  const versions = createVersionStore(generations.folder)
  const chat = createChatService({
    versions,
    queue,
    guards: createRealGuards(),
    store: generations,
    agent,
    isReady: async () => (await claude.getStatus()).state === 'ready',
    emit: (event) => sendEvent('chat:event', event),
  })
  return { generations, chat, versions }
}

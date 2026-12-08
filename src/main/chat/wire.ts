import { join } from 'node:path'
import { app } from 'electron'
import { createClaudeCliAgent } from '../agent/claude-cli'
import { createMcpBridge } from '../agent/mcp-server'
import { sendEvent } from '../claude/wire'
import type { ClaudeService } from '../claude/service'
import { createGenerationStore } from '../generations/store'
import { createChatService } from './service'

/** Real-process wiring of the generations store, the MCP bridge, the CLI agent and the chat service. */
export async function createRealChat(claude: ClaudeService) {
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
  const chat = createChatService({
    store: generations,
    agent,
    isReady: async () => (await claude.getStatus()).state === 'ready',
    emit: (event) => sendEvent('chat:event', event),
  })
  return { generations, chat }
}

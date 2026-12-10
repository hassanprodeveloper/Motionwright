import { Server } from '@modelcontextprotocol/sdk/server/index.js'
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js'
import type { CallToolResult, Tool } from '@modelcontextprotocol/sdk/types.js'
import { z } from 'zod'
import type { ToolOutcome } from '@shared/tools/manifest'
import { MCP_SERVER_NAME } from '@shared/tools/platform'
import type { ToolCatalog } from '../catalog'
import type { Registry } from '../registry'
import type { ToolContext } from '../types'
import { dispatch, refusal } from './dispatch'
import { toMcpResult } from './result'
import { SESSION_GONE, SessionGoneError } from './tool-context'

/** The MCP request handlers for one turn (spec 048 AC-29..32): a fixed listing and dispatched calls. */

export type TurnTools = {
  registry: Registry
  catalog: ToolCatalog
  allowedTools: readonly string[]
  /** Builds the call's ToolContext (fresh session); may reject with SessionGoneError. */
  context: () => Promise<ToolContext>
}

/** The `tools/list` entries for a turn: description (deprecation first) and JSON Schema input. */
export function listingOf(registry: Registry, names: readonly string[]): Tool[] {
  return names.flatMap((name) => {
    const tool = registry.tool(name)?.tool
    if (!tool) return []
    const { deprecated, description } = tool.manifest
    const prefix = deprecated
      ? `Deprecated, use ${deprecated.replacedBy ?? 'another tool'}. ${deprecated.note} `
      : ''
    const schema: Record<string, unknown> = z.toJSONSchema(tool.input, {
      io: 'input',
      unrepresentable: 'any',
    })
    return [
      {
        name,
        description: `${prefix}${description}`,
        inputSchema: { ...schema, type: 'object' as const },
      },
    ]
  })
}

const asResult = (o: ToolOutcome): CallToolResult => ({
  content: [{ type: 'text', text: JSON.stringify(o) }],
  isError: o.status === 'error',
})

async function call(turn: TurnTools, name: string, args: unknown): Promise<CallToolResult> {
  if (!turn.allowedTools.includes(name)) {
    const refused = await refusal(turn, name).catch(() => undefined)
    return asResult(
      refused ?? {
        status: 'error',
        error: `${name} is not listed in this turn.`,
        fix: `Load it with tools_load if needed, then call it with tools_run.`,
      },
    )
  }
  let ctx: ToolContext
  try {
    ctx = await turn.context()
  } catch (e) {
    const error = e instanceof SessionGoneError ? SESSION_GONE : 'The tool could not start.'
    return asResult({ status: 'error', error })
  }
  const outcome = await dispatch(turn, name, args ?? {}, ctx)
  return toMcpResult(outcome, ctx.sessionDir)
}

/** A stateless MCP `Server` answering one request of a turn. */
export function buildMcpServer(turn: TurnTools, listing: Tool[]): Server {
  const server = new Server(
    { name: MCP_SERVER_NAME, version: '1.0.0' },
    { capabilities: { tools: {} } },
  )
  server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: listing }))
  server.setRequestHandler(CallToolRequestSchema, async (req) =>
    call(turn, req.params.name, req.params.arguments),
  )
  return server
}

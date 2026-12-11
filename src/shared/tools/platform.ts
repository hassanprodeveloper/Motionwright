/**
 * Tool platform constants and name rules (spec 048, ADR 0021). Shared so main and renderer agree.
 */

/** MCP server name; the Claude CLI shows a tool as `mcp__motionwright__<name>`. */
export const MCP_SERVER_NAME = 'motionwright'
export const MCP_TOOL_PREFIX = `mcp__${MCP_SERVER_NAME}__`
/** Tool names must fit the engine's 64-character limit with the MCP prefix added. */
export const MAX_TOOL_NAME_LENGTH = 64 - MCP_TOOL_PREFIX.length

/** Pack id of the discovery tools (`tools_find`, `tools_load`, `tools_run`). Always core. */
export const DISCOVERY_PACK_ID = 'tools'
export const DISCOVERY_TOOLS = ['tools_find', 'tools_load', 'tools_run'] as const
export type DiscoveryToolName = (typeof DISCOVERY_TOOLS)[number]

/** `tools_find` returns this many cards unless asked; never more than the max. */
export const FIND_LIMIT_DEFAULT = 5
export const FIND_LIMIT_MAX = 8
/** Most tools one session may load (cache stability; research §5.6). */
export const MAX_LOADED_TOOLS = 25
/** Most tools one `tools_load` call may name. */
export const MAX_LOAD_PER_CALL = 10
/** Longest pack skill text; `tools_load` returns it once per pack. */
export const SKILL_MAX = 8000
/** Largest preview image sent to the model as MCP image content. */
export const MAX_PREVIEW_BYTES = 256 * 1024
/** Marker added where the harness shortened a tool's text. */
export const TRUNCATED_MARK = ' [truncated]'

/**
 * Tool-name prefix of a pack: the first hyphen-separated word of its id, plus `_` (spec 048 decision).
 * `video` → `video_`, `image-design` → `image_`, `brand-kit` → `brand_`. Short names stay readable and
 * within MAX_TOOL_NAME_LENGTH; the registry rejects two packs with the same prefix.
 */
export const toolPrefix = (packId: string): string => `${packId.split('-')[0] ?? packId}_`

/** The app tool name without the engine's MCP prefix (`mcp__motionwright__video_render_draft` → `video_render_draft`). */
export const stripMcpPrefix = (name: string): string => name.replace(/^mcp__.*?__/, '')

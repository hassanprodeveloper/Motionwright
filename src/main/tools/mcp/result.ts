import type { ToolOutcome } from '@shared/tools/manifest'
import { notImplemented } from '../../harness/not-implemented'

/** The MCP `tools/call` result shape we send (text + optional PNG image). */
export type McpCallResult = {
  content: (
    { type: 'text'; text: string } | { type: 'image'; data: string; mimeType: 'image/png' }
  )[]
  isError: boolean
}

/**
 * Outcome → MCP result. First content is the outcome as JSON text without `preview`; `isError` is true
 * only for `status: 'error'`. For `ok` with a preview: the file is attached as base64 PNG image content
 * only when it resolves inside `sessionDir`, is a .png and is at most MAX_PREVIEW_BYTES; otherwise
 * skipped silently (the outcome text still names the handles).
 */
export async function toMcpResult(
  outcome: ToolOutcome,
  sessionDir: string,
): Promise<McpCallResult> {
  void outcome
  void sessionDir
  return notImplemented('toMcpResult')
}

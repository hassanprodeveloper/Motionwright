import { readFile, realpath, stat } from 'node:fs/promises'
import { extname, relative, isAbsolute } from 'node:path'
import type { ToolOutcome } from '@shared/tools/manifest'
import { MAX_PREVIEW_BYTES } from '@shared/tools/platform'

/** The MCP `tools/call` result shape we send (text + optional PNG image). */
export type McpCallResult = {
  content: (
    { type: 'text'; text: string } | { type: 'image'; data: string; mimeType: 'image/png' }
  )[]
  isError: boolean
}

const inside = (dir: string, file: string): boolean => {
  const rel = relative(dir, file)
  return rel !== '' && !rel.startsWith('..') && !isAbsolute(rel)
}

/** The preview as base64 when it is a small PNG inside the session folder; otherwise undefined. */
async function previewData(preview: string, sessionDir: string): Promise<string | undefined> {
  if (extname(preview).toLowerCase() !== '.png') return undefined
  try {
    const [dir, file] = await Promise.all([realpath(sessionDir), realpath(preview)])
    if (!inside(dir, file)) return undefined
    const info = await stat(file)
    if (!info.isFile() || info.size > MAX_PREVIEW_BYTES) return undefined
    return (await readFile(file)).toString('base64')
  } catch {
    return undefined
  }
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
  if (outcome.status !== 'ok' || outcome.preview === undefined)
    return {
      content: [{ type: 'text', text: JSON.stringify(outcome) }],
      isError: outcome.status === 'error',
    }
  const { preview, ...rest } = outcome
  const data = await previewData(preview, sessionDir)
  const text = { type: 'text' as const, text: JSON.stringify(rest) }
  return {
    content: data ? [text, { type: 'image', data, mimeType: 'image/png' }] : [text],
    isError: false,
  }
}

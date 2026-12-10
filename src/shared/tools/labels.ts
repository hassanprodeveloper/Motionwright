/**
 * Plain labels for tool calls in the chat (spec 048). Replaces `src/main/chat/tool-labels.ts`.
 * Pure and shared: main builds `ToolCallBlock.label`/`detail` with it; the renderer may reuse it.
 */

/** Labels for the discovery tools; pack labels come from `ToolManifest.label` through `labels`. */
export const DISCOVERY_LABELS: Readonly<Record<string, string>> = {
  tools_find: 'Finding tools',
  tools_load: 'Loading tools',
  tools_run: 'Running a tool',
}

/** Contract-phase stub marker; shared code cannot import main's `notImplemented()`. */
const notYet = (what: string): never => {
  const e = new Error(`Not implemented yet: ${what}`)
  e.name = 'NotImplementedError'
  throw e
}

export type LabelMap = Readonly<Record<string, string>>

/**
 * A plain label for a tool call. Strips the MCP prefix; uses `labels` then the discovery labels; a
 * `tools_run` call is labelled as the tool it runs; an unknown name becomes words ("Video render draft").
 */
export function toolLabel(name: string, input?: unknown, labels?: LabelMap): string {
  void name
  void input
  void labels
  return notYet('toolLabel')
}

/** One short line about a call's input: a query, an address or a file count; never content. At most 160 chars. */
export function toolDetail(name: string, input: unknown): string | undefined {
  void name
  void input
  return notYet('toolDetail')
}

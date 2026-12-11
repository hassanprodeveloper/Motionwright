/**
 * Plain labels for tool calls in the chat (spec 048). Replaces `src/main/chat/tool-labels.ts`.
 * Pure and shared: main builds `ToolCallBlock.label`/`detail` with it; the renderer may reuse it.
 */
import { stripMcpPrefix } from './platform'

/** Labels for the discovery tools; pack labels come from `ToolManifest.label` through `labels`. */
export const DISCOVERY_LABELS: Readonly<Record<string, string>> = {
  tools_find: 'Finding tools',
  tools_load: 'Loading tools',
  tools_run: 'Running a tool',
}

export type LabelMap = Readonly<Record<string, string>>

const DETAIL_MAX = 160

const asRecord = (v: unknown): Record<string, unknown> | undefined =>
  typeof v === 'object' && v !== null && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : undefined

const text = (v: unknown): string | undefined => (typeof v === 'string' && v ? v : undefined)

/** The tool a `tools_run` call runs, with its input; undefined when the input names no other tool. */
function inner(input: unknown): { name: string; input: unknown } | undefined {
  const o = asRecord(input)
  const name = text(o?.['name'])
  if (!name) return undefined
  const bare = stripMcpPrefix(name)
  return bare === 'tools_run' ? undefined : { name: bare, input: o?.['input'] }
}

const words = (name: string): string => {
  const spaced = name.replace(/_/g, ' ')
  return spaced.charAt(0).toUpperCase() + spaced.slice(1)
}

/**
 * A plain label for a tool call. Strips the MCP prefix; uses `labels` then the discovery labels; a
 * `tools_run` call is labelled as the tool it runs; an unknown name becomes words ("Video render draft").
 */
export function toolLabel(name: string, input?: unknown, labels?: LabelMap): string {
  const n = stripMcpPrefix(name)
  const run = n === 'tools_run' ? inner(input) : undefined
  if (run) return toolLabel(run.name, run.input, labels)
  return labels?.[n] ?? DISCOVERY_LABELS[n] ?? words(n)
}

/** One short line about a call's input: a query, an address or a file count; never content. At most 160 chars. */
export function toolDetail(name: string, input: unknown): string | undefined {
  const n = stripMcpPrefix(name)
  if (n === 'tools_run') {
    const run = inner(input)
    return run ? toolDetail(run.name, run.input) : undefined
  }
  const o = asRecord(input)
  if (!o) return undefined
  const line = text(o['query']) ?? text(o['url'])
  if (line) return line.slice(0, DETAIL_MAX)
  const files = o['files']
  if (Array.isArray(files)) return `${files.length} file${files.length === 1 ? '' : 's'}`
  const names = o['names']
  if (n === 'tools_load' && Array.isArray(names)) {
    const list = names.filter((x): x is string => typeof x === 'string')
    return list.length ? list.join(', ').slice(0, DETAIL_MAX) : undefined
  }
  return undefined
}

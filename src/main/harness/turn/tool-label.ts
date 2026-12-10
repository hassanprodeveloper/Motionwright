import type { ToolManifest } from '@shared/tools/manifest'
import { notImplemented } from '../not-implemented'

/** Plain label and one-line detail of a tool call for the chat. */
export type ToolLabeler = (name: string, input?: unknown) => { label: string; detail?: string }

/**
 * Tool labels for the chat (spec 047 AC-18): strips `mcp__<server>__`; the label is the tool's
 * `ToolManifest.label`, or for an unknown name the humanised name (`video_render` → "Video render"); the
 * detail is the first short string field of the input (≤ 80 chars).
 */
export const createToolLabeler: (manifests: () => ToolManifest[]) => ToolLabeler = () =>
  notImplemented('createToolLabeler')

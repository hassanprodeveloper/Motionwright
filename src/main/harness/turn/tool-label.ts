import { toolDetail, toolLabel } from '@shared/tools/labels'
import type { ToolManifest } from '@shared/tools/manifest'

/** Plain label and one-line detail of a tool call for the chat. */
export type ToolLabeler = (name: string, input?: unknown) => { label: string; detail?: string }

/**
 * Thin adapter over W2's single label source `@shared/tools/labels` (spec 047 AC-18): builds the
 * `LabelMap` `{ [manifest.name]: manifest.label }` from `manifests()` and returns
 * `{ label: toolLabel(name, input, map), detail: toolDetail(name, input) }` (detail omitted when undefined).
 * No stripping, humanising or detail logic of its own.
 */
export const createToolLabeler =
  (manifests: () => ToolManifest[]): ToolLabeler =>
  (name, input) => {
    const map = Object.fromEntries(manifests().map((m) => [m.name, m.label]))
    const label = toolLabel(name, input, map)
    const detail = toolDetail(name, input)
    return detail === undefined ? { label } : { label, detail }
  }

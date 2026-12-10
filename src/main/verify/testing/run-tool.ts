import type { ToolOutcome } from '@shared/tools/manifest'
import type { PackDefinition, ToolContext, ToolDefinition } from '../../tools/types'

export const toolOf = (pack: PackDefinition, name: string): ToolDefinition => {
  const tool = pack.tools.find((t) => t.manifest.name === name)
  if (!tool) throw new Error(`No tool ${name} in ${pack.manifest.id}`)
  return tool
}

/** Parses the raw input with the tool's schema (as the harness does) and runs it. */
export async function runTool(
  pack: PackDefinition,
  name: string,
  raw: unknown,
  ctx: ToolContext,
): Promise<ToolOutcome> {
  const tool = toolOf(pack, name)
  return tool.run(tool.input.parse(raw), ctx)
}

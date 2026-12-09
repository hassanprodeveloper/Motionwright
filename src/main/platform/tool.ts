import { agentTools } from '@shared/agent-tools'
import type { Issue } from '@shared/platform'
import type { DestinationId } from '@shared/presets/schema'
import type { ToolHost, ToolResult } from '../agent/port'
import type { PlatformBrain } from './brain-port'

const line = (i: Issue): string =>
  `- ${i.severity.toUpperCase()} (${i.field}): ${i.message} Source: ${i.source}`

/** check_platform_metadata for one generation's destination (spec 017). */
export function createPlatformTools(deps: {
  destination: DestinationId
  brain: PlatformBrain
  isOn: () => Promise<boolean>
}): Pick<ToolHost, 'call'> {
  return {
    call: async (_name, raw): Promise<ToolResult> => {
      const input = agentTools.check_platform_metadata.parse(raw)
      if (!deps.brain.guidance({ destination: deps.destination }))
        return { ok: false, error: 'No checks for this destination.' }
      if (!(await deps.isOn()))
        return { ok: false, error: 'YouTube help is turned off in Settings.' }
      if (input.title === undefined && input.description === undefined && !input.chapters)
        return { ok: false, error: 'Give a title, a description or chapters to check.' }
      const issues = deps.brain.check({ destination: deps.destination, ...input })
      return {
        ok: true,
        message: issues.length
          ? `Found ${issues.length} problem(s) against YouTube's published limits:\n${issues.map(line).join('\n')}\nFix them and check again.`
          : "No problems found against YouTube's published limits. This checks limits only, not quality.",
      }
    },
  }
}

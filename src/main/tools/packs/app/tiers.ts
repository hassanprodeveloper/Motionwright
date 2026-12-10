import type { ActionDef, Args, Tier, ToolSpec } from './types'
import { APP_TOOLS } from './specs'

export const toolSpec = (tool: string): ToolSpec | undefined =>
  APP_TOOLS.find((t) => t.name === tool)

export const actionOf = (tool: string, action: string): ActionDef | undefined =>
  toolSpec(tool)?.actions[action]

export const tierOf = (def: ActionDef, input: Args): Tier =>
  typeof def.tier === 'function' ? def.tier(input) : def.tier

/** Every channel an app action calls, with its strictest tier (for the AC-16 coverage test). */
export const mappedChannels = (): Map<string, Tier> => {
  const out = new Map<string, Tier>()
  for (const t of APP_TOOLS)
    for (const a of Object.values(t.actions)) {
      const tier: Tier = typeof a.tier === 'function' ? 'confirm' : a.tier
      if (out.get(a.channel) !== 'confirm') out.set(a.channel, tier)
    }
  return out
}

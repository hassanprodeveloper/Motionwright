import type { DestinationId } from '@shared/presets/schema'
import type { SettingsStore } from '../settings/store'
import type { PlatformBrain } from './brain-port'
import { platformGuidanceText } from './context'

/** What the chat needs from platform assistants: the context text of a turn (spec 017). */
export type PlatformWiring = {
  /** Whether help for the destination's platform is switched on in Settings (read on every call). */
  isOn: (destination: DestinationId) => Promise<boolean>
  /** Guidance for the agent's context; undefined when the switch is off or no pack covers the destination. */
  guidance: (destination: DestinationId) => Promise<string | undefined>
}

type Deps = { settings: SettingsStore; brain: PlatformBrain }

export function createPlatformWiring({ settings, brain }: Deps): PlatformWiring {
  const isOn = async (destination: DestinationId): Promise<boolean> =>
    destination.startsWith('youtube-') ? (await settings.load()).platforms.youtube.enabled : false
  return {
    isOn,
    guidance: async (destination) => {
      if (!(await isOn(destination))) return undefined
      const g = brain.guidance({ destination })
      return g ? platformGuidanceText(g) : undefined
    },
  }
}

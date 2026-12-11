import type { EngineCapabilities } from '@shared/engine'
import type { EngineStatus, EngineUsage } from '@shared/ipc/harness/contract-engine'
import type { UsageWindow } from '@shared/claude'

/**
 * What the `engine:*` handlers call (spec 047 AC-33). The Claude CLI implementation
 * (`engine/claude-cli/setup.ts`) wraps the kept `src/main/claude/**` service unchanged in behaviour;
 * `engine/claude-cli/wire.ts` builds it with real processes and `engine:*` push events.
 */
export type EngineSetup = {
  info: () => EngineCapabilities
  getStatus: () => Promise<EngineStatus>
  recheck: () => Promise<EngineStatus>
  login: () => Promise<EngineStatus>
  install: () => Promise<EngineStatus>
  update: () => Promise<EngineStatus>
  getUsage: () => EngineUsage | null
  /** The adapter's `onLimits` feeds this; it pushes `engine:usageChanged`. */
  recordUsage: (windows: UsageWindow[]) => void
  openTerminal: () => void
  installCommand: () => string | null
}

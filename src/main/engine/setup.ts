import type { EngineCapabilities } from '@shared/engine'
import type { EngineStatus, EngineUsage } from '@shared/ipc/harness/contract-engine'
import type { UsageWindow } from '@shared/claude'

/**
 * What the `engine:*` handlers call (spec 047 AC-33). Phase 1 moves the existing `src/main/claude/**`
 * (locate, probe, status, service, wire) to `src/main/engine/claude-cli/setup/` and implements this
 * port with it unchanged in behaviour; its tests move with it.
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

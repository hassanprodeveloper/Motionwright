import type { ReactNode } from 'react'
import type { EngineStatus } from '@shared/ipc/harness/contract-engine'
import type { EngineAction } from '../../lib/sessions/settings-view'
import { notImplemented } from '../../lib/sessions/not-implemented'

type Props = {
  status: EngineStatus | null
  isBusy: boolean
  onAction: (action: EngineAction) => void
  /** `engine:installCommand`, shown for copy-paste when install fails. */
  installCommand: string | null
}

/**
 * AC-49: the engine card on Setup and in Settings (ports the old ReadinessScreen + ClaudePanel onto
 * `engine:*`): StatusDot + `engineView` title/detail and one Button per action. Setup also keeps the
 * old modules list and voice-pack card (kept files, Phase 0).
 */
export function EngineSetupCard(props: Props): ReactNode {
  return notImplemented(`EngineSetupCard(${props.status?.state ?? 'checking'})`)
}

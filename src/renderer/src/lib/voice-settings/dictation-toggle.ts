// Adapted from Orca src/renderer/src/components/settings/voice/voice-dictation-toggle.ts (MIT, © 2026 Lovecast Inc.).
import type { MicPermission } from '@shared/ipc/harness/contract-dictation'

export type PermissionOutcome = 'granted' | 'opened-system-settings' | 'required' | 'failed'

/** The toast for each microphone permission outcome. */
export const PERMISSION_TOASTS: Record<PermissionOutcome, { text: string; isError: boolean }> = {
  granted: { text: 'Microphone permission granted', isError: false },
  'opened-system-settings': {
    text: 'Opened macOS Privacy & Security. Enable dictation again after granting access.',
    isError: false,
  },
  required: {
    text: 'Microphone permission is required before enabling voice dictation.',
    isError: false,
  },
  failed: {
    text: 'Could not request microphone permission. Voice dictation was not enabled.',
    isError: true,
  },
}

type ToggleOptions = {
  enabled: boolean
  /** Settings written alongside the switch. */
  update: (patch: { enabled: boolean }) => void
  requestPermission: () => Promise<MicPermission>
  setPending?: (pending: boolean) => void
  isMounted?: () => boolean
  notify?: (outcome: PermissionOutcome) => void
}

/** Turning dictation off just saves; turning it on asks for the microphone first, so a first recording can't fail. */
export async function toggleDictation({
  enabled,
  update,
  requestPermission,
  setPending,
  isMounted,
  notify,
}: ToggleOptions): Promise<void> {
  if (enabled) {
    update({ enabled: false })
    return
  }
  setPending?.(true)
  try {
    const result = await requestPermission()
    if (result.status === 'granted' || result.status === 'unsupported') update({ enabled: true })
    if (result.status === 'granted') notify?.('granted')
    else if (result.openedSystemSettings) notify?.('opened-system-settings')
    else if (result.status !== 'unsupported') notify?.('required')
  } catch {
    notify?.('failed')
  } finally {
    if (isMounted?.() ?? true) setPending?.(false)
  }
}

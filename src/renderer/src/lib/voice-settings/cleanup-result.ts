// Adapted from Orca src/renderer/src/components/settings/voice/VoiceCleanupTry.tsx (MIT, © 2026 Lovecast Inc.).
import type { DictationCleanupResult } from '@shared/dictation/cloud'

/** The line under the Try box for one cleanup result. */
export function cleanupResultText(result: DictationCleanupResult): string {
  switch (result.status) {
    case 'cleaned':
      return `After cleanup · ${result.agentLabel}, ${result.model} · ${(result.elapsedMs / 1000).toFixed(1)} s: ${result.text}`
    case 'failed':
      return `Cleanup failed: ${result.reason}`
    case 'timed-out':
      return 'Cleanup took too long.'
    case 'canceled':
      return 'Cleanup was canceled.'
    case 'off':
      return 'AI cleanup is off.'
  }
}

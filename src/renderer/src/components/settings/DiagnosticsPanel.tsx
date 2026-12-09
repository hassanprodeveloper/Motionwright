import { useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { TextArea } from '@astryxdesign/core/TextArea'
import { diagnosticsMessage, type CopyResult } from '../../lib/diagnostics-view'
import { invoke } from '../../lib/ipc'
import { SettingsCard } from './SettingsCard'
import { SettingsRow } from './SettingsRow'

/** Copy a redacted diagnostics text for bug reports (ADR 0006, spec 018). */
export function DiagnosticsPanel() {
  const [result, setResult] = useState<CopyResult | undefined>()
  return (
    <SettingsCard>
      <SettingsRow
        title="Copy diagnostics"
        description={diagnosticsMessage(result)}
        control={
          <Button
            label="Copy diagnostics"
            clickAction={async () => setResult(await invoke('diagnostics:copy', {}))}
          />
        }
        detail={result && <TextArea label="Copied text" value={result.text} isReadOnly rows={10} />}
      />
    </SettingsCard>
  )
}

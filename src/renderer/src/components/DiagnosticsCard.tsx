import { useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Heading } from '@astryxdesign/core/Heading'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { TextArea } from '@astryxdesign/core/TextArea'
import { diagnosticsMessage, type CopyResult } from '../lib/diagnostics-view'
import { invoke } from '../lib/ipc'

/** Settings row: copy a redacted diagnostics text for bug reports (ADR 0006, spec 018). */
export function DiagnosticsCard() {
  const [result, setResult] = useState<CopyResult | undefined>()
  return (
    <Card>
      <Stack gap={2}>
        <Heading level={2}>Diagnostics</Heading>
        <Text type="supporting">{diagnosticsMessage(result)}</Text>
        <div>
          <Button
            label="Copy diagnostics"
            clickAction={async () => setResult(await invoke('diagnostics:copy', {}))}
          />
        </div>
        {result && <TextArea label="Copied text" value={result.text} isReadOnly rows={12} />}
      </Stack>
    </Card>
  )
}

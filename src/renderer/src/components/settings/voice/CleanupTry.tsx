// Adapted from Orca src/renderer/src/components/settings/voice/VoiceCleanupTry.tsx (MIT, © 2026 Lovecast Inc.).
import { useState } from 'react'
import type { ReactNode } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import { VStack } from '@astryxdesign/core/VStack'
import type { DictationCleanupResult } from '@shared/dictation/cloud'
import { invoke } from '../../../lib/ipc'
import { ipcErrorMessage } from '../../../lib/voice-settings/ipc-error'
import { cleanupResultText } from '../../../lib/voice-settings/cleanup-result'

/** Runs AI cleanup on a typed sample, with the real wait, so the setting can be checked without dictating. */
export function CleanupTry({ initialText = '' }: { initialText?: string }): ReactNode {
  const [text, setText] = useState(initialText)
  const [running, setRunning] = useState(false)
  const [result, setResult] = useState<DictationCleanupResult | null>(null)
  const run = async (): Promise<void> => {
    setRunning(true)
    try {
      setResult(await invoke('dictation:cleanUp', { text, requestId: crypto.randomUUID() }))
    } catch (error) {
      setResult({ status: 'failed', reason: ipcErrorMessage(error, 'Cleanup is not available.') })
    } finally {
      setRunning(false)
    }
  }
  return (
    <VStack gap={2}>
      <div style={{ display: 'flex', gap: 'var(--spacing-2)', alignItems: 'end' }}>
        <TextInput
          label="Try it"
          size="sm"
          value={text}
          placeholder="at four scratch that at five um let's meet"
          onChange={setText}
          onEnter={() => text.trim() && void run()}
        />
        <Button
          label="Try cleanup"
          size="sm"
          isLoading={running}
          isDisabled={!text.trim()}
          onClick={() => void run()}
        />
      </div>
      {result && (
        <Text type="supporting" color="secondary">
          {cleanupResultText(result)}
        </Text>
      )}
    </VStack>
  )
}

import { useEffect, useState, type ReactNode } from 'react'
import { Stack } from '@astryxdesign/core/Stack'
import { Switch } from '@astryxdesign/core/Switch'
import { Text } from '@astryxdesign/core/Text'
import { invoke } from '../../lib/ipc'
import { errorMessage } from '../../lib/screen-state'

type Props = { sessionId: string }

/**
 * Chat header toggle "Don't use memory in this chat" (spec 055 AC-12). Reads `state.memoryOff` with
 * `sessions:get`, writes it with `memory:setChatOff`; the agent sees the change from the next turn.
 */
export function ChatMemoryToggle({ sessionId }: Props): ReactNode {
  const [off, setOff] = useState<boolean | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let live = true
    invoke('sessions:get', { id: sessionId }).then(
      (s) => live && setOff(s?.state.memoryOff === true),
      () => live && setOff(false),
    )
    return () => {
      live = false
    }
  }, [sessionId])

  const change = (next: boolean): void => {
    setOff(next)
    setError(null)
    invoke('memory:setChatOff', { sessionId, off: next }).catch((e: unknown) => {
      setOff(!next)
      setError(errorMessage(e))
    })
  }

  return (
    <Stack direction="horizontal" gap={2} hAlign="end" vAlign="center">
      {error && <Text type="supporting">{error}</Text>}
      <Switch
        label="Don't use memory in this chat"
        value={off === true}
        isDisabled={off === null}
        onChange={change}
      />
    </Stack>
  )
}

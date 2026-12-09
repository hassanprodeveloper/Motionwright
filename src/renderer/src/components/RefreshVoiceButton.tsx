import { useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { RefreshOutcome } from '@shared/voiceover'
import { errorMessage } from '../lib/screen-state'
import { itemLabel, toState } from '../lib/voiceover-view'
import type { ItemState } from '../lib/voiceover-view'

type Props = { run: () => Promise<RefreshOutcome> }

/** "Refresh voiceover" for one video: speaks the narration again and saves a new version (spec 021). */
export function RefreshVoiceButton({ run }: Props) {
  const [state, setState] = useState<ItemState>({ kind: 'idle' })
  const go = async () => {
    setState({ kind: 'running' })
    try {
      setState(toState(await run()))
    } catch (e) {
      setState({ kind: 'failed', error: errorMessage(e) })
    }
  }
  return (
    <Stack gap={1}>
      <Button
        label={state.kind === 'failed' ? 'Retry refresh voiceover' : 'Refresh voiceover'}
        isDisabled={state.kind === 'running'}
        onClick={() => void go()}
      />
      {state.kind !== 'idle' && <Text type="supporting">{itemLabel(state)}</Text>}
    </Stack>
  )
}

import { useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { AppModal } from './AppModal'

export type FreeSpaceAsk = {
  title: string
  /** The preview from the dry run, for example "Frees 1.4 GB from 12 generations". */
  summary: string
  note: string
  /** Names the same amount as the summary. */
  confirmLabel: string
  run: () => Promise<unknown>
}

type Props = { ask: FreeSpaceAsk | null; onClose: () => void }

/** Shows what an action frees before it runs (spec 016); the dialog says when it cannot be undone. */
export function ClearHistoryDialog({ ask, onClose }: Props) {
  const [isBusy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const close = () => {
    setError('')
    onClose()
  }

  const confirm = async () => {
    if (!ask) return
    setBusy(true)
    setError('')
    try {
      await ask.run()
      close()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not finish. Try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <AppModal
      isOpen={ask !== null}
      onClose={close}
      title={ask?.title}
      footer={
        <>
          <Button label="Cancel" variant="ghost" onClick={close} />
          <Button
            label={ask?.confirmLabel ?? 'Confirm'}
            variant="destructive"
            isLoading={isBusy}
            onClick={() => void confirm()}
          />
        </>
      }
    >
      <Stack gap={4}>
        <Text weight="semibold">{ask?.summary}</Text>
        <Text>{ask?.note}</Text>
        {error && <Text type="supporting">{error}</Text>}
      </Stack>
    </AppModal>
  )
}

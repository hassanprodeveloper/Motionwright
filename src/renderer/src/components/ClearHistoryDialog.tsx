import { useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Dialog } from '@astryxdesign/core/Dialog'
import { Heading } from '@astryxdesign/core/Heading'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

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
    <Dialog isOpen={ask !== null} onOpenChange={(open) => !open && close()}>
      <Stack gap={4}>
        <Heading level={2}>{ask?.title}</Heading>
        <Text weight="semibold">{ask?.summary}</Text>
        <Text>{ask?.note}</Text>
        {error && <Text type="supporting">{error}</Text>}
        <Stack direction="horizontal" gap={2}>
          <Button label="Cancel" variant="ghost" onClick={close} />
          <Button
            label={ask?.confirmLabel ?? 'Confirm'}
            variant="destructive"
            isLoading={isBusy}
            onClick={() => void confirm()}
          />
        </Stack>
      </Stack>
    </Dialog>
  )
}

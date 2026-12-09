import { useEffect, useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Dialog } from '@astryxdesign/core/Dialog'
import { Heading } from '@astryxdesign/core/Heading'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { TextArea } from '@astryxdesign/core/TextArea'
import { useToast } from '@astryxdesign/core/Toast'
import { BRIEF_MAX } from '@shared/design-brief'
import { invoke } from '../lib/ipc'

type Props = { generationId: string; isOpen: boolean; onClose: () => void }

/** Shows the design brief of a generation as plain text the user can edit, copy or save as a .md file. */
export function DesignBriefDialog({ generationId, isOpen, onClose }: Props) {
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const toast = useToast()

  useEffect(() => {
    if (!isOpen) return
    void invoke('brief:build', { id: generationId })
      .then((r) => {
        setText(r.markdown)
        setError('')
      })
      .catch(() => setError('Could not build the design brief.'))
  }, [isOpen, generationId])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      toast({ body: 'Design brief copied.' })
    } catch {
      toast({ body: 'Could not copy. Select the text and copy it by hand.', type: 'error' })
    }
  }
  const save = async () => {
    try {
      const r = await invoke('brief:save', { id: generationId, markdown: text })
      if (r.saved) toast({ body: 'Saved.' })
    } catch {
      toast({ body: 'Could not save the file.', type: 'error' })
    }
  }

  return (
    <Dialog isOpen={isOpen} onOpenChange={(open) => !open && onClose()} width="min(44rem, 92vw)">
      <Stack gap={3}>
        <Heading level={2}>Design brief</Heading>
        <Text type="supporting">
          The look of this generation as plain text. Edit it if you like, then paste it into
          &quot;Start from a design brief&quot; or into the chat of another generation.
        </Text>
        <TextArea
          label="Design brief"
          value={text}
          onChange={setText}
          rows={14}
          maxLength={BRIEF_MAX}
          status={error ? { type: 'error', message: error } : undefined}
        />
        <Stack direction="horizontal" gap={2}>
          <Button label="Close" variant="ghost" onClick={onClose} />
          <Button label="Save as .md" isDisabled={!text} onClick={() => void save()} />
          <Button label="Copy" variant="primary" isDisabled={!text} onClick={() => void copy()} />
        </Stack>
      </Stack>
    </Dialog>
  )
}

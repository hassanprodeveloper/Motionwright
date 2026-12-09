import { useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { CheckboxInput } from '@astryxdesign/core/CheckboxInput'
import { Drawer, DrawerHeader } from '@astryxdesign/core/Drawer'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import { plainReason } from '../lib/library-view'
import {
  addProblem,
  CLIP_HINT,
  defaultNameOf,
  fileNameOf,
  RIGHTS_LABEL,
  WATERMARK_NOTE,
} from '../lib/own-voice-form'
import type { OwnVoicesApi } from '../lib/use-own-voices'

type Props = { isOpen: boolean; onClose: () => void; voices: Pick<OwnVoicesApi, 'pick' | 'add'> }

/** The "Add voice" slide-over (ADR 0011): choose a clip, name it, confirm the rights. */
export function AddVoiceDrawer({ isOpen, onClose, voices }: Props) {
  const [path, setPath] = useState<string | undefined>()
  const [name, setName] = useState('')
  const [rights, setRights] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const problem = addProblem({ path, rights })

  const close = () => {
    setPath(undefined)
    setName('')
    setRights(false)
    setError('')
    onClose()
  }
  const choose = async () => {
    setError('')
    const picked = await voices.pick().catch(() => null)
    if (picked) setPath(picked)
  }
  const save = async () => {
    if (!path) return
    setBusy(true)
    setError('')
    try {
      await voices.add({
        path,
        ...(name.trim() ? { name: name.trim() } : {}),
        rightsConfirmed: rights,
      })
      close()
    } catch (e) {
      setError(plainReason(e, 'Could not add this voice.'))
    } finally {
      setBusy(false)
    }
  }
  return (
    <Drawer
      isOpen={isOpen}
      onOpenChange={(open) => !open && close()}
      label="Add voice"
      purpose="form"
      width="28rem"
      padding={4}
    >
      <DrawerHeader title="Add voice" onOpenChange={(open) => !open && close()} hasDivider />
      <Stack gap={4}>
        <Text type="supporting">{CLIP_HINT}</Text>
        <Stack direction="horizontal" gap={2} vAlign="center" wrap="wrap">
          <Button
            label={path ? 'Choose another file' : 'Choose a file'}
            onClick={() => void choose()}
          />
          {path && <Text size="sm">{fileNameOf(path)}</Text>}
        </Stack>
        <TextInput
          label="Name"
          value={name}
          placeholder={path ? defaultNameOf(path) : 'My voice'}
          onChange={setName}
        />
        <CheckboxInput label={RIGHTS_LABEL} value={rights} onChange={setRights} />
        <Text type="supporting" size="sm">
          {WATERMARK_NOTE}
        </Text>
        {error && (
          <Text role="alert" type="supporting">
            {error}
          </Text>
        )}
        <Stack direction="horizontal" gap={2} hAlign="end">
          <Button label="Cancel" variant="ghost" onClick={close} />
          <Button
            label={busy ? 'Adding' : 'Add voice'}
            variant="primary"
            isDisabled={problem !== undefined || busy}
            onClick={() => void save()}
          />
        </Stack>
        {problem && path && (
          <Text type="supporting" size="sm">
            {problem}
          </Text>
        )}
      </Stack>
    </Drawer>
  )
}

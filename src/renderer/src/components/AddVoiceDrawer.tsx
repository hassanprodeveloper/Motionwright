import { useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { CheckboxInput } from '@astryxdesign/core/CheckboxInput'
import { Drawer, DrawerHeader } from '@astryxdesign/core/Drawer'
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import { plainReason } from '../lib/own-voice-view'
import { addProblem, defaultNameOf, RIGHTS_LABEL, WATERMARK_NOTE } from '../lib/own-voice-form'
import { RECORD_RIGHTS_LABEL, readyProblem } from '../lib/recording-view'
import type { OwnVoicesApi } from '../lib/use-own-voices'
import { useRecorder } from '../lib/use-recorder'
import { RecordVoicePanel } from './RecordVoicePanel'
import { VoiceFilePicker } from './VoiceFilePicker'

type Props = {
  isOpen: boolean
  onClose: () => void
  voices: Pick<OwnVoicesApi, 'pick' | 'add' | 'addRecording'>
}

/** The "Add voice" slide-over (ADR 0011): a file or a recording, a name, and the rights confirmation. */
export function AddVoiceDrawer({ isOpen, onClose, voices }: Props) {
  const [mode, setMode] = useState<'file' | 'record'>('file')
  const [path, setPath] = useState<string | undefined>()
  const [name, setName] = useState('')
  const [rights, setRights] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const recorder = useRecorder()
  const recording = mode === 'record'
  const problem = recording
    ? recorder.phase === 'recorded'
      ? readyProblem({ seconds: recorder.seconds, quiet: recorder.quiet, rights })
      : 'Record your voice first.'
    : addProblem({ path, rights })

  const reset = () => {
    recorder.stop()
    recorder.discard()
    setRights(false)
    setError('')
  }
  const close = () => {
    reset()
    setPath(undefined)
    setName('')
    onClose()
  }
  const choose = async () => {
    setError('')
    const picked = await voices.pick().catch(() => null)
    if (picked) setPath(picked)
  }
  const save = async () => {
    setBusy(true)
    setError('')
    const given = name.trim() ? { name: name.trim() } : {}
    try {
      if (recording)
        await voices.addRecording({ data: recorder.wav(), ...given, rightsConfirmed: rights })
      else if (path) await voices.add({ path, ...given, rightsConfirmed: rights })
      else return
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
        <SegmentedControl
          label="How to add a voice"
          value={mode}
          onChange={(v) => (reset(), setMode(v === 'record' ? 'record' : 'file'))}
        >
          <SegmentedControlItem value="file" label="Choose a file" />
          <SegmentedControlItem value="record" label="Record your voice" />
        </SegmentedControl>
        {recording ? (
          <RecordVoicePanel recorder={recorder} quiet={recorder.quiet} />
        ) : (
          <VoiceFilePicker path={path} onChoose={() => void choose()} />
        )}
        <TextInput
          label="Name"
          value={name}
          placeholder={recording ? 'My recording' : path ? defaultNameOf(path) : 'My voice'}
          onChange={setName}
        />
        <CheckboxInput
          label={recording ? RECORD_RIGHTS_LABEL : RIGHTS_LABEL}
          value={rights}
          onChange={setRights}
        />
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
            label={busy ? 'Adding' : recording ? 'Use this recording' : 'Add voice'}
            variant="primary"
            isDisabled={problem !== undefined || busy}
            onClick={() => void save()}
          />
        </Stack>
        {problem && (recording ? recorder.phase === 'recorded' : path) && (
          <Text type="supporting" size="sm">
            {problem}
          </Text>
        )}
      </Stack>
    </Drawer>
  )
}

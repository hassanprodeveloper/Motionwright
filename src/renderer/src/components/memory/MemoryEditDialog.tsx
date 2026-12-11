import { useState, type ReactNode } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Selector } from '@astryxdesign/core/Selector'
import { Stack } from '@astryxdesign/core/Stack'
import { TextArea } from '@astryxdesign/core/TextArea'
import { TextInput } from '@astryxdesign/core/TextInput'
import { MEMORY_BODY_MAX, MEMORY_TITLE_MAX, MemoryKind } from '@shared/memory'
import type { Memory } from '@shared/memory'
import { KIND_LABELS, KIND_ORDER } from '../../lib/memory/memory-view'
import { AppModal } from '../AppModal'

type Props = {
  /** The memory being edited; null closes the dialog. */
  memory: Memory | null
  onSave: (edit: { id: string; title: string; kind: MemoryKind; body: string }) => void
  onClose: () => void
}

const OPTIONS = KIND_ORDER.map((k) => ({ value: k, label: KIND_LABELS[k] }))

function EditForm({ memory, onSave, onClose }: Props & { memory: Memory }): ReactNode {
  const [title, setTitle] = useState(memory.title)
  const [kind, setKind] = useState<MemoryKind>(memory.kind)
  const [body, setBody] = useState(memory.body)
  const canSave =
    title.trim().length > 0 &&
    title.trim().length <= MEMORY_TITLE_MAX &&
    body.trim().length > 0 &&
    body.trim().length <= MEMORY_BODY_MAX
  return (
    <AppModal
      isOpen
      onClose={onClose}
      title="Edit memory"
      footer={
        <>
          <Button
            label="Save"
            variant="primary"
            isDisabled={!canSave}
            onClick={() => onSave({ id: memory.id, title: title.trim(), kind, body: body.trim() })}
          />
          <Button label="Cancel" variant="ghost" onClick={onClose} />
        </>
      }
    >
      <Stack gap={3}>
        <TextInput label="Title" value={title} onChange={setTitle} />
        <Selector
          label="Kind"
          options={OPTIONS}
          value={kind}
          onChange={(v) => {
            const parsed = MemoryKind.safeParse(v)
            if (parsed.success) setKind(parsed.data)
          }}
        />
        <TextArea label="What the agent remembers" value={body} rows={6} onChange={setBody} />
      </Stack>
    </AppModal>
  )
}

/** Edit a memory's title, kind and text (spec 055 AC-10); remounted per memory so it starts at the saved text. */
export function MemoryEditDialog(props: Props): ReactNode {
  if (!props.memory) return null
  return (
    <EditForm
      key={`${props.memory.id}:${props.memory.updatedAt}`}
      {...props}
      memory={props.memory}
    />
  )
}

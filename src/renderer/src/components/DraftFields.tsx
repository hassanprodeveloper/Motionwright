import { useEffect, useState } from 'react'
import { Badge } from '@astryxdesign/core/Badge'
import { Stack } from '@astryxdesign/core/Stack'
import { TextInput } from '@astryxdesign/core/TextInput'
import { HexColor } from '@shared/brand'
import type { DraftSource } from '@shared/brand-session'
import { sourceLabel } from '../lib/brand-session-view'
import { ColorField } from './ColorField'

const DELAY_MS = 500

/** Shows what the user is typing and sends it once they pause; otherwise shows the draft's value. */
function useCommit(value: string, isValid: (v: string) => boolean, commit: (v: string) => void) {
  const [edited, setEdited] = useState<string | undefined>()
  useEffect(() => {
    if (edited === undefined || !isValid(edited)) return
    const t = setTimeout(() => {
      if (edited !== value) commit(edited)
      setEdited(undefined)
    }, DELAY_MS)
    return () => clearTimeout(t)
  }, [edited, value, isValid, commit])
  return [edited ?? value, setEdited] as const
}

type FieldProps = {
  label: string
  value: string
  field: string
  source: DraftSource | undefined
  onCommit: (value: string) => void
  /** The value is an uploaded font file. */
  hasFile?: boolean
}

const notEmpty = (v: string): boolean => v.trim().length > 0
const isHex = (v: string): boolean => HexColor.safeParse(v).success

const Source = ({
  field,
  source,
  hasFile,
}: {
  field: string
  source: DraftSource | undefined
  hasFile?: boolean
}) => {
  const label = sourceLabel(field, source, hasFile)
  return label ? <Badge label={label} variant={source === 'model' ? 'warning' : 'neutral'} /> : null
}

export function DraftTextField({ label, value, field, source, onCommit, hasFile }: FieldProps) {
  const [local, setLocal] = useCommit(value, notEmpty, onCommit)
  return (
    <Stack gap={1}>
      <TextInput label={label} value={local} onChange={setLocal} />
      <Source field={field} source={source} hasFile={hasFile} />
    </Stack>
  )
}

export function DraftColorField({ label, value, field, source, onCommit }: FieldProps) {
  const [local, setLocal] = useCommit(value, isHex, onCommit)
  return (
    <Stack gap={1}>
      <ColorField label={label} value={local} onChange={setLocal} />
      <Source field={field} source={source} />
    </Stack>
  )
}

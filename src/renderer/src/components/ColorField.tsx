import { Stack } from '@astryxdesign/core/Stack'
import { TextInput } from '@astryxdesign/core/TextInput'
import { HexColor } from '@shared/brand'

type Props = { label: string; value: string; onChange: (value: string) => void }

/** A hex text box plus the system colour picker; the text box is the source of truth and is validated. */
export function ColorField({ label, value, onChange }: Props) {
  const isValid = HexColor.safeParse(value).success
  return (
    <Stack direction="horizontal" gap={2}>
      <TextInput
        label={label}
        value={value}
        onChange={onChange}
        status={isValid ? undefined : { type: 'error', message: 'Use #rrggbb' }}
      />
      <input
        type="color"
        aria-label={`${label} picker`}
        value={isValid ? value.toLowerCase() : '#000000'}
        onChange={(e) => onChange(e.target.value)}
        style={{ alignSelf: 'end', width: 'var(--spacing-8)', height: 'var(--spacing-8)' }}
      />
    </Stack>
  )
}

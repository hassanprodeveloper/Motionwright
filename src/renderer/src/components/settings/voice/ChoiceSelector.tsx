import type { ReactNode } from 'react'
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl'
import { Selector } from '@astryxdesign/core/Selector'

type Choice = { value: string; label: string }

/** A small select over `{ value, label }` choices, for the panel's rows. */
export function ChoiceSelector(props: {
  label: string
  value: string
  choices: Choice[]
  onChange: (value: string) => void
  isDisabled?: boolean
  hasSearch?: boolean
  width?: number
}): ReactNode {
  return (
    <Selector
      label={props.label}
      isLabelHidden
      size="sm"
      variant="secondary"
      options={props.choices}
      value={props.value}
      isDisabled={props.isDisabled}
      hasSearch={props.hasSearch}
      width={props.width}
      onChange={(v) => v !== null && props.onChange(v)}
    />
  )
}

/** A segmented control over `{ value, label }` choices. */
export function ChoiceSegments(props: {
  label: string
  value: string
  choices: Choice[]
  onChange: (value: string) => void
}): ReactNode {
  return (
    <SegmentedControl size="sm" label={props.label} value={props.value} onChange={props.onChange}>
      {props.choices.map((c) => (
        <SegmentedControlItem key={c.value} value={c.value} label={c.label} />
      ))}
    </SegmentedControl>
  )
}

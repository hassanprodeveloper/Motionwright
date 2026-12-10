import { useState } from 'react'
import type { ReactElement } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Dialog } from '@astryxdesign/core/Dialog'
import { HStack } from '@astryxdesign/core/HStack'
import { Heading } from '@astryxdesign/core/Heading'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import { VStack } from '@astryxdesign/core/VStack'

export type NamePromptProps = {
  isOpen: boolean
  title: string
  label: string
  initial: string
  actionLabel: string
  /** Why the value is not allowed, or undefined (the view-model rule). */
  problem: (value: string) => string | undefined
  onSave: (value: string) => void
  onClose: () => void
}

/** A small dialog asking for one name (rename an output, create or rename a collection). */
export function NamePrompt(props: NamePromptProps): ReactElement {
  const [value, setValue] = useState(props.initial)
  const problem = props.problem(value)
  return (
    <Dialog isOpen={props.isOpen} onOpenChange={(open) => !open && props.onClose()} purpose="form">
      <VStack gap={3} padding={4}>
        <Heading level={2}>{props.title}</Heading>
        <TextInput label={props.label} value={value} onChange={setValue} />
        {problem && value ? <Text color="secondary">{problem}</Text> : null}
        <HStack gap={2} hAlign="end">
          <Button label="Cancel" onClick={props.onClose} />
          <Button
            label={props.actionLabel}
            variant="primary"
            isDisabled={!!problem}
            onClick={() => {
              props.onSave(value.trim())
              props.onClose()
            }}
          />
        </HStack>
      </VStack>
    </Dialog>
  )
}

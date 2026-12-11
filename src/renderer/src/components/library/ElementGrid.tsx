import { useState } from 'react'
import type { ReactElement } from 'react'
import { Grid } from '@astryxdesign/core/Grid'
import type { ElementView } from '@shared/assets/library'
import { elementNameProblem, parseTags, tagsProblem } from '../../lib/library/element-edit'
import { mentionHint } from '../../lib/library/library-view'
import { NamePrompt } from '../gallery/NamePrompt'
import type { ElementAction } from './ElementCard'
import { ElementCard } from './ElementCard'

export type ElementGridProps = {
  elements: readonly ElementView[]
  onRename: (id: string, name: string) => void
  onTags: (id: string, tags: string[]) => void
  onDelete: (id: string) => void
}

type Editing = { action: 'rename' | 'tags'; element: ElementView } | undefined

/** Element cards in a `Grid`, with the rename and tags prompts; "Copy @name" writes the hint to the clipboard. */
export function ElementGrid(props: ElementGridProps): ReactElement {
  const [editing, setEditing] = useState<Editing>()
  const close = (): void => setEditing(undefined)
  const act = (element: ElementView, action: ElementAction): void => {
    if (action === 'delete') props.onDelete(element.id)
    else if (action === 'mention') void navigator.clipboard.writeText(mentionHint(element))
    else setEditing({ action, element })
  }
  return (
    <>
      <Grid columns={{ minWidth: 220, repeat: 'fill' }} gap={3}>
        {props.elements.map((e) => (
          <ElementCard key={e.id} element={e} onAction={(a) => act(e, a)} />
        ))}
      </Grid>
      {editing?.action === 'rename' ? (
        <NamePrompt
          isOpen
          title={`Rename "${editing.element.name}"`}
          label="Name"
          initial={editing.element.name}
          actionLabel="Rename"
          problem={elementNameProblem}
          onSave={(name) => props.onRename(editing.element.id, name.trim())}
          onClose={close}
        />
      ) : null}
      {editing?.action === 'tags' ? (
        <NamePrompt
          isOpen
          title={`Tags for "${editing.element.name}"`}
          label="Tags, separated by commas"
          initial={editing.element.tags.join(', ')}
          actionLabel="Save"
          problem={tagsProblem}
          onSave={(text) => props.onTags(editing.element.id, parseTags(text))}
          onClose={close}
        />
      ) : null}
    </>
  )
}

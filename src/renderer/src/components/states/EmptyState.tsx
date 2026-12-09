import type { ReactNode } from 'react'
import { EmptyState as AstryxEmptyState } from '@astryxdesign/core/EmptyState'

type Props = { title: string; description?: string; actions?: ReactNode; isCompact?: boolean }

/** Nothing here yet: says why and, when there is one, what to do next. */
export function EmptyState({ title, description, actions, isCompact }: Props) {
  return (
    <AstryxEmptyState
      title={title}
      description={description}
      actions={actions}
      isCompact={isCompact}
    />
  )
}

import type { ReactNode } from 'react'
import type { ScreenState } from '../../lib/screen-state'
import { EmptyState } from './EmptyState'
import { ErrorState } from './ErrorState'
import { LoadingState } from './LoadingState'

type Props = {
  state: ScreenState
  error: string | null
  onRetry: () => void
  empty: { title: string; description?: string; actions?: ReactNode; isCompact?: boolean }
  children: ReactNode
  rows?: number
}

/** Picks loading, error, empty or content so every list screen behaves the same. */
export function DataState({ state, error, onRetry, empty, children, rows }: Props) {
  if (state === 'error')
    return <ErrorState message={error ?? 'Something went wrong.'} onRetry={onRetry} />
  if (state === 'loading') return <LoadingState rows={rows} />
  if (state === 'empty') return <EmptyState {...empty} />
  return <>{children}</>
}

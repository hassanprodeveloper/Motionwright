import type { ChatBlock } from '@shared/chat-blocks'

type Confirm = Extract<ChatBlock, { type: 'confirm' }>

/** The line shown on a card asked in a turn that had read web pages or files (spec 056 AC-13). */
export const OUTSIDE_LINE = 'Asked during a turn that read outside content'

const DONE: Record<
  Exclude<Confirm['state'], 'pending'>,
  { label: string; tone: 'success' | 'neutral' | 'warning' | 'error' }
> = {
  done: { label: 'Done', tone: 'success' },
  cancelled: { label: 'Cancelled', tone: 'neutral' },
  expired: { label: 'Expired, ask again', tone: 'warning' },
  failed: { label: 'Failed', tone: 'error' },
}

/** What the card shows: buttons while pending, otherwise one status badge and the result line. */
export function confirmView(block: Confirm): {
  pending: boolean
  badge?: { label: string; tone: 'success' | 'neutral' | 'warning' | 'error' }
  outside: boolean
  result?: string
} {
  const outside = block.outsideContent === true
  if (block.state === 'pending') return { pending: true, outside }
  return {
    pending: false,
    badge: DONE[block.state],
    outside,
    ...(block.result ? { result: block.result } : {}),
  }
}

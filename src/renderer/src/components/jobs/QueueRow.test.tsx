import { isValidElement } from 'react'
import type { ReactElement, ReactNode } from 'react'
import { describe, expect, it } from 'vitest'
import type { JobRow } from '../../lib/jobs/rows'
import { QueueRow } from './QueueRow'

const row: JobRow = {
  id: '00000000-0000-4000-8000-000000000001',
  sessionId: '11111111-1111-4111-8111-111111111111',
  sessionTitle: 'Launch video',
  label: 'Rendering Launch video',
  status: 'running',
  statusWord: 'Running',
  tone: 'info',
  detail: 'Capturing frames',
  percent: 40,
  canCancel: true,
  canPause: true,
  canContinue: false,
  canRetry: false,
}

type Props = { label?: unknown; onClick?: () => void; children?: ReactNode }

/** Depth-first search of an unrendered element tree (no DOM needed). */
function find(node: ReactNode, match: (p: Props) => boolean): Props | undefined {
  if (Array.isArray(node)) {
    for (const n of node as ReactNode[]) {
      const hit = find(n, match)
      if (hit) return hit
    }
    return undefined
  }
  if (!isValidElement(node)) return undefined
  const props = (node as ReactElement<Props>).props
  return match(props) ? props : find(props.children, match)
}

describe('AC-33 the session title in a queue row opens that chat', () => {
  it('calls onOpenSession with the row session id', () => {
    const opened: string[] = []
    const cancelled: string[] = []
    const tree = QueueRow({
      row,
      onCancel: (id) => void cancelled.push(id),
      onRetry: () => undefined,
      onOpenSession: (id) => void opened.push(id),
    })
    find(tree, (p) => p.label === 'Launch video')?.onClick?.()
    expect(opened).toEqual([row.sessionId])
    find(tree, (p) => p.label === 'Cancel')?.onClick?.()
    expect(cancelled).toEqual([row.id])
  })
})

import { isValidElement } from 'react'
import type { ReactElement, ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { at, job, titles } from '../../lib/jobs/test-jobs'
import { jobRows } from '../../lib/jobs/rows'
import { QueueList } from '../jobs/QueueList'
import { QueueSheet } from '../jobs/QueueSheet'
import { NoticeLine } from './blocks/NoticeLine'
import { PauseButton } from './PauseButton'

const noop = (): void => undefined
type Notice = Parameters<typeof NoticeLine>[0]['block']
const wait: Notice = {
  type: 'notice',
  at: 1,
  id: 'n1',
  topic: 'wait',
  text: 'Waiting for the internet. I will carry on when it is back.',
  action: { label: 'Cancel', kind: 'cancel-wait', token: 'tok-1' },
}

type Props = { label?: unknown; onClick?: () => void; children?: ReactNode }
function find(node: ReactNode, match: (p: Props) => boolean): Props | undefined {
  if (Array.isArray(node)) {
    for (const n of node) {
      const hit = find(n as ReactNode, match)
      if (hit) return hit
    }
    return undefined
  }
  if (!isValidElement(node)) return undefined
  const el = node as ReactElement<Props>
  if (match(el.props)) return el.props
  return find(el.props.children, match)
}

describe('AC-16b the wait notice', () => {
  it('shows the text and a Cancel button that sends its token', () => {
    const html = renderToStaticMarkup(<NoticeLine block={wait} onCancelWait={noop} />)
    expect(html).toContain('Waiting for the internet')
    expect(html).toContain('Cancel')
    const sent: string[] = []
    const tree = NoticeLine({ block: wait, onCancelWait: (t) => void sent.push(t) })
    find(tree, (p) => p.label === 'Cancel')?.onClick?.()
    expect(sent).toEqual(['tok-1'])
  })

  it('has no button once the wait is over', () => {
    expect(
      renderToStaticMarkup(<NoticeLine block={{ ...wait, done: true }} onCancelWait={noop} />),
    ).not.toContain('Cancel')
  })
})

describe('AC-23 Pause and Continue in the chat header and the queue sheet', () => {
  it('shows Pause while working, Continue while paused, nothing when idle', () => {
    const html = (status: Parameters<typeof PauseButton>[0]['status']) =>
      renderToStaticMarkup(<PauseButton status={status} onPause={noop} onContinue={noop} />)
    expect(html('working')).toContain('Pause')
    expect(html('paused')).toContain('Continue')
    expect(html('idle')).toBe('')
    expect(html('done')).toBe('')
  })

  it('queue rows offer Pause chat for live work and Continue for a held job', () => {
    const [running, held] = jobRows(
      [job({ status: 'running', startedAt: at(1) }), job({ status: 'paused' })],
      titles,
    )
    expect(running).toMatchObject({ canPause: true, canContinue: false })
    expect(held).toMatchObject({ canPause: false, canContinue: true, canCancel: true })
    const html = renderToStaticMarkup(
      <QueueList
        jobs={[job({ status: 'paused' })]}
        titles={titles}
        onCancel={noop}
        onRetry={noop}
        onOpenSession={noop}
        onPauseSession={noop}
        onContinueSession={noop}
      />,
    )
    expect(html).toContain('Continue')
    expect(html).toContain('Paused')
  })

  it('AC-26 the sheet toggles Pause all and Resume all', () => {
    const sheet = (pausedAll: boolean) =>
      QueueSheet({
        isOpen: true,
        onClose: noop,
        jobs: [],
        titles,
        onCancel: noop,
        onRetry: noop,
        onOpenSession: noop,
        pausedAll,
        onSetPausedAll: noop,
      })
    expect(find(sheet(false), (p) => p.label === 'Pause all')).toBeDefined()
    expect(find(sheet(true), (p) => p.label === 'Resume all')).toBeDefined()
  })
})

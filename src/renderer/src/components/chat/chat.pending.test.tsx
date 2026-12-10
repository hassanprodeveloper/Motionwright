import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { fromOpened } from '../../lib/chat/events'
import { SID, everyKind } from '../../lib/chat/fixtures'
import { ChatBlockView } from './ChatBlockView'
import { ChatView } from './ChatView'
import { QueuedMessages } from './QueuedMessages'

const noop = (): void => {}
const actions = { onSend: noop, onCancel: noop, onCancelQueued: noop, onRetry: noop }
const draft = { text: '', mentions: [], attachmentIds: [] }
const renderers = {
  renderJob: (b: { label: string }) => <span>JOB {b.label}</span>,
  renderOutput: (b: { title: string }) => <span>PREVIEW {b.title}</span>,
}

describe('AC-40 chat view', () => {
  it('AC-40 renders every block kind with its data-block marker and text', () => {
    const state = fromOpened(SID, 'needs-you', {
      blocks: everyKind,
      lastSeq: 8,
      queue: [],
      isRunning: false,
    })
    const html = renderToStaticMarkup(
      <ChatView
        {...actions}
        {...renderers}
        state={state}
        draft={draft}
        onDraftChange={noop}
        elements={[]}
      />,
    )
    for (const t of ['text', 'questions', 'plan', 'job', 'output', 'note', 'error'])
      expect(html).toContain(`data-block="${t}"`)
    for (const t of [
      'Make a thumbnail',
      'Which style?',
      'Thumbnail plan',
      'JOB Rendering thumbnail',
      'PREVIEW Launch thumbnail',
      'Launch thumbnail',
      'Resumed: render finished',
      'The engine stopped',
      'Retry',
    ])
      expect(html).toContain(t)
  })
  it('AC-40 an undecided output offers Approve and Request changes; a removed one says Removed', () => {
    const out = everyKind[5]
    if (!out || out.type !== 'output') throw new Error('fixture')
    const open = renderToStaticMarkup(
      <ChatBlockView {...renderers} block={out} isLast={false} onSend={noop} onRetry={noop} />,
    )
    expect(open).toContain('Approve')
    expect(open).toContain('Request changes')
    const gone = renderToStaticMarkup(
      <ChatBlockView
        {...renderers}
        block={{ ...out, removed: true }}
        isLast={false}
        onSend={noop}
        onRetry={noop}
      />,
    )
    expect(gone).toContain('Removed')
    expect(gone).not.toContain('Approve')
  })
  it('AC-40 while running: Stop and Send now; queued messages can be removed', () => {
    const item = { id: 'm1', text: 'Also a square one', at: 1, mode: 'queue' as const }
    const state = fromOpened(SID, 'working', {
      blocks: [],
      lastSeq: 0,
      queue: [item],
      isRunning: true,
    })
    const html = renderToStaticMarkup(
      <ChatView
        {...actions}
        {...renderers}
        state={state}
        draft={{ ...draft, text: 'x' }}
        onDraftChange={noop}
        elements={[]}
      />,
    )
    for (const t of ['Stop', 'Send now', 'Also a square one', 'Remove']) expect(html).toContain(t)
    expect(renderToStaticMarkup(<QueuedMessages queue={[]} onCancel={noop} />)).toBe('')
  })
})

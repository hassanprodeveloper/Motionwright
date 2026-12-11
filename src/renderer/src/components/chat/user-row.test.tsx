import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { fromOpened } from '../../lib/chat/events'
import { SID } from '../../lib/chat/fixtures'
import { ChatView } from './ChatView'

const noop = (): void => {}
const actions = { onSend: noop, onCancel: noop, onCancelQueued: noop, onRetry: noop }
const draft = { text: '', mentions: [], attachmentIds: [] }

const render = (isRunning: boolean): string => {
  const state = fromOpened(SID, 'working', {
    blocks: [{ type: 'text', id: 'u', role: 'user', text: 'Make a logo', at: 1_700_000_000_000 }],
    lastSeq: 1,
    queue: [],
    isRunning,
  })
  return renderToStaticMarkup(
    <ChatView {...actions} state={state} draft={draft} onDraftChange={noop} elements={[]} />,
  )
}

describe('AC-1 user message row', () => {
  it('is a right-aligned user message with its time and Sent', () => {
    const html = render(false)
    expect(html).toContain('data-sender="user"')
    expect(html).toContain('<time')
    expect(html).toContain('Sent')
  })
  it('shows Delivered once the turn runs', () => {
    expect(render(true)).toContain('Delivered')
  })
})

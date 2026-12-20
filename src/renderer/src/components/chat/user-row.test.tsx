import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { fromOpened } from '../../lib/chat/events'
import { SID } from '../../lib/chat/fixtures'
import { ChatView } from './ChatView'

const noop = (): void => {}
const actions = { onSend: noop, onCancel: noop, onCancelQueued: noop, onRetry: noop }
const draft = { text: '', mentions: [], attachmentIds: [] }

const render = (
  isRunning: boolean,
  mentions?: { id: string; kind: string; name: string }[],
): string => {
  const state = fromOpened(SID, 'working', {
    blocks: [
      {
        type: 'text',
        id: 'u',
        role: 'user',
        text: 'Make a logo',
        at: 1_700_000_000_000,
        ...(mentions ? { mentions } : {}),
      } as never,
    ],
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

describe('spec 064 AC-4 voiceover chip in a sent message', () => {
  it('shows a Play button for a mentioned voice', () => {
    const html = render(false, [{ id: 'v1', kind: 'voice', name: 'Intro' }])
    expect(html).toContain('@Intro')
    expect(html).toContain('aria-label="Play Intro"')
  })
  it('shows no Play button for other mentions', () => {
    const html = render(false, [{ id: 'l1', kind: 'logo', name: 'Acme' }])
    expect(html).toContain('@Acme')
    expect(html).not.toContain('aria-label="Play')
  })
})

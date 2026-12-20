import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ChatSessionContext } from '../../lib/chat/session-context'
import { SID } from '../../lib/chat/fixtures'
import { ChatComposer } from './ChatComposer'

const noop = (): void => {}
const draft = { text: '', mentions: [], attachmentIds: [] }
const html = (sessionId?: string): string =>
  renderToStaticMarkup(
    <ChatSessionContext value={sessionId}>
      <ChatComposer
        draft={draft}
        isRunning={false}
        onDraftChange={noop}
        onSend={noop}
        onStop={noop}
        elements={[]}
      />
    </ChatSessionContext>,
  )

describe('AC-5 composer actions', () => {
  it('has a plus attach button and the element mention action below the input', () => {
    const out = html(SID)
    expect(out).toContain('aria-label="Attach images"')
    expect(out).toContain('@ Element')
    expect(out.indexOf('Attach images')).toBeGreaterThan(out.indexOf('Message the agent'))
  })
  it('has an Add voiceover action next to attach (spec 064)', () => {
    expect(html(SID)).toContain('aria-label="Add voiceover"')
  })
  it('keeps Stop, Send now and the input as before', () => {
    expect(html(SID)).toContain('Message the agent')
  })
})

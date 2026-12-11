import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { ChatBlock } from '@shared/chat-blocks'
import { OUTSIDE_LINE, confirmView } from '../../../lib/chat/confirm-view'
import { ChatSessionContext } from '../../../lib/chat/session-context'
import { ConfirmCard } from './ConfirmCard'

type Confirm = Extract<ChatBlock, { type: 'confirm' }>
const block = (over: Partial<Confirm> = {}): Confirm => ({
  type: 'confirm',
  id: 'c1',
  title: 'Confirm: delete output',
  description: 'Move "Teaser" to the trash.',
  token: 'secret-token',
  state: 'pending',
  ...over,
})
const html = (b: Confirm): string =>
  renderToStaticMarkup(
    <ChatSessionContext value="s1">
      <ConfirmCard block={b} />
    </ChatSessionContext>,
  )

describe('confirm card (spec 056 AC-2, AC-13)', () => {
  it('shows what will happen with Do it and Cancel while pending, and never prints the token', () => {
    const out = html(block())
    expect(out).toContain('Move &quot;Teaser&quot; to the trash.')
    expect(out).toContain('Do it')
    expect(out).toContain('Cancel')
    expect(out).not.toContain('secret-token')
    expect(out).not.toContain(OUTSIDE_LINE)
  })

  it('adds the outside-content line when the turn read outside content', () => {
    expect(html(block({ outsideContent: true }))).toContain(OUTSIDE_LINE)
  })

  it('replaces the buttons with the outcome once settled', () => {
    for (const [state, label] of [
      ['done', 'Done'],
      ['cancelled', 'Cancelled'],
      ['expired', 'Expired, ask again'],
      ['failed', 'Failed'],
    ] as const) {
      const out = html(block({ state }))
      expect(out).toContain(label)
      expect(out).not.toContain('Do it')
    }
    expect(confirmView(block({ state: 'done', result: 'ok' })).result).toBe('ok')
  })
})

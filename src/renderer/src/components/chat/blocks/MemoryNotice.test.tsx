import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { ChatBlock } from '@shared/chat-blocks'
import { MemoryNotice } from './MemoryNotice'

type Notice = Extract<ChatBlock, { type: 'notice' }>
const notice = (patch: Partial<Notice> = {}): Notice => ({
  type: 'notice',
  id: 'n1',
  topic: 'memory',
  text: 'Remembered: prefers calm pacing',
  action: { label: 'Undo', kind: 'undo-memory', token: 't1' },
  ...patch,
})

describe('spec 055 AC-8 memory notice row', () => {
  it('shows the text and an Undo button', () => {
    const html = renderToStaticMarkup(<MemoryNotice block={notice()} />)
    expect(html).toContain('Remembered: prefers calm pacing')
    expect(html).toMatch(/>Undo</)
  })
  it('hides Undo once it is done', () => {
    const html = renderToStaticMarkup(
      <MemoryNotice block={notice({ done: true, text: 'Undone: prefers calm pacing' })} />,
    )
    expect(html).toContain('Undone')
    expect(html).not.toMatch(/>Undo</)
  })
})

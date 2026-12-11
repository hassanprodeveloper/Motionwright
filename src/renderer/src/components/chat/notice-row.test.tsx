import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ChatBlockView } from './ChatBlockView'

const noop = (): void => {}
const view = (block: Parameters<typeof ChatBlockView>[0]['block']): string =>
  renderToStaticMarkup(
    <ChatBlockView block={block} isLast onSend={noop} onRetry={noop} onCancelWait={noop} />,
  )

describe('AC-2 centred notice rows', () => {
  it('shows a note as a system message line', () => {
    const html = view({ type: 'note', id: 'n', text: 'Resumed: render finished' })
    expect(html).toContain('Resumed: render finished')
    expect(html).toContain('astryx-chat-system-message')
  })
  it('keeps the notice action button', () => {
    const html = view({
      type: 'notice',
      id: 'w',
      topic: 'wait',
      text: 'Waiting for the internet',
      action: { label: 'Cancel', kind: 'cancel-wait', token: 't' },
    })
    expect(html).toContain('Waiting for the internet')
    expect(html).toContain('Cancel')
    expect(html).toContain('astryx-chat-system-message')
  })
})

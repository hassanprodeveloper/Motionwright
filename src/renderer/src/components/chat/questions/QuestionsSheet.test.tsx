import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { fromOpened } from '../../../lib/chat/events'
import { SID, everyKind } from '../../../lib/chat/fixtures'
import { ChatView } from '../ChatView'

const noop = (): void => {}
const view = (blocks: typeof everyKind): string =>
  renderToStaticMarkup(
    <ChatView
      onSend={noop}
      onCancel={noop}
      onCancelQueued={noop}
      onRetry={noop}
      state={fromOpened(SID, 'needs-you', { blocks, lastSeq: 1, queue: [], isRunning: false })}
      draft={{ text: '', mentions: [], attachmentIds: [] }}
      onDraftChange={noop}
      elements={[]}
    />,
  )

describe('questions sheet in the chat view', () => {
  it('open questions show in the sheet in place of the composer, with a line in the transcript', () => {
    const html = view(everyKind)
    expect(html).toContain('data-questions-sheet="q1"')
    expect(html).toContain('1 of 1')
    expect(html).toContain('Awaiting user input:')
    expect(html).toContain('Skip')
    expect(html).not.toContain('Message the agent')
  })
  it('answered questions show a summary and the composer comes back', () => {
    const blocks = everyKind.map((b) =>
      b.type === 'questions'
        ? { ...b, answers: [{ questionId: 'style', optionIds: ['bold'] }] }
        : b,
    )
    const html = view(blocks)
    expect(html).not.toContain('data-questions-sheet')
    expect(html).toContain('Bold')
  })
})

describe('questions sheet options', () => {
  it('marks the recommended option with a badge and its reason', () => {
    const blocks = everyKind.map((b) =>
      b.type === 'questions'
        ? {
            ...b,
            questions: b.questions.map((q) => ({
              ...q,
              options: q.options.map((o, i) =>
                i === 0 ? { ...o, recommended: true, reason: 'Fits the brand' } : o,
              ),
            })),
          }
        : b,
    )
    const html = view(blocks)
    expect(html.match(/title="Recommended"/g)).toHaveLength(1)
    expect(html).toContain('Fits the brand')
  })
})

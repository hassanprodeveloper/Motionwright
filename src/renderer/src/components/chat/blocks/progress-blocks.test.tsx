import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { FramesStrip } from './FramesStrip'
import { ProblemCard } from './ProblemCard'

describe('spec 062 chat blocks', () => {
  it('FramesStrip shows every frame with its label and the caption', () => {
    const html = renderToStaticMarkup(
      <FramesStrip
        block={{
          type: 'frames',
          id: 'f',
          title: 'Scenes so far',
          caption: 'Scene 1 and 2 are done.',
          items: [
            { url: 'app-media://progress/s/a.png', label: '0:01' },
            { url: 'app-media://progress/s/b.png', label: '0:05' },
          ],
        }}
      />,
    )
    expect(html).toContain('Scenes so far')
    expect(html).toContain('Scene 1 and 2 are done.')
    expect(html).toContain('app-media://progress/s/a.png')
    expect(html).toContain('0:05')
  })
  it('ProblemCard shows the detail and both actions', () => {
    const html = renderToStaticMarkup(
      <ProblemCard
        block={{
          type: 'problem',
          id: 'p',
          title: 'Voiceover did not finish',
          detail: 'Engine crashed',
          jobId: '33333333-3333-4333-8333-333333333333',
          canRetry: true,
        }}
        onFix={() => {}}
        onRetry={() => {}}
      />,
    )
    expect(html).toContain('Engine crashed')
    expect(html).toContain('Ask the agent to fix it')
    expect(html).toContain('Retry')
  })
})

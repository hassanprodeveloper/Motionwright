import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { at, job, titles } from '../../lib/jobs/test-jobs'
import { QueueButtonView } from './QueueButtonView'
import { QueueList } from './QueueList'

const noop = (): void => undefined

describe('AC-32 QueueButtonView shows counts and new failures', () => {
  it('shows running and waiting counts', () => {
    const html = renderToStaticMarkup(
      <QueueButtonView jobs={[job({ status: 'running' }), job(), job()]} onOpen={noop} />,
    )
    expect(html).toContain('1 running · 2 waiting')
    expect(html).not.toContain('queue-failed')
  })

  it('shows a failure badge for failures after seenAt only', () => {
    const jobs = [job({ status: 'failed', endedAt: at(20) })]
    expect(
      renderToStaticMarkup(<QueueButtonView jobs={jobs} onOpen={noop} seenAt={at(10)} />),
    ).toContain('1 failed')
    expect(
      renderToStaticMarkup(<QueueButtonView jobs={jobs} onOpen={noop} seenAt={at(30)} />),
    ).not.toContain('queue-failed')
  })
})

describe('AC-33 QueueList shows every job with its actions', () => {
  it('renders title, label, status, step, progress and cancel for a running job', () => {
    const html = renderToStaticMarkup(
      <QueueList
        jobs={[
          job({
            status: 'running',
            startedAt: at(1),
            step: 'Voice is being generated',
            progress: 0.4,
          }),
        ]}
        titles={titles}
        onCancel={noop}
        onRetry={noop}
        onOpenSession={noop}
      />,
    )
    for (const text of [
      'Launch video',
      'Rendering Launch video',
      'Running',
      'Voice is being generated',
      'Cancel',
    ])
      expect(html).toContain(text)
    expect(html).toContain('role="progressbar"')
    expect(html).not.toContain('Retry')
  })

  it('renders waiting text for a queued job and retry for a failed one', () => {
    const html = renderToStaticMarkup(
      <QueueList
        jobs={[
          job({ status: 'running', startedAt: at(1) }),
          job({ createdAt: at(2) }),
          job({ status: 'failed', error: 'Chrome crashed', endedAt: at(3) }),
        ]}
        titles={titles}
        onCancel={noop}
        onRetry={noop}
        onOpenSession={noop}
      />,
    )
    expect(html).toContain('Waiting for 1 job ahead')
    expect(html).toContain('Chrome crashed')
    expect(html).toContain('Retry')
    expect(html.match(/data-testid="queue-row"/g)).toHaveLength(3)
  })

  it('shows an empty state when there are no jobs', () => {
    const html = renderToStaticMarkup(
      <QueueList jobs={[]} titles={titles} onCancel={noop} onRetry={noop} onOpenSession={noop} />,
    )
    expect(html).toContain('No jobs yet')
  })
})

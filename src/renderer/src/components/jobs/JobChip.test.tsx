import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { at, job } from '../../lib/jobs/test-jobs'
import { JobChipView } from './JobChipView'

describe('AC-36 JobChipView renders a job block', () => {
  it('renders label, status, step and a progress bar while running', () => {
    const html = renderToStaticMarkup(
      <JobChipView
        label="Rendering Launch video"
        job={job({ status: 'running', startedAt: at(1), step: 'Capturing frames', progress: 0.5 })}
      />,
    )
    for (const t of ['Rendering Launch video', 'Running', 'Capturing frames'])
      expect(html).toContain(t)
    expect(html).toContain('role="progressbar"')
  })

  it('renders the label and Loading before the job arrives', () => {
    const html = renderToStaticMarkup(<JobChipView label="Exporting poster" job={undefined} />)
    expect(html).toContain('Exporting poster')
    expect(html).toContain('Loading')
    expect(html).not.toContain('role="progressbar"')
  })
})

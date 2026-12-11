import { isValidElement } from 'react'
import { describe, expect, it } from 'vitest'
import { JobChip } from '../jobs/JobChip'
import { OutputPreview } from '../gallery/OutputPreview'
import { QueueButton } from '../jobs/QueueButton'
import { defaultRenderers } from '../chat/default-renderers'
import { everyKind } from '../../lib/chat/fixtures'
import { defaultQueue } from './default-queue'

const of = <T extends string>(type: T) =>
  everyKind.find((b) => b.type === type) as Extract<(typeof everyKind)[number], { type: T }>

describe('AC-40/AC-42 default W3/W7 wiring', () => {
  it('AC-42 the bottom bar defaults to W3 QueueButton with onOpenSession', () => {
    const open = (): void => {}
    const el = defaultQueue(open)
    expect(isValidElement(el) && el.type).toBe(QueueButton)
    expect(isValidElement<{ onOpenSession: unknown }>(el) && el.props.onOpenSession).toBe(open)
  })
  it('AC-40 job blocks default to W3 JobChip with jobId and label', () => {
    const block = of('job')
    const el = defaultRenderers.renderJob(block)
    expect(isValidElement(el) && el.type).toBe(JobChip)
    expect(isValidElement(el) && el.props).toEqual({ jobId: block.jobId, label: block.label })
  })
  it('AC-40 output blocks default to W7 OutputPreview at block size', () => {
    const block = of('output')
    const el = defaultRenderers.renderOutput(block, null)
    expect(isValidElement(el) && el.type).toBe(OutputPreview)
    expect(isValidElement(el) && el.props).toEqual({
      detail: null,
      versionId: block.versionId,
      size: 'block',
    })
  })
})

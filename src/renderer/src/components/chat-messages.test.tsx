import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { StepCalls } from './blocks/StepCalls'
import { UserRow } from './UserRow'

describe('UserRow', () => {
  it('is a real user message of the template, with its text and no time when none is known', () => {
    const html = renderToStaticMarkup(<UserRow text="Make a logo reveal" />)
    expect(html).toContain('data-sender="user"')
    expect(html).toContain('Make a logo reveal')
    expect(html).not.toContain('<time')
  })
  it('shows Sent while waiting for an answer', () => {
    expect(renderToStaticMarkup(<UserRow text="Hi" isSent />)).toContain('Sent')
  })
})

describe('StepCalls', () => {
  const tool = {
    type: 'tool-call',
    id: 't1',
    toolUseId: 'u',
    name: 'x',
    label: 'Reading brand kit',
    state: 'done',
    at: 0,
    endedAt: 2000,
  } as const
  it('draws one call as a template tool-call row with its duration', () => {
    const html = renderToStaticMarkup(<StepCalls steps={[tool]} generationId="g" />)
    expect(html).toContain('Reading brand kit')
    expect(html).toContain('2s')
  })
  it('draws nothing without steps', () => {
    expect(renderToStaticMarkup(<StepCalls steps={[]} generationId="g" />)).toBe('')
  })
})

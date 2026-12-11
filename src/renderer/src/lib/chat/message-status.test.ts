import { describe, expect, it } from 'vitest'
import type { ChatBlock } from '@shared/chat-blocks'
import { text } from './fixtures'
import { newestUserStatus } from './message-status'

const note: ChatBlock = { type: 'note', id: 'n', text: 'x' }

describe('AC-1 newestUserStatus', () => {
  it('has nothing without a user message', () => {
    expect(newestUserStatus([text('a', 'agent', 'hi')], false)).toBeUndefined()
  })
  it('is Sent while accepted and the agent has not started', () => {
    expect(newestUserStatus([text('u', 'user', 'go')], false)).toEqual({ id: 'u', status: 'sent' })
  })
  it('is Delivered when the turn started or a block followed', () => {
    expect(newestUserStatus([text('u', 'user', 'go')], true)?.status).toBe('delivered')
    expect(newestUserStatus([text('u', 'user', 'go'), note], false)?.status).toBe('delivered')
  })
  it('marks only the newest user message', () => {
    const blocks = [text('u1', 'user', 'a'), text('u2', 'user', 'b')]
    expect(newestUserStatus(blocks, false)?.id).toBe('u2')
  })
})

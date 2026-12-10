import { describe, expect, it } from 'vitest'
import type { ChatBlock } from '@shared/chat-blocks'
import { endStatus } from './end-status'

const text = (role: 'user' | 'agent', t: string, id = t): ChatBlock => ({
  type: 'text',
  id,
  role,
  text: t,
})
const questions: ChatBlock = {
  type: 'questions',
  id: 'q1',
  questions: [
    { id: 'a', question: 'Which style?', options: [{ label: 'Calm' }, { label: 'Bold' }] },
  ],
} as ChatBlock

describe('end status', () => {
  it('AC-19 a finished turn is done and unread', () => {
    expect(endStatus('done', [text('agent', 'ok')], 0)).toEqual({ status: 'done', unread: true })
  })

  it('AC-20 a failed turn is failed and unread', () => {
    expect(endStatus('failed', [], 0)).toEqual({ status: 'failed', unread: true })
  })

  it('AC-21 an open questions card or undecided plan makes it needs-you', () => {
    expect(endStatus('done', [questions], 0)).toEqual({ status: 'needs-you', unread: true })
    const plan = {
      type: 'plan',
      id: 'p',
      title: 'Plan',
      summary: 's',
      steps: [{ title: 'a' }],
    } as ChatBlock
    expect(endStatus('done', [plan], 0).status).toBe('needs-you')
    expect(endStatus('done', [{ ...plan, decision: 'approved' } as ChatBlock], 0).status).toBe(
      'done',
    )
    expect(endStatus('done', [{ ...questions, superseded: true } as ChatBlock], 0).status).toBe(
      'done',
    )
  })

  it('AC-36 a finished turn stays working while waited jobs are pending; an open card still wins', () => {
    expect(endStatus('done', [text('agent', 'rendering')], 1)).toEqual({
      status: 'working',
      unread: false,
    })
    expect(endStatus('done', [questions], 2).status).toBe('needs-you')
    expect(endStatus('failed', [], 1)).toEqual({ status: 'failed', unread: true })
  })

  it('AC-23 a stopped turn is idle and not unread', () => {
    expect(endStatus('stopped', [questions], 1)).toEqual({ status: 'idle', unread: false })
  })
})

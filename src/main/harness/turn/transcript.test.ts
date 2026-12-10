import { describe, expect, it } from 'vitest'
import type { ChatBlock } from '@shared/chat-blocks'
import { TRANSCRIPT_MAX, TRANSCRIPT_OMITTED, transcriptOf } from './transcript'

const text = (role: 'user' | 'agent', t: string): ChatBlock => ({
  type: 'text',
  id: t,
  role,
  text: t,
})
const block = (b: Record<string, unknown>): ChatBlock => b as ChatBlock

describe('transcript', () => {
  it('AC-22 keeps a generous budget of 64 000 characters', () => {
    expect(TRANSCRIPT_MAX).toBe(64_000)
  })

  it('AC-22 writes user and agent text, tool calls, questions, plans and notes, one line each', () => {
    const out = transcriptOf([
      text('user', 'make a poster'),
      block({ type: 'thinking', id: 'th', text: 'secret reasoning' }),
      block({
        type: 'tool-call',
        id: 't',
        toolUseId: 'u',
        name: 'image_render',
        label: 'Rendering',
        detail: 'A4',
        state: 'done',
        result: 'v1 made',
      }),
      block({
        type: 'questions',
        id: 'q',
        questions: [
          { id: 'a', question: 'Which style?', options: [{ label: 'Calm' }, { label: 'Bold' }] },
        ],
        answers: [{ questionId: 'a', choice: 'Bold' }],
      }),
      block({
        type: 'plan',
        id: 'p',
        title: 'Poster',
        summary: 's',
        steps: [{ title: 'Layout' }],
        decision: 'approved',
      }),
      block({ type: 'note', id: 'n', text: 'Resumed: render finished' }),
      text('agent', 'Here it is'),
      block({ type: 'turn', id: 'tb', startedAt: 1, endedAt: 2, state: 'done' }),
    ])
    const lines = out.split('\n')
    expect(lines[0]).toBe('User: make a poster')
    expect(out).toMatch(/Tool image_render: A4 → done: v1 made/)
    expect(out).toContain('Which style?')
    expect(out).toMatch(/Bold/)
    expect(out).toMatch(/plan "Poster"/)
    expect(out).toMatch(/approved/)
    expect(out).toContain('Note: Resumed: render finished')
    expect(lines.at(-1)).toBe('Agent: Here it is')
    expect(out).not.toContain('secret reasoning')
    expect(out).not.toMatch(/startedAt|"turn"/)
  })

  it('AC-22 keeps the newest turns whole and marks dropped older turns', () => {
    const turns = Array.from({ length: 10 }, (_, i) => [
      text('user', `ask ${i} ${'x'.repeat(40)}`),
      text('agent', `answer ${i} ${'y'.repeat(40)}`),
    ]).flat()
    const out = transcriptOf(turns, 400)
    expect(out.length).toBeLessThanOrEqual(400)
    expect(out.startsWith(TRANSCRIPT_OMITTED)).toBe(true)
    expect(out).toContain('ask 9')
    expect(out).toContain('answer 9')
    expect(out).not.toContain('ask 0 ')
    const firstKept = out.split('\n')[1] ?? ''
    expect(firstKept.startsWith('User: ask')).toBe(true)
  })

  it('AC-22 has no marker when everything fits', () => {
    expect(transcriptOf([text('user', 'hi'), text('agent', 'hello')])).toBe(
      'User: hi\nAgent: hello',
    )
  })

  it('AC-22 keeps the tail of a single newest turn that is larger than the limit', () => {
    const out = transcriptOf([text('user', `start ${'z'.repeat(500)} end`)], 100)
    expect(out.length).toBeLessThanOrEqual(100)
    expect(out.endsWith('end')).toBe(true)
  })
})

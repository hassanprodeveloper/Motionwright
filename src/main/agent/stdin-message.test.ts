import { describe, expect, it } from 'vitest'
import type { AgentTurn } from './port'
import { stdinMessage } from './stdin-message'

const turn = (extra: Partial<AgentTurn> = {}): AgentTurn => ({
  prompt: 'make it blue',
  context: 'state',
  workingDir: '/x',
  signal: new AbortController().signal,
  tools: { call: async () => ({ ok: true, message: '' }) },
  ...extra,
})

describe('stdinMessage', () => {
  it('is one line with only a text block when nothing is attached', () => {
    const line = stdinMessage(turn())
    expect(line.endsWith('\n')).toBe(true)
    const m = JSON.parse(line)
    expect(m.type).toBe('user')
    expect(m.message.content).toHaveLength(1)
    expect(m.message.content[0].text).toContain('make it blue')
  })
  it('puts base64 image blocks before the text, in order', () => {
    const m = JSON.parse(
      stdinMessage(
        turn({
          images: [
            { mime: 'image/png', base64: 'AAAA' },
            { mime: 'image/jpeg', base64: 'BBBB' },
          ],
        }),
      ),
    )
    expect(m.message.content.map((b: { type: string }) => b.type)).toEqual([
      'image',
      'image',
      'text',
    ])
    expect(m.message.content[0].source).toEqual({
      type: 'base64',
      media_type: 'image/png',
      data: 'AAAA',
    })
    expect(m.message.content[1].source.media_type).toBe('image/jpeg')
  })
})

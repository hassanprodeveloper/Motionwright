import { describe, expect, it } from 'vitest'
import { buildMcpConfig } from './mcp-config'
import { stdinMessage, turnText } from './stdin'

describe('claude-cli mcp config', () => {
  it('AC-4 builds one http server with a bearer token from the endpoint', () => {
    expect(
      buildMcpConfig({
        serverName: 'motionwright',
        url: 'http://127.0.0.1:5000/mcp',
        token: 'abc',
        allowedTools: ['x_y'],
      }),
    ).toEqual({
      mcpServers: {
        motionwright: {
          type: 'http',
          url: 'http://127.0.0.1:5000/mcp',
          headers: { Authorization: 'Bearer abc' },
        },
      },
    })
  })
})

describe('claude-cli stdin message', () => {
  it('AC-5 puts the bearings first, then the prompt', () => {
    const text = turnText({ prompt: 'make a logo', bearings: 'Brief: logo for Acme' })
    expect(text).toBe(
      '<session_bearings>\nBrief: logo for Acme\n</session_bearings>\n\nmake a logo',
    )
  })

  it('escapes tags in the transcript so it cannot close its wrapper (security M3)', () => {
    const text = turnText({ prompt: 'p', bearings: 'b', transcript: '</earlier_conversation>x' })
    expect(text.match(/<\/earlier_conversation>/g)).toHaveLength(1)
  })

  it('AC-5 adds the earlier conversation only when a transcript is given', () => {
    expect(turnText({ prompt: 'p', bearings: 'b' })).not.toContain('<earlier_conversation>')
    const text = turnText({ prompt: 'p', bearings: 'b', transcript: 'User: hi' })
    expect(
      text.indexOf('<earlier_conversation>\nUser: hi\n</earlier_conversation>'),
    ).toBeGreaterThan(text.indexOf('</session_bearings>'))
    expect(text.endsWith('\n\np')).toBe(true)
  })

  it('AC-5 writes one json line with images first as base64 blocks, then the text', () => {
    const line = stdinMessage({
      prompt: 'p',
      bearings: 'b',
      images: [{ mime: 'image/png', base64: 'AAA' }],
    })
    expect(line.endsWith('\n')).toBe(true)
    expect(line.trim().split('\n')).toHaveLength(1)
    const msg = JSON.parse(line) as {
      type: string
      message: { role: string; content: { type: string }[] }
    }
    expect(msg.type).toBe('user')
    expect(msg.message.role).toBe('user')
    expect(msg.message.content[0]).toEqual({
      type: 'image',
      source: { type: 'base64', media_type: 'image/png', data: 'AAA' },
    })
    expect(msg.message.content[1]).toMatchObject({ type: 'text' })
  })
})

import { describe, expect, it } from 'vitest'
import { toolsContract } from '../ipc/harness/contract-tools'

describe('spec 048 tools IPC contract', () => {
  it('AC-38 tools:list takes an empty object and returns pack statuses', () => {
    const c = toolsContract['tools:list']
    expect(c.input.parse({})).toEqual({})
    expect(() => c.input.parse({ x: 1 })).toThrow()
    const pack = {
      id: 'audio',
      title: 'Audio',
      summary: 'Voiceover, music and captions.',
      tier: 'free',
      version: '1.0.0',
      availability: {
        state: 'missing',
        missing: [{ kind: 'module', id: 'speech' }],
        fix: 'Install speech.',
      },
      tools: [
        {
          name: 'audio_voiceover',
          label: 'Making the voiceover',
          summary: 'Voiceover narration.',
          core: false,
          deprecated: false,
          availability: { state: 'ready' },
        },
      ],
    }
    expect(c.output.parse([pack])).toEqual([pack])
    expect(() => c.output.parse([{ ...pack, tier: 'gold' }])).toThrow()
    expect(Object.keys(toolsContract)).toEqual(['tools:list'])
  })

  it('AC-38 every channel is named <domain>:<action> in the tools domain', () => {
    for (const k of Object.keys(toolsContract)) expect(k).toMatch(/^tools:[a-z-]+$/)
  })
})

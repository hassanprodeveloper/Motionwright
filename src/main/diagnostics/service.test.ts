import { describe, expect, it, vi } from 'vitest'
import { createErrorLog } from './error-log'
import { createDiagnosticsService, type DiagnosticsDeps } from './service'

const HOME = '/Users/jane.doe'

function deps(over: Partial<DiagnosticsDeps> = {}): DiagnosticsDeps {
  const errors = createErrorLog()
  errors.add(`failed "My Private Reel" in ${HOME}/x`)
  return {
    claude: { getStatus: async () => ({ state: 'not-installed', checkedAt: 'now' }) },
    modules: {
      list: async () => [
        {
          id: 'ffmpeg',
          name: 'ffmpeg',
          purpose: '',
          version: '6.1.1',
          license: 'GPL-3.0-or-later',
          required: true,
          sizeBytes: 1,
          state: 'ready',
        },
      ],
    },
    machine: async () => ({ os: 'darwin', arch: 'x64', ramBytes: 2 ** 33, freeDiskBytes: 2 ** 36 }),
    generations: {
      list: async () =>
        [
          { id: 'a', title: 'My Private Reel' },
          { id: 'b', title: 'Other' },
        ] as never,
    },
    versions: { list: async (id: string) => (id === 'a' ? [1, 2] : [3]) as never },
    errors,
    env: { appVersion: '0.1.0', electron: '45', node: '24', chrome: '150', home: HOME },
    writeClipboard: vi.fn(),
    ...over,
  }
}

describe('diagnostics service', () => {
  it('copies redacted text built from the live services and counts', async () => {
    const d = deps()
    const { text, copied } = await createDiagnosticsService(d).copy()
    expect(copied).toBe(true)
    expect(d.writeClipboard).toHaveBeenCalledWith(text)
    expect(text).toContain('Generations: 2, versions: 3')
    expect(text).toContain('Claude: not-installed')
    expect(text).toContain('- ffmpeg 6.1.1: ready')
    expect(text).not.toContain('My Private Reel')
    expect(text).not.toContain('jane.doe')
    expect(text).not.toContain('Other')
  })
  it('still returns the text when the clipboard fails', async () => {
    const d = deps({
      writeClipboard: () => {
        throw new Error('no clipboard')
      },
    })
    const { text, copied } = await createDiagnosticsService(d).copy()
    expect(copied).toBe(false)
    expect(text).toContain('Motionwright diagnostics')
  })
})

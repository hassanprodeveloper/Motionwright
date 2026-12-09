import { describe, expect, it } from 'vitest'
import { collectDiagnostics, type DiagnosticsContext } from './collect'
import { redact } from './redact'

const HOME = '/Users/jane.doe'
const TITLE = 'Secret Launch Teaser'

const base = (over: Partial<DiagnosticsContext> = {}): DiagnosticsContext => ({
  appVersion: '0.1.0',
  electron: '45.6.1',
  node: '24.23.0',
  chrome: '150.0.0.0',
  os: 'darwin',
  arch: 'arm64',
  ramBytes: 16 * 1024 ** 3,
  freeDiskBytes: 100 * 1024 ** 3,
  modules: [
    { id: 'ffmpeg', version: '6.1.1', state: 'ready' },
    { id: 'browser', version: '158.0.8127.107', state: 'broken', error: `failed in ${HOME}/tools` },
  ],
  claudeState: 'ready',
  generationCount: 3,
  versionCount: 7,
  errorLines: [],
  home: HOME,
  privateStrings: [TITLE],
  ...over,
})

describe('collectDiagnostics', () => {
  it('reports versions, system, health and counts', () => {
    const text = collectDiagnostics(base())
    expect(text).toContain('App: 0.1.0')
    expect(text).toContain('Electron: 45.6.1 (Chromium 150.0.0.0, Node 24.23.0)')
    expect(text).toContain('System: darwin arm64')
    expect(text).toContain('Memory: 16.0 GB, free disk: 100.0 GB')
    expect(text).toContain('Claude: ready')
    expect(text).toContain('Generations: 3, versions: 7')
    expect(text).toContain('- ffmpeg 6.1.1: ready')
    expect(text).toContain('- browser 158.0.8127.107: broken (failed in ~/tools)')
    expect(text).toContain('- none')
  })

  it('keeps only the last 20 error lines', () => {
    const errorLines = Array.from({ length: 30 }, (_, i) => `error ${i + 1}`)
    const text = collectDiagnostics(base({ errorLines }))
    expect(text).toContain('- error 30')
    expect(text).toContain('- error 11')
    expect(text).not.toContain('- error 10\n')
    expect(text.match(/^- error /gm)).toHaveLength(20)
  })

  it('never carries private content, even when it leaks into an error line', () => {
    const errorLines = [
      `render failed for "${TITLE}" at ${HOME}/Library/Application Support/Motionwright/x`,
      `claude call failed: Authorization: Bearer abcdef1234567890abcdef token=abc123secret`,
      `key sk-ant-api03-ABCDEFGHIJKLMNOPQRSTUV and ghp_ABCDEFGHIJKLMNOPQRSTUVWXYZ0123`,
      `C:\\Users\\jane.doe\\AppData\\file and /Users/other.person/doc`,
    ]
    const text = collectDiagnostics(base({ errorLines }))
    for (const secret of [
      TITLE,
      'jane.doe',
      'other.person',
      'abcdef1234567890abcdef',
      'abc123secret',
      'ABCDEFGHIJKLMNOPQRSTUV',
      'ghp_',
    ]) {
      expect(text).not.toContain(secret)
    }
    expect(text).toContain('[private]')
    expect(text).toContain('~/Library/Application Support/Motionwright/x')
  })

  it('truncates very long error lines', () => {
    const text = collectDiagnostics(base({ errorLines: ['x '.repeat(500)] }))
    const line = text.split('\n').find((l) => l.startsWith('- x'))
    expect(line?.length).toBeLessThanOrEqual(302)
  })
})

describe('redact', () => {
  it('replaces the home folder in several spellings', () => {
    const o = { home: '/Users/jane doe', privateStrings: [] }
    expect(redact('a /Users/jane doe/b', o)).toBe('a ~/b')
    expect(redact('a /Users/jane%20doe/b', o)).toBe('a ~/b')
  })
  it('ignores very short private strings so it does not blank ordinary words', () => {
    expect(redact('an ok line', { home: '/h', privateStrings: ['ok', ''] })).toBe('an ok line')
  })
})

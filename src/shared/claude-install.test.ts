import { describe, expect, it } from 'vitest'
import {
  MIN_CLAUDE_VERSION,
  installerInvocation,
  isOutdated,
  terminalInvocation,
} from './claude-install'

describe('isOutdated', () => {
  it('compares versions numerically', () => {
    expect(isOutdated('2.1.329')).toBe(true)
    expect(isOutdated('2.1.330')).toBe(false)
    expect(isOutdated('2.1.337')).toBe(false)
    expect(isOutdated('2.0.999')).toBe(true)
    expect(isOutdated('2.10.0')).toBe(false)
    expect(isOutdated('3.0.0')).toBe(false)
    expect(isOutdated('1.9.9', '1.10.0')).toBe(true)
  })
  it('exports the minimum', () => {
    expect(MIN_CLAUDE_VERSION).toBe('2.1.330')
  })
})

describe('installerInvocation', () => {
  it('uses the official bash installer on macOS', () => {
    const i = installerInvocation('darwin')
    expect(i?.file).toBe('/bin/bash')
    expect(i?.display).toBe('curl -fsSL https://claude.ai/install.sh | bash')
    expect(i?.args).toEqual(['-c', i?.display])
  })
  it('uses the official PowerShell installer on Windows', () => {
    const i = installerInvocation('win32')
    expect(i?.file).toBe('powershell.exe')
    expect(i?.display).toBe('irm https://claude.ai/install.ps1 | iex')
    expect(i?.args.at(-1)).toBe(i?.display)
  })
  it('has no installer for unsupported platforms', () => {
    expect(installerInvocation('linux')).toBeUndefined()
  })
})

describe('terminalInvocation', () => {
  it('opens Terminal on macOS and PowerShell on Windows', () => {
    expect(terminalInvocation('darwin')).toEqual({ file: 'open', args: ['-a', 'Terminal'] })
    expect(terminalInvocation('win32')?.file).toBe('cmd.exe')
    expect(terminalInvocation('linux')).toBeUndefined()
  })
})

import { describe, expect, it } from 'vitest'
import { isAppUrl, isExternalAllowed } from './window-guards'

describe('isExternalAllowed', () => {
  it('allows https and mailto only', () => {
    expect(isExternalAllowed('https://example.com/a')).toBe(true)
    expect(isExternalAllowed('mailto:a@b.co')).toBe(true)
    for (const u of [
      'http://x.com',
      'file:///etc/passwd',
      'smb://h/s',
      'ms-msdt:/x',
      'javascript:1',
      'nope',
    ])
      expect(isExternalAllowed(u)).toBe(false)
  })
})

describe('isAppUrl', () => {
  it('matches the dev server origin', () => {
    expect(isAppUrl('http://localhost:5173/#/x', 'http://localhost:5173', '/i')).toBe(true)
    expect(isAppUrl('https://evil.example/', 'http://localhost:5173', '/i')).toBe(false)
  })
  it('matches only the packaged index.html', () => {
    const index = '/app/out/renderer/index.html'
    expect(isAppUrl('file:///app/out/renderer/index.html#/a', undefined, index)).toBe(true)
    expect(isAppUrl('file:///etc/passwd', undefined, index)).toBe(false)
    expect(isAppUrl('https://evil.example/', undefined, index)).toBe(false)
  })
})

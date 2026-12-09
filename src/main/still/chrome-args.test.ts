import { describe, expect, it } from 'vitest'
import { OFFLINE_CSP, pdfArgs, screenshotArgs } from './chrome-args'

const common = { page: '/t/page.html', out: '/t/out', profileDir: '/t/profile' }

describe('screenshotArgs', () => {
  const args = screenshotArgs({ ...common, canvas: { width: 1080, height: 1350 } })
  it('captures at exactly the canvas size, at scale 1', () => {
    expect(args).toContain('--window-size=1080,1350')
    expect(args).toContain('--force-device-scale-factor=1')
    expect(args).toContain('--screenshot=/t/out')
  })
  it('ends with the page as a file url', () => {
    expect(args.at(-1)).toBe('file:///t/page.html')
  })
  it('is headless and offline', () => {
    expect(args).toContain('--headless')
    expect(args).toContain('--host-resolver-rules=MAP * ~NOTFOUND')
    expect(args).toContain('--user-data-dir=/t/profile')
  })
})

describe('pdfArgs', () => {
  const args = pdfArgs(common)
  it('prints without header and footer to the given file', () => {
    expect(args).toContain('--no-pdf-header-footer')
    expect(args).toContain('--print-to-pdf=/t/out')
    expect(args.at(-1)).toBe('file:///t/page.html')
  })
  it('is offline too', () => {
    expect(args).toContain('--host-resolver-rules=MAP * ~NOTFOUND')
  })
})

describe('OFFLINE_CSP', () => {
  it('blocks scripts and remote loads', () => {
    expect(OFFLINE_CSP).toContain("default-src 'none'")
    expect(OFFLINE_CSP).not.toMatch(/script-src|https?:/)
  })
})

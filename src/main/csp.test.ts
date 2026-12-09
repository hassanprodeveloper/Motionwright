import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const html = readFileSync(join(__dirname, '..', 'renderer', 'index.html'), 'utf8')
const csp = /Content-Security-Policy"\s+content="([^"]+)"/.exec(html)?.[1] ?? ''

describe('renderer CSP', () => {
  it('lets bundled fonts load from self and app-media', () => {
    expect(csp).toContain("font-src 'self' app-media:")
  })
  it('is not loosened', () => {
    expect(csp).not.toMatch(/unsafe-eval|http:|\*/)
  })
})

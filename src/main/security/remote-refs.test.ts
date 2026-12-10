import { describe, expect, it } from 'vitest'
import { GSAP_URL, remoteRefProblem } from './remote-refs'

describe('remoteRefProblem', () => {
  it('allows the pinned GSAP script, svg namespaces and local assets', () => {
    const html = `<script src="${GSAP_URL}"></script><svg xmlns="http://www.w3.org/2000/svg"></svg><img src="assets/a.png">`
    expect(remoteRefProblem('index.html', html)).toBeUndefined()
  })
  it.each([
    '<img src="https://evil.example/?d=1">',
    '<img src="//evil.example/x.png">',
    '@import url(http://evil.example/a.css);',
    'fetch("/x")',
    'new WebSocket("wss://x")',
    'navigator.sendBeacon("x")',
    'import("./a.js")',
  ])('rejects %s', (c) => {
    expect(remoteRefProblem('index.html', c)).toBeDefined()
  })
})

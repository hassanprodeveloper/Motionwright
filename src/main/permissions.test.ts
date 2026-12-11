import { describe, expect, it, vi } from 'vitest'
import { installPermissions, isMicrophoneRequest } from './permissions'

const app = {
  devUrl: 'http://localhost:5173/',
  indexUrl: 'file:///Applications/Mw/out/renderer/index.html',
}
const mic = { mediaTypes: ['audio'] as const }

describe('isMicrophoneRequest', () => {
  it('allows audio-only media from the dev server or the packaged page', () => {
    expect(isMicrophoneRequest('media', 'http://localhost:5173/', mic, app)).toBe(true)
    expect(isMicrophoneRequest('media', app.indexUrl + '#/x', mic, app)).toBe(true)
  })
  it('allows a check with no media types (the permission check handler)', () => {
    expect(isMicrophoneRequest('media', 'http://localhost:5173/', {}, app)).toBe(true)
  })
  it('refuses the camera, mixed requests and every other permission', () => {
    expect(isMicrophoneRequest('media', app.indexUrl, { mediaTypes: ['video'] }, app)).toBe(false)
    expect(
      isMicrophoneRequest('media', app.indexUrl, { mediaTypes: ['audio', 'video'] }, app),
    ).toBe(false)
    for (const p of ['geolocation', 'notifications', 'clipboard-read', 'display-capture', 'midi'])
      expect(isMicrophoneRequest(p, app.indexUrl, mic, app)).toBe(false)
  })
  it('refuses other origins, other local files and look-alikes', () => {
    for (const url of [
      'https://example.com/',
      'http://localhost:5174/',
      'http://localhost:5173.evil.com/',
      'file:///etc/passwd',
      'file:///Applications/Mw/out/renderer/other.html',
      'app-media://x/y',
      '',
      'not a url',
    ])
      expect(isMicrophoneRequest('media', url, mic, app)).toBe(false)
  })
  it('has no dev origin in a packaged build', () => {
    const packaged = { indexUrl: app.indexUrl }
    expect(isMicrophoneRequest('media', 'http://localhost:5173/', mic, packaged)).toBe(false)
  })
})

describe('installPermissions', () => {
  const setup = (platform: NodeJS.Platform, granted: boolean) => {
    let request: (wc: unknown, p: string, cb: (ok: boolean) => void, d: object) => void = () => {}
    let check: (wc: unknown, p: string, origin: string, d: object) => boolean = () => false
    const session = {
      setPermissionRequestHandler: (h: typeof request) => (request = h),
      setPermissionCheckHandler: (h: typeof check) => (check = h),
    }
    const askMac = vi.fn(async () => granted)
    installPermissions(session, { ...app, platform, askMac })
    return { request, check, askMac }
  }
  const ask = (h: ReturnType<typeof setup>, p: string, url: string, d: object = mic) =>
    new Promise<boolean>((resolve) => {
      h.request(null, p, resolve, { requestingUrl: url, ...d })
    })

  it('grants the microphone to the app page and denies everything else', async () => {
    const h = setup('linux', true)
    expect(await ask(h, 'media', app.devUrl)).toBe(true)
    expect(await ask(h, 'media', 'https://example.com/')).toBe(false)
    expect(await ask(h, 'geolocation', app.devUrl)).toBe(false)
    expect(h.askMac).not.toHaveBeenCalled()
  })
  it('asks macOS for microphone access first and follows its answer', async () => {
    const yes = setup('darwin', true)
    expect(await ask(yes, 'media', app.devUrl)).toBe(true)
    expect(yes.askMac).toHaveBeenCalledOnce()
    const no = setup('darwin', false)
    expect(await ask(no, 'media', app.devUrl)).toBe(false)
  })
  it('answers permission checks from the origin the check names', () => {
    const h = setup('linux', true)
    expect(h.check(null, 'media', 'http://localhost:5173', { mediaType: 'audio' })).toBe(true)
    expect(h.check(null, 'media', 'https://example.com', { mediaType: 'audio' })).toBe(false)
    expect(h.check(null, 'media', 'http://localhost:5173', { mediaType: 'video' })).toBe(false)
    expect(h.check(null, 'media', 'http://localhost:5173', {})).toBe(false)
    expect(h.check(null, 'media', 'http://localhost:5173', { mediaType: 'unknown' })).toBe(false)
    expect(h.check(null, 'clipboard-read', 'http://localhost:5173', {})).toBe(false)
  })
})

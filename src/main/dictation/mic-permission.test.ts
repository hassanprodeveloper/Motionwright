import { describe, expect, it, vi } from 'vitest'
import { createMicAccess } from './mic-permission'
import { mayUseMicrophone } from './media-permission'

const access = (status: string, grants = true) => ({
  getMediaAccessStatus: vi.fn(() => status),
  askForMediaAccess: vi.fn(async () => grants),
})

describe('microphone access', () => {
  it('is unsupported off macOS, without asking', async () => {
    const a = access('not-determined')
    expect(await createMicAccess(a, vi.fn(), 'win32').request()).toEqual({ status: 'unsupported' })
    expect(a.askForMediaAccess).not.toHaveBeenCalled()
  })

  it('is granted when macOS already allows it', async () => {
    expect(await createMicAccess(access('granted'), vi.fn(), 'darwin').request()).toEqual({
      status: 'granted',
    })
  })

  it('asks once while undecided', async () => {
    expect(
      (await createMicAccess(access('not-determined'), vi.fn(), 'darwin').request()).status,
    ).toBe('granted')
    expect(
      (await createMicAccess(access('not-determined', false), vi.fn(), 'darwin').request()).status,
    ).toBe('denied')
  })

  it('opens Privacy settings when access was refused before', async () => {
    const open = vi.fn(async () => undefined)
    const result = await createMicAccess(access('denied'), open, 'darwin').request()
    expect(result).toEqual({ status: 'denied', openedSystemSettings: true })
    expect(open).toHaveBeenCalledWith(expect.stringContaining('Privacy_Microphone'))
  })
})

describe('mayUseMicrophone', () => {
  const app = (url: string) => url.startsWith('http://localhost:5173')
  const ask = (over: object) =>
    mayUseMicrophone(
      {
        permission: 'media',
        requestingUrl: 'http://localhost:5173/',
        mediaTypes: ['audio'],
        ...over,
      },
      app,
    )

  it('grants audio to the app page', () => expect(ask({})).toBe(true))
  it('refuses the camera, even with audio', () => {
    expect(ask({ mediaTypes: ['video'] })).toBe(false)
    expect(ask({ mediaTypes: ['audio', 'video'] })).toBe(false)
  })
  it('refuses other pages and other permissions', () => {
    expect(ask({ requestingUrl: 'https://example.com/' })).toBe(false)
    expect(ask({ permission: 'geolocation' })).toBe(false)
  })
})

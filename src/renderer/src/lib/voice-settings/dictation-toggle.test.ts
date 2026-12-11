// Adapted from Orca src/renderer/src/components/settings/voice/voice-dictation-toggle.ts (MIT, © 2026 Lovecast Inc.).
import { describe, expect, it, vi } from 'vitest'
import { toggleDictation } from './dictation-toggle'

function setup(permission: () => Promise<unknown>, enabled = false) {
  const update = vi.fn()
  const notify = vi.fn()
  const setPending = vi.fn()
  const run = () =>
    toggleDictation({
      enabled,
      update,
      notify,
      setPending,
      requestPermission: permission as never,
    })
  return { update, notify, setPending, run }
}

describe('toggleDictation', () => {
  it('turns off without asking for the microphone', async () => {
    const request = vi.fn()
    const t = setup(request, true)
    await t.run()
    expect(t.update).toHaveBeenCalledWith({ enabled: false })
    expect(request).not.toHaveBeenCalled()
  })
  it('turns on and says so when permission is granted', async () => {
    const t = setup(async () => ({ status: 'granted' }))
    await t.run()
    expect(t.update).toHaveBeenCalledWith({ enabled: true })
    expect(t.notify).toHaveBeenCalledWith('granted')
    expect(t.setPending.mock.calls).toEqual([[true], [false]])
  })
  it('turns on without a toast when the platform has no permission prompt', async () => {
    const t = setup(async () => ({ status: 'unsupported' }))
    await t.run()
    expect(t.update).toHaveBeenCalledWith({ enabled: true })
    expect(t.notify).not.toHaveBeenCalled()
  })
  it('stays off and explains when denied or settings opened', async () => {
    const denied = setup(async () => ({ status: 'denied' }))
    await denied.run()
    expect(denied.update).not.toHaveBeenCalled()
    expect(denied.notify).toHaveBeenCalledWith('required')
    const opened = setup(async () => ({ status: 'denied', openedSystemSettings: true }))
    await opened.run()
    expect(opened.notify).toHaveBeenCalledWith('opened-system-settings')
  })
  it('stays off when the request rejects', async () => {
    const t = setup(async () => {
      throw new Error('Not built yet')
    })
    await t.run()
    expect(t.update).not.toHaveBeenCalled()
    expect(t.notify).toHaveBeenCalledWith('failed')
    expect(t.setPending).toHaveBeenLastCalledWith(false)
  })
})

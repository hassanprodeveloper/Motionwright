import { describe, expect, it, vi } from 'vitest'
import { DICTATION_CLEANUP_AGENT } from '@shared/dictation/cleanup'
import { DictationSettings } from '@shared/dictation/settings'
import { createCleanupService, type CleanupDeps } from './service'
import type { CleanupRunInput, CleanupRunOutcome } from './runner'

const on = DictationSettings.parse({
  aiCleanup: true,
  aiCleanupConsentAgent: DICTATION_CLEANUP_AGENT,
  dictationTerms: [{ term: 'Motionwright' }],
})

function setup(
  over: Partial<Omit<CleanupDeps, 'settings'>> & { settings?: DictationSettings } = {},
) {
  const calls: CleanupRunInput[] = []
  const run = vi.fn(async (input: CleanupRunInput): Promise<CleanupRunOutcome> => {
    calls.push(input)
    return { ok: true, stdout: ' Hello, world. \n' }
  })
  const { settings = on, ...rest } = over
  const service = createCleanupService({
    settings: () => settings,
    claudePath: async () => '/bin/claude',
    env: () => ({ PATH: '/bin' }),
    run,
    ...rest,
  })
  return { service, run, calls }
}

/** A runner that never finishes until its signal aborts. */
const hanging = (calls: CleanupRunInput[]) => (input: CleanupRunInput) => {
  calls.push(input)
  return new Promise<CleanupRunOutcome>((resolve) =>
    input.signal.addEventListener('abort', () => resolve({ ok: false, error: 'Stopped' })),
  )
}

describe('dictation cleanup service', () => {
  it('cleans text with the configured model, an empty folder and the prompt on stdin', async () => {
    const { service, calls } = setup()
    const result = await service.cleanUp({ text: 'hello world', requestId: 'r1' })
    expect(result).toMatchObject({ status: 'cleaned', text: 'Hello, world.', model: 'haiku' })
    const call = calls[0]!
    expect(call.argv.slice(0, 3)).toEqual(['-p', '--model', 'haiku'])
    expect(call.argv).toContain('--tools')
    expect(call.cwd).toMatch(/motionwright-dictation-cleanup$/)
    expect(call.env['CLAUDE_CODE_DISABLE_CLAUDE_MDS']).toBe('1')
    expect(call.stdin).toContain('<dictation>\nhello world\n</dictation>')
    expect(call.stdin).toContain('Motionwright')
  })

  it('is off without consent, with cleanup off, or for blank text, and never runs Claude', async () => {
    const off = DictationSettings.parse({ aiCleanup: true })
    const a = setup({ settings: off })
    expect(await a.service.cleanUp({ text: 'x', requestId: 'r' })).toEqual({ status: 'off' })
    const b = setup()
    expect(await b.service.cleanUp({ text: '  ', requestId: 'r' })).toEqual({ status: 'off' })
    expect(a.run).not.toHaveBeenCalled()
    expect(b.run).not.toHaveBeenCalled()
  })

  it('fails when Claude is not ready, errors, or says nothing', async () => {
    expect(
      await setup({ claudePath: async () => undefined }).service.cleanUp({
        text: 'x',
        requestId: 'r',
      }),
    ).toMatchObject({ status: 'failed' })
    const bad = setup()
    bad.run.mockResolvedValueOnce({ ok: false, error: 'boom' })
    expect(await bad.service.cleanUp({ text: 'x', requestId: 'r' })).toEqual({
      status: 'failed',
      reason: 'boom',
    })
    const empty = setup()
    empty.run.mockResolvedValueOnce({ ok: true, stdout: '  ' })
    expect(await empty.service.cleanUp({ text: 'x', requestId: 'r' })).toMatchObject({
      status: 'failed',
    })
  })

  it('times out and stops the child', async () => {
    const calls: CleanupRunInput[] = []
    const { service } = setup({ run: hanging(calls), timeoutMs: 20 })
    expect(await service.cleanUp({ text: 'x', requestId: 'r' })).toEqual({ status: 'timed-out' })
    expect(calls[0]!.signal.aborted).toBe(true)
  })

  it('cancels by request id', async () => {
    const calls: CleanupRunInput[] = []
    const { service } = setup({ run: hanging(calls) })
    const pending = service.cleanUp({ text: 'x', requestId: 'r9' })
    await vi.waitFor(() => expect(calls).toHaveLength(1))
    service.cancel('other')
    service.cancel('r9')
    expect(await pending).toEqual({ status: 'canceled' })
  })
})

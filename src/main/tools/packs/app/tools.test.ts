import { randomUUID } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { appKit } from './test-kit'

const sid = randomUUID()
const oid = randomUUID()

describe('app tools (spec 056)', () => {
  it('AC-1: a safe action calls the channel handler with the parsed input and logs the agent', async () => {
    const kit = await appKit()
    const out = await kit.call('app_outputs', 'rename_output', {
      sessionId: sid,
      outputId: oid,
      title: '  Launch  ',
    })
    expect(out.status).toBe('ok')
    expect(kit.calls).toEqual([
      { channel: 'outputs:rename', input: { sessionId: sid, outputId: oid, title: 'Launch' } },
    ])
    expect(kit.logs[0]).toMatchObject({ actor: 'agent', action: 'rename_output', ok: true })
  })

  it('AC-1: bad args come back as an error and call nothing', async () => {
    const kit = await appKit()
    const out = await kit.call('app_outputs', 'rename_output', { title: 'x' })
    expect(out.status).toBe('error')
    expect(kit.calls).toEqual([])
  })

  it('AC-2: a confirm action shows a card, does nothing yet and ends the turn', async () => {
    const kit = await appKit([], { 'outputs:get': { title: 'Teaser' } })
    const out = await kit.call('app_outputs', 'delete_output', { sessionId: sid, outputId: oid })
    expect(out.status).toBe('needs-input')
    expect(kit.calls.map((c) => c.channel)).toEqual(['outputs:get'])
    expect(kit.card()).toMatchObject({ state: 'pending' })
    expect(kit.card()?.type === 'confirm' && kit.card()).toMatchObject({
      description: expect.stringContaining('"Teaser"'),
    })
  })

  it('AC-9: UI-only settings run at once, privacy settings ask', async () => {
    const kit = await appKit()
    expect(
      (await kit.call('app_settings', 'change_settings', { voicePackSkipped: true })).status,
    ).toBe('ok')
    expect(
      (await kit.call('app_settings', 'change_settings', { researchEnabled: false })).status,
    ).toBe('needs-input')
    expect(
      (await kit.call('app_settings', 'change_settings', { maxConcurrentTurns: 4 })).status,
    ).toBe('needs-input')
    expect((await kit.call('app_settings', 'change_settings', { memory: 'off' })).status).toBe(
      'needs-input',
    )
    expect(
      (await kit.call('app_settings', 'change_settings', { continueAfterBreak: false })).status,
    ).toBe('needs-input')
  })

  it('AC-8: emptying the trash asks, a dry run does not', async () => {
    const kit = await appKit()
    expect((await kit.call('app_storage', 'empty_trash', { dryRun: true })).status).toBe('ok')
    expect((await kit.call('app_storage', 'empty_trash', {})).status).toBe('needs-input')
    expect(kit.calls.map((c) => c.channel)).toEqual(['storage:trashEmpty'])
  })

  it('AC-4: app_navigate pushes the event and calls no handler', async () => {
    const kit = await appKit()
    await kit.call('app_navigate', 'open', { to: 'page', page: 'storage' })
    expect(kit.navigated).toEqual([{ to: 'page', page: 'storage' }])
    expect(kit.calls).toEqual([])
    expect((await kit.call('app_navigate', 'open', { to: 'page', page: 'nowhere' })).status).toBe(
      'error',
    )
  })

  it('AC-5/7/10: delete, import, install and remove all ask', async () => {
    const kit = await appKit()
    const asks = [
      ['app_sessions', 'delete_session', { id: sid }],
      ['app_elements', 'delete_element', { id: randomUUID() }],
      ['app_elements', 'import_elements', { kind: 'image' }],
      ['app_modules', 'install_module', { id: 'voices' }],
      ['app_modules', 'remove_module', { id: 'voices' }],
      ['app_outputs', 'rollback_output', { sessionId: sid, outputId: oid, to: 'v1' }],
      ['app_outputs', 'export_output', { sessionId: sid, outputId: oid }],
      ['app_storage', 'export_data', {}],
    ] as const
    for (const [tool, action, args] of asks)
      expect((await kit.call(tool, action, args)).status, action).toBe('needs-input')
    expect(
      kit.calls.filter((c) => !c.channel.endsWith(':get') && c.channel !== 'elements:list'),
    ).toEqual([])
  })

  it('AC-11: the engine tool has no login, install, update or terminal action', async () => {
    const kit = await appKit()
    for (const action of ['login', 'install', 'update', 'open_terminal'])
      expect(() => kit.call('app_engine', action)).toThrow()
  })

  it('AC-13: the card says so when the turn already read outside content', async () => {
    const at = 1
    const kit = await appKit([
      {
        type: 'tool-call',
        at,
        id: 'a',
        toolUseId: 't',
        name: 'research_fetch_page',
        label: 'Reading',
        state: 'done',
      },
    ])
    await kit.call('app_storage', 'empty_trash', {})
    expect(kit.card()).toMatchObject({ outsideContent: true })
    const clean = await appKit([
      {
        type: 'tool-call',
        at,
        id: 'a',
        toolUseId: 't',
        name: 'research_fetch_page',
        label: 'Reading',
        state: 'done',
      },
      { type: 'turn', at, id: 'z', state: 'done', startedAt: 0, endedAt: 1 } as never,
    ])
    await clean.call('app_storage', 'empty_trash', {})
    expect(clean.card()).not.toHaveProperty('outsideContent')
  })
})

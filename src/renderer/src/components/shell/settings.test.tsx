import { defaultDictationSettings } from '@shared/dictation/settings'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { engineView, turnOptions } from '../../lib/sessions/settings-view'
import { EngineSetupCard } from './EngineSetupCard'
import { GeneralSettings } from './GeneralSettings'

const noop = (): void => {}
const checkedAt = '2026-12-11T10:00:00.000Z'

describe('AC-48 general settings', () => {
  it('AC-48 offers 1..8 turns with 3 marked as default', () => {
    const opts = turnOptions()
    expect(opts.map((o) => o.value)).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
    expect(opts[2]?.label).toBe('3 (default)')
  })
  it('AC-48 shows the research switch and the current turn limit', () => {
    const html = renderToStaticMarkup(
      <GeneralSettings
        settings={{
          researchEnabled: true,
          maxConcurrentTurns: 5,
          voicePackSkipped: false,
          memory: 'on',
          continueAfterBreak: true,
          dictation: defaultDictationSettings,
        }}
        onChange={noop}
      />,
    )
    for (const t of [
      'Web research',
      'Memory',
      'Read only',
      'Turns at once',
      'Carry on after a break',
      'How many chats the agent works on at the same time',
    ])
      expect(html).toContain(t)
  })
})

describe('AC-49 engine setup', () => {
  it('AC-49 maps each engine state to a title, tone and actions', () => {
    expect(engineView({ state: 'ready', version: '2.1.0', path: '/x', checkedAt })).toMatchObject({
      tone: 'success',
      isReady: true,
      actions: ['recheck'],
    })
    expect(engineView({ state: 'not-installed', checkedAt })).toMatchObject({
      isReady: false,
      actions: ['install', 'recheck'],
    })
    expect(
      engineView({ state: 'outdated', version: '1.0.0', path: '/x', minimum: '2.0.0', checkedAt })
        .detail,
    ).toContain('2.0.0')
    expect(
      engineView({ state: 'not-signed-in', version: '2', path: '/x', checkedAt }).actions,
    ).toContain('login')
    expect(engineView(null)).toMatchObject({ isReady: false, tone: 'neutral' })
  })
  it('AC-49 the card shows the title and an Install button when missing', () => {
    const html = renderToStaticMarkup(
      <EngineSetupCard
        status={{ state: 'not-installed', checkedAt }}
        isBusy={false}
        onAction={noop}
        installCommand={null}
      />,
    )
    expect(html).toContain('Install')
    expect(html).toContain('Re-check')
  })
})

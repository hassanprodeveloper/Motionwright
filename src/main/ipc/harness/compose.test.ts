import { describe, expect, it } from 'vitest'
import type { HandlerGroup } from './handlers/index'

const info = { name: 'Motionwright', version: '1.0.0', platform: 'darwin' }

describe('AC-29 composition', () => {
  const small = { 'app:getInfo': {}, 'settings:get': {} }
  const getInfo = { 'app:getInfo': () => info } as HandlerGroup
  const getSettings = {
    'settings:get': () => ({
      researchEnabled: true,
      maxConcurrentTurns: 3,
      voicePackSkipped: false,
    }),
  } as HandlerGroup
  it('AC-29 merges groups when every channel is handled once', async () => {
    const { composeHandlers } = await import('./handlers/index')
    expect(Object.keys(composeHandlers(small, [getInfo, getSettings])).sort()).toEqual([
      'app:getInfo',
      'settings:get',
    ])
  })
  it('AC-29 a missing channel throws naming it', async () => {
    const { composeHandlers } = await import('./handlers/index')
    expect(() => composeHandlers(small, [getInfo])).toThrow('settings:get')
  })
  it('AC-29 a channel handled twice throws naming it', async () => {
    const { composeHandlers } = await import('./handlers/index')
    expect(() => composeHandlers(small, [getInfo, getSettings, getInfo])).toThrow('app:getInfo')
  })
  it('AC-29 a handler for an unknown channel throws', async () => {
    const { composeHandlers } = await import('./handlers/index')
    const extra = { 'engine:nope': () => null } as unknown as HandlerGroup
    expect(() => composeHandlers(small, [getInfo, getSettings, extra])).toThrow('engine:nope')
  })
})

import { describe, expect, it } from 'vitest'
import { AppSettings } from '@shared/ipc/harness/contract-app'
import { createAppSettings } from '../../../boot/app-settings'
import { appHandlers } from './app'
import { ipcFor } from './ipc-kit'

async function setup() {
  const written: AppSettings[] = []
  const settings = createAppSettings({
    read: async () => AppSettings.parse({}),
    write: async (s) => void written.push(s),
  })
  await settings.load()
  const info = { name: 'Motionwright', version: '1.2.3', platform: 'darwin' }
  return { written, invoke: ipcFor(appHandlers(settings, () => info)), info }
}

describe('app IPC handlers', () => {
  it('app:getInfo answers with the app info', async () => {
    const { invoke, info } = await setup()
    expect(await invoke('app:getInfo')).toEqual(info)
  })

  it('settings:get answers with the defaults', async () => {
    const { invoke } = await setup()
    expect(await invoke('settings:get')).toMatchObject({ researchEnabled: true })
  })

  it('settings:update saves the patch and returns the new settings', async () => {
    const { invoke, written } = await setup()
    const next = await invoke('settings:update', { maxConcurrentTurns: 3 })
    expect(next).toMatchObject({ maxConcurrentTurns: 3, researchEnabled: true })
    expect(written).toHaveLength(1)
  })

  it.each([{}, { maxConcurrentTurns: 0 }, { maxConcurrentTurns: 99 }, { researchEnabled: 'yes' }])(
    'settings:update rejects bad input %j and saves nothing',
    async (bad) => {
      const { invoke, written } = await setup()
      await expect(invoke('settings:update', bad)).rejects.toThrow(/Invalid input/)
      expect(written).toEqual([])
    },
  )
})

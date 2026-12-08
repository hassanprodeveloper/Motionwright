import { mkdtemp, readFile, readdir, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { defaultSettings } from '@shared/settings'
import { createSettingsStore } from './store'

let dir: string
beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'mw-settings-'))
})

describe('settings store', () => {
  it('creates the data folder and defaults on first load', async () => {
    const store = createSettingsStore(join(dir, 'app'))
    expect(await store.load()).toEqual(defaultSettings)
    expect((await readdir(join(dir, 'app', 'data'))).length).toBe(0)
    expect(JSON.parse(await readFile(join(dir, 'app', 'settings.json'), 'utf8'))).toEqual(
      defaultSettings,
    )
  })

  it('persists updates', async () => {
    const store = createSettingsStore(dir)
    await store.load()
    await store.update((s) => ({ ...s, claude: { lastKnownPath: '/bin/claude' } }))
    expect((await createSettingsStore(dir).load()).claude.lastKnownPath).toBe('/bin/claude')
  })

  it('backs up a corrupt file and falls back to defaults', async () => {
    await writeFile(join(dir, 'settings.json'), '{not json')
    const settings = await createSettingsStore(dir).load()
    expect(settings).toEqual(defaultSettings)
    const files = await readdir(dir)
    expect(files.some((f) => f.startsWith('settings.corrupt-'))).toBe(true)
  })

  it('backs up a file that fails validation', async () => {
    await writeFile(join(dir, 'settings.json'), JSON.stringify({ schemaVersion: 9 }))
    expect(await createSettingsStore(dir).load()).toEqual(defaultSettings)
  })
})

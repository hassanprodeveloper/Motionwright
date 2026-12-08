import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { Settings, defaultSettings } from '@shared/settings'

export type SettingsStore = {
  load: () => Promise<Settings>
  update: (change: (current: Settings) => Settings) => Promise<Settings>
}

/** Reads and writes `<root>/settings.json`, validated with Zod. A bad file is kept as a backup. */
export function createSettingsStore(root: string): SettingsStore {
  const file = join(root, 'settings.json')
  let cache: Settings | undefined

  const save = async (settings: Settings): Promise<Settings> => {
    await writeFile(file, JSON.stringify(settings, null, 2))
    cache = settings
    return settings
  }

  const load = async (): Promise<Settings> => {
    if (cache) return cache
    await mkdir(join(root, 'data'), { recursive: true })
    let raw: string
    try {
      raw = await readFile(file, 'utf8')
    } catch {
      return save(defaultSettings)
    }
    try {
      cache = Settings.parse(JSON.parse(raw))
      return cache
    } catch {
      await rename(file, join(root, `settings.corrupt-${Date.now()}.json`))
      return save(defaultSettings)
    }
  }

  const update = async (change: (current: Settings) => Settings): Promise<Settings> =>
    save(Settings.parse(change(await load())))

  return { load, update }
}

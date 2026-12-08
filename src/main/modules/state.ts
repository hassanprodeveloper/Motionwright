import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { z } from 'zod'

const State = z.object({
  installed: z.record(z.string(), z.object({ version: z.string(), binPath: z.string() })),
})
export type ToolState = z.infer<typeof State>

export type StateStore = {
  load: () => Promise<ToolState>
  setInstalled: (id: string, entry: ToolState['installed'][string]) => Promise<void>
  remove: (id: string) => Promise<void>
}

/** Installed-module state at `<tools>/state.json`. A missing or invalid file means nothing is installed. */
export function createStateStore(toolsDir: string): StateStore {
  const file = join(toolsDir, 'state.json')
  const load = async (): Promise<ToolState> => {
    try {
      return State.parse(JSON.parse(await readFile(file, 'utf8')))
    } catch {
      return { installed: {} }
    }
  }
  const save = async (state: ToolState): Promise<void> => {
    await mkdir(toolsDir, { recursive: true })
    await writeFile(file, JSON.stringify(state, null, 2))
  }
  return {
    load,
    setInstalled: async (id, entry) => {
      const s = await load()
      await save({ installed: { ...s.installed, [id]: entry } })
    },
    remove: async (id) => {
      const s = await load()
      await save({
        installed: Object.fromEntries(Object.entries(s.installed).filter(([k]) => k !== id)),
      })
    },
  }
}

import { randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { z } from 'zod'
import { PaletteOption } from '@shared/brand-palette'
import { FontOption } from '@shared/fonts'

const Stored = z.object({
  palettes: z.array(PaletteOption).default([]),
  fonts: z.array(FontOption).default([]),
})
type Stored = z.infer<typeof Stored>

const MAX_KEPT = 60

/**
 * The palettes and font candidates shown in a chat, by id, in `<sessionDir>/brand-options.json`. A button sends only
 * the id; the main process looks the option up here, so the renderer never sends a hex code or a family (ADR 0001).
 */
export type OptionRegistry = {
  addPalettes: (palettes: PaletteOption[]) => Promise<void>
  addFonts: (fonts: FontOption[]) => Promise<void>
  palette: (id: string) => Promise<PaletteOption | undefined>
  font: (id: string) => Promise<FontOption | undefined>
}

export function createOptionRegistry(sessionDir: string): OptionRegistry {
  const file = join(sessionDir, 'brand-options.json')
  const read = async (): Promise<Stored> => {
    try {
      return Stored.parse(JSON.parse(await readFile(file, 'utf8')))
    } catch {
      return { palettes: [], fonts: [] }
    }
  }
  const write = async (s: Stored): Promise<void> => {
    await mkdir(sessionDir, { recursive: true })
    const tmp = `${file}.${randomUUID()}.tmp`
    await writeFile(tmp, JSON.stringify(s))
    await rename(tmp, file)
  }
  return {
    addPalettes: async (palettes) => {
      const s = await read()
      await write({ ...s, palettes: [...s.palettes, ...palettes].slice(-MAX_KEPT) })
    },
    addFonts: async (fonts) => {
      const s = await read()
      await write({ ...s, fonts: [...s.fonts, ...fonts].slice(-MAX_KEPT) })
    },
    palette: async (id) => (await read()).palettes.find((p) => p.id === id),
    font: async (id) => (await read()).fonts.find((f) => f.id === id),
  }
}

/** Returns the display names of things that depend on a kit (generations now, collections in slice 15). */
export type Dependents = (kitId: string) => Promise<string[]>

type GenerationSource = {
  list: () => Promise<{ id: string; title: string }[]>
  readSettings: (id: string) => Promise<{ brandKitId: string | null }>
}

/** Generations whose settings point at the kit. They hold their own copy, so this is information, not a block. */
export const generationDependents =
  (generations: GenerationSource): Dependents =>
  async (kitId) => {
    const titles: string[] = []
    for (const g of await generations.list()) {
      const settings = await generations.readSettings(g.id).catch(() => undefined)
      if (settings?.brandKitId === kitId) titles.push(g.title)
    }
    return titles
  }

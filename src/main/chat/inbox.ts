export type Item = { prompt: string; request?: string }

/**
 * The messages a generation's chat has accepted but not yet given to the agent (spec 024). One pump per
 * generation runs them one turn at a time; everything waiting becomes a single turn, so the agent reads all of it.
 */
export function createInbox(run: (id: string, prompt: string, request?: string) => Promise<void>) {
  const items = new Map<string, Item[]>()
  const pumping = new Set<string>()
  const count = (id: string): number => items.get(id)?.length ?? 0
  return {
    isPumping: (id: string): boolean => pumping.has(id),
    count,
    push: (id: string, item: Item): void => void items.set(id, [...(items.get(id) ?? []), item]),
    /** Stop: waiting messages are dropped (they stay in the transcript as the user's lines). */
    clear: (id: string): void => void items.delete(id),
    /** Runs waiting messages turn by turn; a no-op when a pump already runs or nothing waits. */
    pump: async (id: string): Promise<void> => {
      if (pumping.has(id)) return
      pumping.add(id)
      try {
        while (count(id) > 0) {
          const batch = items.get(id) ?? []
          items.delete(id)
          const request = batch.findLast((i) => i.request)?.request
          await run(id, batch.map((i) => i.prompt).join('\n\n'), request)
        }
      } finally {
        pumping.delete(id)
      }
    },
  }
}

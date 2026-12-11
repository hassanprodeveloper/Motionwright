/** One voice plays at a time: whoever starts announces itself, every other player stops (spec 058 AC-1). */
type Listener = (starter: symbol) => void
const listeners = new Set<Listener>()

/** Tells every other player to stop; call it when this player starts. */
export const announcePlaying = (self: symbol): void => listeners.forEach((l) => l(self))

/** Calls `stop` whenever another player starts. Returns the unsubscribe function. */
export function stopWhenOthersPlay(self: symbol, stop: () => void): () => void {
  const listener: Listener = (starter) => {
    if (starter !== self) stop()
  }
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

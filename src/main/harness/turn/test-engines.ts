import type { Engine, EngineTurnInput } from '../../engine/port'

export type GatedEngine = { engine: Engine; turns: EngineTurnInput[]; finish: () => void }

/** Test-only engine whose turns end when `finish()` is called (oldest first) or the signal aborts. */
export function createGatedEngine(): GatedEngine {
  const turns: EngineTurnInput[] = []
  const gates: (() => void)[] = []
  const engine: Engine = {
    capabilities: { id: 'fake', label: 'Gated', resume: true, images: true },
    async *runTurn(turn) {
      turns.push(turn)
      await new Promise<void>((resolve) => {
        gates.push(resolve)
        const drop = (): void => {
          gates.splice(gates.indexOf(resolve), 1)
          resolve()
        }
        turn.signal.addEventListener('abort', drop, { once: true })
      })
      if (turn.signal.aborted)
        return yield { type: 'error', message: 'Cancelled', code: 'cancelled' }
      yield {
        type: 'done',
        engineSessionId: turn.engineSessionId ?? turn.newEngineSessionId ?? `gated-${turns.length}`,
      }
    },
  }
  return { engine, turns, finish: () => gates.shift()?.() }
}

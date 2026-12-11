import type { TurnRunnerService } from './types'

/** Test-only runner stand-in for auto-resume tests (spec 047): records resumes, ends turns on demand. */
export function createFakeRunner() {
  const running = new Set<string>()
  const resumes: { sessionId: string; prompt: string; note: string }[] = []
  const listeners = new Set<(id: string) => void>()
  const runner: Pick<TurnRunnerService, 'isRunning' | 'resume' | 'onTurnEnd'> = {
    isRunning: (id) => running.has(id),
    resume: async (sessionId, prompt, note) => void resumes.push({ sessionId, prompt, note }),
    onTurnEnd: (l) => (listeners.add(l), () => void listeners.delete(l)),
  }
  const endTurn = (id: string): void => {
    running.delete(id)
    for (const l of listeners) l(id)
  }
  return { runner, running, resumes, endTurn }
}

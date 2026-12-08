import type { Generation, GenerationSettings } from '@shared/generation'

const CAP = 6000

type Input = {
  generation: Pick<Generation, 'title' | 'kind' | 'destination'>
  settings: GenerationSettings
  brief: string
  decisions: readonly string[]
  feedback: readonly string[]
}

/** Compact summary of the state files, built by code and sent on every turn so the agent never forgets feedback. */
export function buildContext(input: Input): string {
  const { generation, settings, brief, decisions } = input
  const head = [
    `Generation: ${generation.title}`,
    `Kind: ${settings.kind} (locked)`,
    `Destination: ${settings.destination} (locked)`,
    ...(settings.description ? [`Description: ${settings.description}`] : []),
    ...(settings.style ? [`Style: ${settings.style}`] : []),
    ...(settings.voice ? [`Voice: ${settings.voice}`] : []),
    ...(settings.music ? [`Music: ${settings.music}`] : []),
    ...(brief.trim() ? ['Brief:', brief.trim()] : []),
    ...(decisions.length ? ['Decisions:', ...decisions.map((d) => `- ${d}`)] : []),
  ].join('\n')
  const budget = CAP - head.length - 'User feedback (newest last):\n'.length
  const kept: string[] = []
  let used = 0
  for (const f of [...input.feedback].reverse()) {
    const line = `- ${f}`
    if (used + line.length + 1 > budget) break
    kept.unshift(line)
    used += line.length + 1
  }
  return kept.length ? `${head}\nUser feedback (newest last):\n${kept.join('\n')}` : head
}

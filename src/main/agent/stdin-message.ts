import type { AgentTurn } from './port'

/** The text part of a turn: the state summary, an optional rebuilt history, then what the user wrote. */
export function turnText(turn: AgentTurn): string {
  const tag = turn.scope === 'brand-kit' ? 'draft_state' : 'generation_state'
  const parts = [`<${tag}>\n${turn.context}\n</${tag}>`]
  if (turn.transcript)
    parts.push(`<earlier_conversation>\n${turn.transcript}\n</earlier_conversation>`)
  parts.push(turn.prompt)
  return parts.join('\n\n')
}

/**
 * The one stream-json line written to the CLI for a turn. Attached images go first as base64 `image`
 * blocks (verified against Claude Code 2.1.339 with the isolation flags on, spec 026), then the text.
 */
export function stdinMessage(turn: AgentTurn): string {
  const images = (turn.images ?? []).map((i) => ({
    type: 'image',
    source: { type: 'base64', media_type: i.mime, data: i.base64 },
  }))
  return `${JSON.stringify({
    type: 'user',
    message: { role: 'user', content: [...images, { type: 'text', text: turnText(turn) }] },
  })}\n`
}

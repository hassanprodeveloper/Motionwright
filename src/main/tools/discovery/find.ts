import { RESULT_SUMMARY_MAX } from '@shared/tools/manifest'
import type { ToolCard, ToolOutcome } from '@shared/tools/manifest'
import type { ToolContext } from '../types'
import type { DiscoveryDeps } from './index'
import type { FindInput } from './schemas'

/** The cards as JSON, dropping the last ones until the text fits the summary limit. */
function cardsJson(cards: ToolCard[]): string {
  for (let n = cards.length; n > 0; n--) {
    const json = JSON.stringify(cards.slice(0, n))
    if (json.length <= RESULT_SUMMARY_MAX) return json
  }
  return '[]'
}

/**
 * `tools_find`: catalog search for the session (loaded flags from `ctx.session.state.loadedTools`).
 * `ok` with the cards as JSON in `summary`; no hits → `ok` saying so and suggesting other words.
 */
export async function runFind(
  deps: DiscoveryDeps,
  input: FindInput,
  ctx: ToolContext,
): Promise<ToolOutcome> {
  const cards = await deps.catalog.find(input.query, {
    loaded: ctx.session.state.loadedTools,
    limit: input.limit,
    pack: input.pack,
  })
  if (cards.length === 0) {
    const where = input.pack ? ` in pack ${input.pack}` : ''
    return {
      status: 'ok',
      summary: `No tools found for "${input.query}"${where}. Try other words for the task, or a broader search.`,
      handles: [],
    }
  }
  return { status: 'ok', summary: cardsJson(cards), handles: [] }
}

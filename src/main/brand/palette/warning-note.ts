/**
 * The sentence added to the suggest_palette result when a palette carries colour-blindness warnings (spec 049),
 * so the agent mentions them once, in plain words. Empty when there is nothing to say.
 */
export function warningNote(
  palettes: readonly { name: string; warnings: readonly string[] }[],
): string {
  const lines = palettes
    .filter((p) => p.warnings.length > 0)
    .map((p) => `"${p.name}": ${p.warnings.join(' ')}`)
  if (lines.length === 0) return ''
  return ` Colour-blindness warnings (shown on the card): ${lines.join(' ')} Mention them in one sentence, in plain words, without technical terms.`
}

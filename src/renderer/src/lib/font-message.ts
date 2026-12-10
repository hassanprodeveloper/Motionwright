/** The chat message sent after fonts were added; the agent then asks heading, body or both (spec 048). */
export function fontsAddedMessage(families: readonly string[]): string {
  if (families.length === 1)
    return `I added my font ${families[0] ?? ''}. Please use it in the kit.`
  const head = families.slice(0, -1).join(', ')
  return `I added my fonts ${head} and ${families.at(-1) ?? ''}. Please use them in the kit.`
}

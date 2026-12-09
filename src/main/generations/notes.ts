/** Collapses whitespace so a decision or feedback note stays on one list line. */
export const oneLine = (text: string): string => text.replace(/\s+/g, ' ').trim()

/** The items of a `- item` markdown list. */
export const lines = (text: string): string[] =>
  text
    .split('\n')
    .filter((l) => l.startsWith('- '))
    .map((l) => l.slice(2))

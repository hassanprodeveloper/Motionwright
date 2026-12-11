/** Turn `<` and `>` into entities so user or agent text cannot close or forge a wrapper tag. */
export const escapeTags = (s: string): string => s.replace(/</g, '&lt;').replace(/>/g, '&gt;')

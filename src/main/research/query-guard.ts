export type QueryCheck = { ok: true } | { ok: false; error: string }

const RULES: readonly { test: RegExp; what: string }[] = [
  { test: /[\w.+-]+@[\w-]+\.[\w.-]+/, what: 'an email address' },
  { test: /(^|\s)(\/Users\/|\/home\/|[A-Za-z]:\\|~\/)/, what: 'a file path' },
  { test: /(https?:\/\/|www\.)\S+/i, what: 'a web address' },
  { test: /\d{8,}/, what: 'a long number' },
]

/**
 * Keeps the user's files and personal data out of a search by accident (spec 011). Code, not a prompt rule:
 * the tool returns the error and the agent can search again with plain words.
 */
export function queryGuard(query: string): QueryCheck {
  for (const rule of RULES)
    if (rule.test.test(query))
      return {
        ok: false,
        error: `The search text contains ${rule.what}. Search with plain words about the topic only.`,
      }
  return { ok: true }
}

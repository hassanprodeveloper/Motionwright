/** The text of a thrown value, for user-facing speech errors. */
export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

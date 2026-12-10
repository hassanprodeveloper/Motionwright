/**
 * Stub marker for W7 code that both main and renderer compile (spec 053, contract phase). Same name and
 * message as `src/main/harness/not-implemented.ts`, which the renderer may not import. Builders replace
 * every call in Phase 1, then delete this file.
 */
export class NotImplementedError extends Error {
  constructor(what: string) {
    super(`Not implemented yet: ${what}`)
    this.name = 'NotImplementedError'
  }
}

/** Throws `NotImplementedError`. Extra arguments only keep stub parameters "used" for the linter. */
export const pending = (what: string, ...args: unknown[]): never => {
  void args
  throw new NotImplementedError(what)
}

/** Stub marker for the contract phase (docs/BUILD-PLAN.md). Builders replace every call. */
export class NotImplementedError extends Error {
  constructor(what: string) {
    super(`Not implemented yet: ${what}`)
    this.name = 'NotImplementedError'
  }
}

export const notImplemented = (what: string): never => {
  throw new NotImplementedError(what)
}

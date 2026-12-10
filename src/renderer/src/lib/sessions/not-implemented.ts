/**
 * Renderer copy of the contract-phase stub marker (the renderer may not import `src/main`).
 * Removed when the last W4 renderer stub is built (spec 050 P1-20).
 */
export class NotImplementedError extends Error {
  constructor(what: string) {
    super(`Not implemented yet: ${what}`)
    this.name = 'NotImplementedError'
  }
}

export const notImplemented = (what: string): never => {
  throw new NotImplementedError(what)
}

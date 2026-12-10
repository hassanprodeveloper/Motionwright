/** Contract-phase stub marker for the renderer (spec 049); deleted when the view-models are built. */
export class NotImplementedError extends Error {
  constructor(what: string) {
    super(`Not implemented yet: ${what}`)
    this.name = 'NotImplementedError'
  }
}

export const notImplemented = (what: string): never => {
  throw new NotImplementedError(what)
}

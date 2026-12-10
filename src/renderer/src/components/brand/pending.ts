/** Contract-phase stub for the renderer (the main `notImplemented` is out of reach here). */
export const pending = (what: string, ...deps: unknown[]): never => {
  void deps
  const error = new Error(`Not implemented yet: ${what}`)
  error.name = 'NotImplementedError'
  throw error
}

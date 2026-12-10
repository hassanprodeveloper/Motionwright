import { notImplemented } from '../harness/not-implemented'

/** Contract-phase stub that names the dependencies the real body will use (keeps them referenced). */
export const stub = (what: string, ...deps: unknown[]): never => {
  void deps
  return notImplemented(what)
}

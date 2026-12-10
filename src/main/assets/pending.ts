import { notImplemented } from '../harness/not-implemented'

/**
 * `notImplemented` from the kernel, taking the stub's parameters too so the linter sees them used
 * (spec 053, contract phase). Builders replace every call in Phase 1, then delete this file.
 */
export const todo = (what: string, ...args: unknown[]): never => {
  void args
  return notImplemented(what)
}

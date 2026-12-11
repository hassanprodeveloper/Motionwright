import type { ModuleView } from '@shared/modules'

/** Fans the module service's change events out to more than one listener (the service takes a single callback). */
export function createModuleChanges() {
  const listeners = new Set<(view: ModuleView) => void>()
  return {
    emit: (view: ModuleView): void => {
      for (const listener of listeners) listener(view)
    },
    subscribe: (listener: (view: ModuleView) => void): (() => void) => {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },
  }
}

import { useCallback, useEffect, useState } from 'react'
import type { MachineInfo, ModuleView } from '@shared/modules'
import { invoke, onEvent } from './ipc'

const upsert = (list: ModuleView[], next: ModuleView): ModuleView[] =>
  list.some((m) => m.id === next.id)
    ? list.map((m) => (m.id === next.id ? next : m))
    : [...list, next]

export function useModules() {
  const [modules, setModules] = useState<ModuleView[]>([])
  const [machine, setMachine] = useState<MachineInfo | null>(null)

  useEffect(() => {
    void invoke('modules:list').then(setModules)
    void invoke('machine:info').then(setMachine)
    return onEvent('modules:changed', (view) => setModules((list) => upsert(list, view)))
  }, [])

  const apply = useCallback((view: ModuleView) => setModules((list) => upsert(list, view)), [])

  return {
    modules,
    machine,
    install: (id: string) => void invoke('modules:install', { id }).then(apply),
    repair: (id: string) => void invoke('modules:repair', { id }).then(apply),
    /** Deletes the module's files; rejects when it is built in or a job runs. */
    remove: (id: string) => invoke('modules:remove', { id }).then(apply),
    cancel: (id: string) => void invoke('modules:cancel', { id }),
    recheckAll: () => void invoke('modules:recheckAll').then(setModules),
    installRequired: async () => {
      for (const m of modules)
        if (m.required && m.state === 'missing')
          apply(await invoke('modules:install', { id: m.id }))
    },
  }
}

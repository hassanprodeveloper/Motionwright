import { useCallback, useEffect, useState } from 'react'
import type { MachineInfo, ModuleView } from '@shared/modules'
import { invoke, onEvent } from './ipc'
import { errorMessage } from './screen-state'

/** Speech models are managed in Settings > Voice, so the tool lists never show them (spec 057). */
const listed = (m: ModuleView): boolean => m.capability !== 'dictation-model'

const upsert = (list: ModuleView[], next: ModuleView): ModuleView[] =>
  !listed(next)
    ? list
    : list.some((m) => m.id === next.id)
      ? list.map((m) => (m.id === next.id ? next : m))
      : [...list, next]

export function useModules() {
  const [modules, setModules] = useState<ModuleView[]>([])
  const [machine, setMachine] = useState<MachineInfo | null>(null)
  const [isLoaded, setLoaded] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      setModules((await invoke('modules:list')).filter(listed))
      setMachine(await invoke('machine:info'))
      setError(null)
      setLoaded(true)
    } catch (e) {
      setError(errorMessage(e))
    }
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load()
    return onEvent('modules:changed', (view) => setModules((list) => upsert(list, view)))
  }, [load])

  const apply = useCallback((view: ModuleView) => setModules((list) => upsert(list, view)), [])

  return {
    modules,
    machine,
    isLoaded,
    error,
    retry: load,
    install: (id: string) => void invoke('modules:install', { id }).then(apply),
    repair: (id: string) => void invoke('modules:repair', { id }).then(apply),
    /** Deletes the module's files; rejects when it is built in or a job runs. */
    remove: (id: string) => invoke('modules:remove', { id }).then(apply),
    cancel: (id: string) => void invoke('modules:cancel', { id }),
    recheckAll: () =>
      void invoke('modules:recheckAll').then((all) => setModules(all.filter(listed))),
    installRequired: async () => {
      for (const m of modules)
        if (m.required && m.state === 'missing')
          apply(await invoke('modules:install', { id: m.id }))
    },
  }
}

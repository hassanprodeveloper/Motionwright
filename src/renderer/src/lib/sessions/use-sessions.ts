import { useEffect, useReducer, useState } from 'react'
import type { UserMessage } from '@shared/chat-blocks'
import type { SessionSummary } from '@shared/sessions'
import { invoke, onEvent } from '../ipc'
import { errorMessage } from '../screen-state'
import { shouldMarkRead } from './sidebar'
import { chooseTabToClose, tabStripReducer, type TabStripState } from './tab-strip'

const INITIAL: TabStripState = { tabs: { open: [], active: null }, limitPrompt: null }

/** True while the app window has focus (AC-43). */
function useWindowFocus(): boolean {
  const [isFocused, setIsFocused] = useState(() => document.hasFocus())
  useEffect(() => {
    const on = (): void => setIsFocused(true)
    const off = (): void => setIsFocused(false)
    window.addEventListener('focus', on)
    window.addEventListener('blur', off)
    return () => {
      window.removeEventListener('focus', on)
      window.removeEventListener('blur', off)
    }
  }, [])
  return isFocused
}

/**
 * Sessions, the sidebar and the tab strip (spec 050): `sessions:list` + `sessions:tabs`, kept live by
 * `sessions:changed`; marks the active session read while the window has focus (AC-43).
 */
export function useSessions() {
  const [sessions, setSessions] = useState<SessionSummary[]>([])
  const [strip, dispatch] = useReducer(tabStripReducer, INITIAL)
  const [error, setError] = useState<string | null>(null)
  const isFocused = useWindowFocus()

  useEffect(() => {
    const fail = (e: unknown): void => setError(errorMessage(e))
    const refreshTabs = (): void =>
      void invoke('sessions:tabs').then((tabs) => dispatch({ type: 'tabs', tabs }), fail)
    invoke('sessions:list').then(setSessions, fail)
    refreshTabs()
    return onEvent('sessions:changed', (p) => {
      setSessions(p.sessions)
      refreshTabs()
    })
  }, [])

  const active = sessions.find((s) => s.id === strip.tabs.active)
  useEffect(() => {
    if (active && shouldMarkRead({ activeId: strip.tabs.active, isFocused, session: active }))
      void invoke('sessions:markRead', { id: active.id }).catch(() => undefined)
  }, [active, strip.tabs.active, isFocused])

  const run = async <T>(work: () => Promise<T>): Promise<T | undefined> => {
    setError(null)
    try {
      return await work()
    } catch (e) {
      setError(errorMessage(e))
      return undefined
    }
  }

  return {
    sessions,
    strip,
    error,
    clearError: () => setError(null),
    create: (input: { message?: UserMessage }) =>
      run(async () => {
        const message = input.message?.kind === 'text' ? input.message : undefined
        const res = await invoke('sessions:create', message ? { message } : {})
        dispatch({ type: 'result', result: res.tabs })
        return res.session
      }),
    open: (id: string) =>
      run(async () =>
        dispatch({ type: 'result', result: await invoke('sessions:openTab', { id }) }),
      ),
    chooseClose: (closeId: string) =>
      run(async () => {
        const input = chooseTabToClose(strip, closeId)
        if (input) dispatch({ type: 'result', result: await invoke('sessions:openTab', input) })
      }),
    dismissLimit: () => dispatch({ type: 'dismiss-limit' }),
    close: (id: string) =>
      run(async () => dispatch({ type: 'tabs', tabs: await invoke('sessions:closeTab', { id }) })),
    activate: (id: string) =>
      run(async () =>
        dispatch({ type: 'tabs', tabs: await invoke('sessions:activateTab', { id }) }),
      ),
    reorder: (open: string[]) =>
      run(async () =>
        dispatch({ type: 'tabs', tabs: await invoke('sessions:reorderTabs', { open }) }),
      ),
    rename: (id: string, title: string) => run(() => invoke('sessions:rename', { id, title })),
    remove: (id: string) => run(() => invoke('sessions:delete', { id })),
  }
}

export type SessionsHook = ReturnType<typeof useSessions>

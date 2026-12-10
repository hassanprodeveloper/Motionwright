import { useCallback, useEffect, useState } from 'react'
import type { DraftView, SessionEdit } from '@shared/brand-session'
import { shouldReload } from './brand-session-view'
import { invoke, onEvent } from './ipc'
import { rasterizeLogo } from './rasterize-logo'

/** One brand kit session: the draft panel's data and its actions. Reloads when the chat changes. */
export function useBrandSession(id: string, onDone: () => void) {
  const [view, setView] = useState<DraftView | null>(null)
  const [error, setError] = useState<string | undefined>()

  useEffect(() => {
    let isCurrent = true
    const load = (): void =>
      void invoke('brandsession:draft', { id }).then(
        (v) => {
          if (isCurrent) setView(v)
        },
        () => undefined,
      )
    load()
    const off = onEvent('chat:event', (event) => {
      if (shouldReload(event, id)) load()
    })
    return () => {
      isCurrent = false
      off()
    }
  }, [id])

  const run = useCallback(async (work: () => Promise<DraftView | void>) => {
    setError(undefined)
    try {
      const next = await work()
      if (next) setView(next)
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message.replace(/^Error invoking remote method '[^']+': (Error: )?/, '')
          : 'Something went wrong.',
      )
    }
  }, [])

  return {
    view,
    error,
    edit: (patch: SessionEdit) => run(() => invoke('brandsession:edit', { id, patch })),
    pick: (candidateId: string | null) =>
      run(() => invoke('brandsession:pickCandidate', { id, candidateId })),
    /** Asks main to open the file dialog, then sends back the logo drawn as PNG for the colour reading. */
    uploadLogo: () =>
      run(async () => {
        const up = await invoke('brandsession:uploadLogo', { id })
        if (!up) return
        const png = await rasterizeLogo(up.dataUrl)
        return invoke('brandsession:submitRaster', { id, candidateId: up.candidateId, png })
      }),
    /** Back to the list: a draft that became a kit is closed, an unfinished one stays as a draft. */
    leave: () =>
      run(async () => {
        await invoke('brandsession:leave', { id })
        onDone()
      }),
    discard: () =>
      run(async () => {
        await invoke('brandsession:discard', { id })
        onDone()
      }),
  }
}

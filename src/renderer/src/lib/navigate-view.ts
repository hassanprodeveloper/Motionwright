import { useEffect, useRef } from 'react'
import type { NavigatePage, UiNavigate } from '@shared/ipc/harness/contract-app-control'
import { onEvent } from './ipc'
import type { Page } from './nav-view'

/** Where the shell goes for a `ui:navigate` event: a page, or a chat. */
export type Destination = { kind: 'page'; page: Page } | { kind: 'chat'; id: string }

/** Pages without their own screen yet land on the closest one (memory is spec 055, queue is the bottom bar). */
const PAGE: Record<NavigatePage, Page> = {
  home: 'home',
  gallery: 'gallery',
  collections: 'collections',
  library: 'library',
  brand: 'brand',
  'brand-kits': 'brand',
  storage: 'storage',
  activity: 'activity',
  settings: 'settings',
  setup: 'setup',
  memory: 'settings',
  queue: 'activity',
}

export function destinationOf(target: UiNavigate): Destination {
  switch (target.to) {
    case 'page':
      return { kind: 'page', page: PAGE[target.page] }
    case 'output':
      return { kind: 'page', page: 'gallery' }
    case 'element':
      return { kind: 'page', page: 'library' }
    case 'job':
      return { kind: 'page', page: 'activity' }
    case 'session':
      return { kind: 'chat', id: target.id }
  }
}

/** Follows `ui:navigate` pushed by main when the agent calls `app_navigate` (spec 056 AC-4). */
export function useUiNavigate(go: (destination: Destination) => void): void {
  const latest = useRef(go)
  useEffect(() => {
    latest.current = go
  })
  useEffect(() => onEvent('ui:navigate', (target) => latest.current(destinationOf(target))), [])
}

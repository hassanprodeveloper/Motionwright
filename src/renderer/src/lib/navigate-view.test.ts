import { describe, expect, it } from 'vitest'
import { NavigatePage } from '@shared/ipc/harness/contract-app-control'
import { destinationOf } from './navigate-view'

const id = '11111111-1111-4111-8111-111111111111'

describe('ui:navigate (spec 056 AC-4)', () => {
  it('opens pages, and things land on the page that shows them', () => {
    expect(destinationOf({ to: 'page', page: 'storage' })).toEqual({
      kind: 'page',
      page: 'storage',
    })
    expect(destinationOf({ to: 'output', outputId: id })).toEqual({ kind: 'page', page: 'gallery' })
    expect(destinationOf({ to: 'element', id: 'e1' })).toEqual({ kind: 'page', page: 'library' })
    expect(destinationOf({ to: 'job', id })).toEqual({ kind: 'page', page: 'activity' })
    expect(destinationOf({ to: 'session', id })).toEqual({ kind: 'chat', id })
  })

  it('every page the agent may name has a screen', () => {
    for (const page of NavigatePage.options)
      expect(destinationOf({ to: 'page', page }).kind).toBe('page')
  })
})

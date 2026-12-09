import { describe, expect, it } from 'vitest'
import type { ModuleView } from '@shared/modules'
import { NEW_LABEL, NAV_FOOTER, NAV_GROUPS, allNavItems, moduleHealthNote } from './nav-view'

const mod = (state: ModuleView['state'], required = true): ModuleView =>
  ({ id: 'm', state, required }) as ModuleView

describe('nav config', () => {
  it('keeps every page reachable exactly once', () => {
    const ids = allNavItems().map((i) => i.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids).toEqual(
      expect.arrayContaining([
        'home',
        'gallery',
        'collections',
        'library',
        'brand',
        'storage',
        'activity',
        'setup',
        'settings',
      ]),
    )
  })
  it('has a New with Agent action that is not a page', () => {
    expect(NEW_LABEL).toBe('New with Agent')
    expect(allNavItems().map((i) => i.label)).not.toContain(NEW_LABEL)
  })
  it('puts Activity, Setup and Settings in the footer group', () => {
    expect(NAV_FOOTER.map((i) => i.id)).toEqual(['activity', 'setup', 'settings'])
    expect(NAV_GROUPS.map((g) => g.title)).toEqual(['Create', 'Assets'])
  })
})

describe('moduleHealthNote', () => {
  it('says all good when required modules are ready', () => {
    expect(moduleHealthNote([mod('ready'), mod('missing', false)])).toEqual({
      status: 'success',
      label: 'Tools ready',
    })
  })
  it('flags required modules that need attention', () => {
    expect(moduleHealthNote([mod('ready'), mod('missing')])).toEqual({
      status: 'warning',
      label: '1 tool needs setup',
    })
    expect(moduleHealthNote([mod('broken'), mod('broken')]).label).toBe('2 tools need setup')
  })
  it('shows progress while installing and stays quiet with no data', () => {
    expect(moduleHealthNote([mod('downloading')]).status).toBe('accent')
    expect(moduleHealthNote([])).toEqual({ status: 'neutral', label: 'Checking tools' })
  })
})

import { describe, expect, it } from 'vitest'
import type { ModuleView } from '@shared/modules'
import { voicePackView } from './voice-pack-view'

const base: ModuleView = {
  id: 'voice-pack',
  name: 'Voice pack',
  purpose: '70 playable sample voices',
  version: '1.0.0',
  license: 'Unconfirmed: sample provenance pending owner',
  required: false,
  sizeBytes: 17_980_049,
  state: 'missing',
}
const view = (m: Partial<ModuleView> = {}, o: Partial<Parameters<typeof voicePackView>[1]> = {}) =>
  voicePackView({ ...base, ...m }, { skipped: false, ...o })
const labels = (v: ReturnType<typeof voicePackView>) => v.actions.map((a) => a.label)

describe('voicePackView', () => {
  it('missing: prominent, with download, import and skip, size and licence from the manifest', () => {
    const v = view()
    expect(v.kind).toBe('missing')
    expect(v.isProminent).toBe(true)
    expect(labels(v)).toEqual([
      'Download voice pack',
      'Import from a file',
      'Skip, I will use my own voices',
    ])
    expect(v.facts).toContainEqual({ label: 'Size', value: '17 MB' })
    expect(v.facts).toContainEqual({ label: 'Licence', value: base.license })
    expect(v.copy).toMatch(/optional/i)
    expect(v.copy).toMatch(/after (you )?install/i)
    expect(v.copy).toMatch(/own voices later/i)
  })

  it('says the sample rights are unconfirmed when the licence says so', () => {
    expect(view().rightsNote).toMatch(/not confirmed/i)
    expect(view({ license: 'CC-BY-4.0' }).rightsNote).toBeUndefined()
  })

  it('downloading: progress and only Cancel', () => {
    const v = view({ state: 'downloading', progress: { doneBytes: 50, totalBytes: 200 } })
    expect(v.kind).toBe('downloading')
    expect(v.percent).toBe(25)
    expect(labels(v)).toEqual(['Cancel'])
    expect(v.isProminent).toBe(false)
  })

  it('installing (unpacking): no percent, no actions', () => {
    const v = view({ state: 'installing' })
    expect(v.kind).toBe('downloading')
    expect(v.percent).toBeUndefined()
    expect(labels(v)).toEqual([])
  })

  it('installed: ready, not prominent, can only be reached from Storage to remove', () => {
    const v = view({ state: 'ready' })
    expect(v.kind).toBe('installed')
    expect(v.isProminent).toBe(false)
    expect(labels(v)).toEqual([])
  })

  it('failed download: shows the error, offers Retry first', () => {
    const v = view({ error: 'Network lost' })
    expect(v.kind).toBe('failed')
    expect(v.error).toBe('Network lost')
    expect(labels(v)).toEqual(['Try again', 'Import from a file', 'Skip, I will use my own voices'])
    expect(v.isProminent).toBe(true)
  })

  it('broken install is a failure too (repair via Try again)', () => {
    const v = view({ state: 'broken', error: 'details.md missing' })
    expect(v.kind).toBe('failed')
    expect(labels(v)[0]).toBe('Try again')
  })

  it('an import error also counts as failed', () => {
    const v = view({}, { importError: 'This is not a valid voice pack: it has no voice samples.' })
    expect(v.kind).toBe('failed')
    expect(v.error).toMatch(/not a valid voice pack/)
  })

  it('skipped: compact, download and import stay reachable, no skip button', () => {
    const v = view({}, { skipped: true })
    expect(v.kind).toBe('skipped')
    expect(v.isProminent).toBe(false)
    expect(labels(v)).toEqual(['Download voice pack', 'Import from a file'])
    expect(v.copy).toMatch(/your own voices/i)
  })

  it('skipping does not hide an installed or running pack', () => {
    expect(view({ state: 'ready' }, { skipped: true }).kind).toBe('installed')
    expect(view({ state: 'downloading' }, { skipped: true }).kind).toBe('downloading')
  })

  it('import in progress disables nothing in the view but reports busy', () => {
    expect(view({}, { isImporting: true }).isImporting).toBe(true)
  })

  it('unavailable machine: no download button', () => {
    expect(labels(view({ state: 'unavailable' }))).toEqual([
      'Import from a file',
      'Skip, I will use my own voices',
    ])
  })
})

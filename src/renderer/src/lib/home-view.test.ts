import { describe, expect, it } from 'vitest'
import type { ClaudeStatus } from '@shared/claude'
import type { ModuleView } from '@shared/modules'
import type { StorageUsage } from '@shared/storage'
import { attentionItems, collectionSubtitle, startTiles, storageKpi } from './home-view'

const mod = (over: Partial<ModuleView>): ModuleView => ({
  id: 'voice',
  name: 'Voice module',
  purpose: '',
  version: '1.0.0',
  license: 'MIT',
  required: false,
  sizeBytes: 310 * 1024 ** 2,
  state: 'ready',
  ...over,
})
const ready: ClaudeStatus = { state: 'ready', version: '2', path: '/x', checkedAt: 'n' }

describe('startTiles', () => {
  it('has the four groups with real destination names as detail', () => {
    const tiles = startTiles()
    expect(tiles.map((t) => t.title)).toEqual(['Video', 'Image or poster', 'Carousel', 'PDF post'])
    expect(tiles.map((t) => t.kind)).toEqual(['video', 'image', 'slider', 'pdf'])
    for (const t of tiles) expect(t.detail.length).toBeGreaterThan(0)
  })
})

describe('storageKpi', () => {
  it('shows what the app uses and its share of the disk it is on', () => {
    const usage = {
      categories: {
        outputs: 1024 ** 3,
        history: 0,
        working: 0,
        libraries: 0,
        trash: 0,
        modules: 0,
        other: 0,
      },
      modules: [],
      generations: [],
      freeBytes: 3 * 1024 ** 3,
      unreadable: 0,
    } satisfies StorageUsage
    expect(storageKpi(usage)).toEqual({ value: '1.0 GB', percent: 25 })
  })
})

describe('attentionItems', () => {
  it('is empty when everything is healthy', () => {
    expect(attentionItems(ready, [mod({})])).toEqual([])
  })
  it('lists an optional module that is not installed, with its size', () => {
    expect(attentionItems(ready, [mod({ state: 'missing' })])).toEqual([
      {
        id: 'voice',
        label: 'Voice module not installed',
        tone: 'warning',
        action: { label: 'Install (310 MB)', kind: 'install', moduleId: 'voice' },
      },
    ])
  })
  it('offers repair for a broken module', () => {
    const [item] = attentionItems(ready, [mod({ state: 'broken' })])
    expect(item?.action).toEqual({ label: 'Repair', kind: 'repair', moduleId: 'voice' })
    expect(item?.tone).toBe('error')
  })
  it('ignores modules that are not available on this machine', () => {
    expect(attentionItems(ready, [mod({ state: 'unavailable' })])).toEqual([])
  })
  it('keeps a module that is installing in the list, without a button', () => {
    expect(attentionItems(ready, [mod({ state: 'downloading' })])).toEqual([
      { id: 'voice', label: 'Voice module is being installed', tone: 'warning', isBusy: true },
    ])
  })
  it('lists Claude when it is not ready and links to its status', () => {
    const [item] = attentionItems({ state: 'not-installed', checkedAt: 'n' }, [])
    expect(item).toMatchObject({ id: 'claude', label: 'Claude not installed', tone: 'error' })
    expect(item?.action).toEqual({ label: 'Open Claude status', kind: 'claude' })
  })
  it('does not list Claude while it is still being checked', () => {
    expect(attentionItems(null, [])).toEqual([])
  })
})

describe('collectionSubtitle', () => {
  it('joins destination, item count and kit', () => {
    expect(
      collectionSubtitle({
        destinationLabel: 'YouTube Short',
        itemCount: 12,
        brandKitName: 'Acme',
      }),
    ).toBe('YouTube Short · 12 items · Kit: Acme')
    expect(
      collectionSubtitle({ destinationLabel: 'YouTube', itemCount: 1, brandKitName: null }),
    ).toBe('YouTube · 1 item')
  })
})

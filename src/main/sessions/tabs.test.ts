import { describe, expect, it } from 'vitest'
import { MAX_TABS } from '@shared/sessions'
import { activateTab, closeTab, openTab, pruneTabs, reorderTabs } from './tabs'
import { SessionErrors } from './types'

const ids = (n: number): string[] => Array.from({ length: n }, () => crypto.randomUUID())

describe('AC-10 open a tab', () => {
  it('AC-10 adds at the end and activates', () => {
    const [a, b] = ids(2) as [string, string]
    expect(openTab({ open: [a], active: a }, b)).toEqual({
      kind: 'ok',
      tabs: { open: [a, b], active: b },
    })
  })
  it('AC-10 an open tab is only activated, never duplicated', () => {
    const [a, b] = ids(2) as [string, string]
    expect(openTab({ open: [a, b], active: b }, a)).toEqual({
      kind: 'ok',
      tabs: { open: [a, b], active: a },
    })
  })
})

describe('AC-11 tab limit', () => {
  it('AC-11 a 9th tab returns tab-limit with the tabs unchanged', () => {
    const open = ids(MAX_TABS)
    const tabs = { open, active: open[0] ?? null }
    const extra = crypto.randomUUID()
    expect(openTab(tabs, extra)).toEqual({ kind: 'tab-limit', tabs, requested: extra })
  })
  it('AC-11 with closeId the chosen tab closes and the new one opens active', () => {
    const open = ids(MAX_TABS)
    const extra = crypto.randomUUID()
    const res = openTab({ open, active: open[0] ?? null }, extra, open[3])
    expect(res.kind).toBe('ok')
    expect(res.tabs.open).toEqual([...open.filter((_, i) => i !== 3), extra])
    expect(res.tabs.active).toBe(extra)
  })
})

describe('AC-11 closeId must be open', () => {
  it('AC-11 a closeId that is not open is refused', () => {
    const open = ids(MAX_TABS)
    expect(() =>
      openTab({ open, active: open[0] ?? null }, crypto.randomUUID(), crypto.randomUUID()),
    ).toThrow(SessionErrors.tabNotOpen)
  })
})

describe('AC-12 close a tab', () => {
  const [a, b, c] = ids(3) as [string, string, string]
  it('AC-12 closing the active tab activates the right neighbour', () => {
    expect(closeTab({ open: [a, b, c], active: b }, b)).toEqual({ open: [a, c], active: c })
  })
  it('AC-12 else the left one, else null', () => {
    expect(closeTab({ open: [a, b], active: b }, b)).toEqual({ open: [a], active: a })
    expect(closeTab({ open: [a], active: a }, a)).toEqual({ open: [], active: null })
  })
  it('AC-12 closing an inactive tab keeps the active one', () => {
    expect(closeTab({ open: [a, b, c], active: c }, a)).toEqual({ open: [b, c], active: c })
  })
})

describe('AC-13 reorder', () => {
  const [a, b, c] = ids(3) as [string, string, string]
  it('AC-13 accepts a permutation', () => {
    expect(reorderTabs({ open: [a, b, c], active: a }, [c, a, b])).toEqual({
      open: [c, a, b],
      active: a,
    })
  })
  it('AC-13 refuses missing, extra or repeated ids', () => {
    const t = { open: [a, b, c], active: a }
    expect(() => reorderTabs(t, [a, b])).toThrow(SessionErrors.badOrder)
    expect(() => reorderTabs(t, [a, b, b])).toThrow(SessionErrors.badOrder)
    expect(() => reorderTabs(t, [a, b, crypto.randomUUID()])).toThrow(SessionErrors.badOrder)
  })
})

describe('AC-14 activate (pure part)', () => {
  it('AC-14 activates an open tab and refuses one that is not open', () => {
    const [a, b] = ids(2) as [string, string]
    expect(activateTab({ open: [a, b], active: a }, b)).toEqual({ open: [a, b], active: b })
    expect(() => activateTab({ open: [a], active: a }, b)).toThrow(SessionErrors.tabNotOpen)
  })
})

describe('AC-18 prune', () => {
  it('AC-18 drops tabs of deleted sessions and falls back like close', () => {
    const [a, b, c] = ids(3) as [string, string, string]
    expect(pruneTabs({ open: [a, b, c], active: b }, new Set([a, c]))).toEqual({
      open: [a, c],
      active: c,
    })
  })
})

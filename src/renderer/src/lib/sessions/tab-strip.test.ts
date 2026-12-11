import { describe, expect, it } from 'vitest'
import { MAX_TABS, type SessionSummary } from '@shared/sessions'
import { statusView } from './status-view'
import { chooseTabToClose, tabItems, tabStripReducer, type TabStripState } from './tab-strip'

const ids = (n: number): string[] => Array.from({ length: n }, () => crypto.randomUUID())
const summary = (id: string, title: string): SessionSummary => ({
  id,
  title,
  status: 'working',
  unread: false,
  updatedAt: '2026-12-11T10:00:00.000Z',
})

describe('AC-35 tab strip state machine', () => {
  const open = ids(MAX_TABS)
  const full: TabStripState = { tabs: { open, active: open[0] ?? null }, limitPrompt: null }
  const extra = crypto.randomUUID()
  it('AC-35 a tab-limit result keeps the tabs and opens the prompt', () => {
    const next = tabStripReducer(full, {
      type: 'result',
      result: { kind: 'tab-limit', tabs: full.tabs, requested: extra },
    })
    expect(next).toEqual({ tabs: full.tabs, limitPrompt: { requested: extra } })
  })
  it('AC-35 choosing a tab gives the openTab input; none without a prompt', () => {
    const prompting = { ...full, limitPrompt: { requested: extra } }
    expect(chooseTabToClose(prompting, open[2] ?? '')).toEqual({ id: extra, closeId: open[2] })
    expect(chooseTabToClose(full, open[2] ?? '')).toBeNull()
  })
  it('AC-35 an ok result or new tabs replace the tabs and close the prompt; dismiss closes it', () => {
    const prompting = { ...full, limitPrompt: { requested: extra } }
    const tabs = { open: [extra], active: extra }
    expect(tabStripReducer(prompting, { type: 'result', result: { kind: 'ok', tabs } })).toEqual({
      tabs,
      limitPrompt: null,
    })
    expect(tabStripReducer(prompting, { type: 'tabs', tabs })).toEqual({ tabs, limitPrompt: null })
    expect(tabStripReducer(prompting, { type: 'dismiss-limit' })).toEqual(full)
  })
})

describe('AC-36 tab items', () => {
  it('AC-36 one item per open tab in tab order; unknown summaries show Loading…', () => {
    const [a, b, c] = ids(3) as [string, string, string]
    const items = tabItems({ open: [b, a, c], active: a }, [summary(a, 'A'), summary(b, 'B')])
    expect(items.map((i) => [i.title, i.isActive])).toEqual([
      ['B', false],
      ['A', true],
      ['Loading…', false],
    ])
    expect(items[0]?.status).toEqual(statusView('working'))
    expect(items[2]?.status).toEqual(statusView('idle'))
  })
})

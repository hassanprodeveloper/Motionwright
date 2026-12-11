import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { SessionSummary } from '@shared/sessions'
import type { SidebarRow } from '../../lib/sessions/sidebar'
import type { TabItem } from '../../lib/sessions/tab-strip'
import { BottomBar } from './BottomBar'
import { HarnessShell } from './HarnessShell'
import { HomeLanding } from './HomeLanding'
import { SessionDeleteDialog } from './SessionDeleteDialog'
import { SessionRenameDialog } from './SessionRenameDialog'
import { SessionSidebar } from './SessionSidebar'
import { SessionTabs } from './SessionTabs'
import { TabLimitDialog } from './TabLimitDialog'

const noop = (): void => {}
const dot = { label: 'Needs you', variant: 'warning' as const, isPulsing: false }
const row = (title: string, over: Partial<SidebarRow> = {}): SidebarRow => ({
  id: crypto.randomUUID(),
  title,
  status: dot,
  unread: false,
  isOpen: false,
  isActive: false,
  ...over,
})
const tab = (title: string, isActive = false): TabItem => ({
  id: crypto.randomUUID(),
  title,
  status: dot,
  unread: false,
  isActive,
})

describe('AC-33 session sidebar', () => {
  it('AC-33 shows New chat, each title with its status, unread marker and row actions', () => {
    const a = row('Launch video', { unread: true, isActive: true })
    const html = renderToStaticMarkup(
      <SessionSidebar
        rows={[a, row('Logo')]}
        onNew={noop}
        onOpen={noop}
        onRename={noop}
        onDelete={noop}
      />,
    )
    for (const t of ['New chat', 'Launch video', 'Logo', 'Needs you', 'Unread', 'Rename', 'Delete'])
      expect(html).toContain(t)
    expect(html).toContain(`data-session-id="${a.id}"`)
  })
})

describe('AC-34 rename and delete dialogs', () => {
  it('AC-34 rename shows the current title', () => {
    const html = renderToStaticMarkup(
      <SessionRenameDialog isOpen title="Logo" onSave={noop} onClose={noop} />,
    )
    expect(html).toContain('Logo')
    expect(html).toContain('Save')
  })
  it('AC-34 delete warns that a working session is stopped first', () => {
    const idle = renderToStaticMarkup(
      <SessionDeleteDialog isOpen title="Logo" isWorking={false} onConfirm={noop} onClose={noop} />,
    )
    expect(idle).toContain('Delete “Logo”?')
    expect(idle).not.toContain('stopped first')
    const busy = renderToStaticMarkup(
      <SessionDeleteDialog isOpen title="Logo" isWorking onConfirm={noop} onClose={noop} />,
    )
    expect(busy).toContain('The agent and its jobs in this chat are stopped first.')
  })
})

describe('AC-36 tabs and the tab-limit prompt', () => {
  it('AC-36 a tab per session, the active one selected, close buttons and New chat', () => {
    const html = renderToStaticMarkup(
      <SessionTabs
        items={[tab('A'), tab('B', true)]}
        onActivate={noop}
        onClose={noop}
        onReorder={noop}
        onNew={noop}
      />,
    )
    expect(html).toContain('Close A')
    expect(html).toContain('Close B')
    expect(html).toContain('aria-selected="true"')
    expect(html).toContain('New chat')
  })
  it('AC-36 the limit dialog lists every open tab', () => {
    const html = renderToStaticMarkup(
      <TabLimitDialog isOpen items={[tab('A'), tab('B')]} onChoose={noop} onCancel={noop} />,
    )
    for (const t of ['Close a tab to open this chat', 'A', 'B', 'Cancel']) expect(html).toContain(t)
  })
})

describe('AC-41 Home landing', () => {
  const recent: SessionSummary[] = [
    {
      id: crypto.randomUUID(),
      title: 'Brand kit',
      status: 'done',
      unread: true,
      updatedAt: '2026-12-11T10:00:00.000Z',
    },
  ]
  it('AC-41 shows the prompt box heading and recent sessions', () => {
    const html = renderToStaticMarkup(
      <HomeLanding recent={recent} onStart={noop} onOpen={noop} elements={[]} />,
    )
    for (const t of ['What do you want to make?', 'Recent', 'Brand kit']) expect(html).toContain(t)
  })
  it('AC-41 no Recent list without sessions', () => {
    expect(
      renderToStaticMarkup(<HomeLanding recent={[]} onStart={noop} onOpen={noop} elements={[]} />),
    ).not.toContain('Recent')
  })
})

describe('AC-42 bottom bar and shell', () => {
  it('AC-42 the bottom bar hosts the queue slot and module health', () => {
    const html = renderToStaticMarkup(
      <BottomBar
        queue={<button>Queue 2</button>}
        onOpenSession={noop}
        health={{ status: 'success', label: 'Tools ready' }}
        onOpenSetup={noop}
      />,
    )
    expect(html).toContain('Queue 2')
    expect(html).toContain('Tools ready')
  })
  it('AC-42 the shell places sidebar, tabs, page and bottom bar', () => {
    const html = renderToStaticMarkup(
      <HarnessShell
        sidebar={<nav>SIDE</nav>}
        tabs={<div>TABS</div>}
        bottomBar={<footer>BAR</footer>}
      >
        <main>PAGE</main>
      </HarnessShell>,
    )
    const order = ['SIDE', 'TABS', 'PAGE', 'BAR'].map((t) => html.indexOf(t))
    expect(order.every((i) => i >= 0)).toBe(true)
    expect(html.indexOf('TABS')).toBeLessThan(html.indexOf('PAGE'))
  })
})

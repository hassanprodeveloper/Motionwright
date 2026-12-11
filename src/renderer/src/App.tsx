import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { Banner } from '@astryxdesign/core/Banner'
import { BottomBar } from './components/shell/BottomBar'
import { HarnessShell } from './components/shell/HarnessShell'
import { HomeLanding } from './components/shell/HomeLanding'
import { SessionChat } from './components/shell/SessionChat'
import { SessionSidebar } from './components/shell/SessionSidebar'
import { SessionTabs } from './components/shell/SessionTabs'
import { ShellDialogs, type SessionDialog } from './components/shell/ShellDialogs'
import { ShellNav, ShellPage } from './components/shell/ShellNav'
import { ReadinessScreen } from './components/ReadinessScreen'
import { SettingsDialog } from './components/settings/SettingsDialog'
import { useElements } from './lib/chat/use-elements'
import { moduleHealthNote, type Page } from './lib/nav-view'
import { useUiNavigate } from './lib/navigate-view'
import { OpenSetupProvider } from './lib/open-setup'
import { recentSessions, sidebarRows } from './lib/sessions/sidebar'
import { tabItems } from './lib/sessions/tab-strip'
import { useEngine } from './lib/sessions/use-engine'
import { useSessions } from './lib/sessions/use-sessions'
import { useModules } from './lib/use-modules'
import { onSettingsPanelRequest } from './lib/settings-request'
import type { SettingsPanelId } from './lib/settings-view'

/** What fills the content area: the active tab's chat, Home, or a page from the nav. */
type View = { kind: 'chat' } | { kind: 'home' } | { kind: 'page'; page: Page }

/**
 * The harness shell (spec 050 P1-20): readiness gate on `engine:*`, then sidebar of sessions, tab
 * strip, the active chat / Home / a page, and the bottom bar with W3's queue.
 */
export function App(): ReactNode {
  const engine = useEngine()
  const { modules } = useModules()
  const sessions = useSessions()
  const elements = useElements()
  const [showShell, setShowShell] = useState(false)
  const [view, setView] = useState<View>({ kind: 'home' })
  const [isSettings, setIsSettings] = useState(false)
  const [dialog, setDialog] = useState<SessionDialog>(null)
  // A request (a mic tap asking for Settings > Voice) remounts the dialog on that panel.
  const [settingsTarget, setSettingsTarget] = useState<{ panel: SettingsPanelId; n: number }>()
  useEffect(
    () =>
      onSettingsPanelRequest((panel) => {
        setSettingsTarget((t) => ({ panel, n: (t?.n ?? 0) + 1 }))
        setIsSettings(true)
      }),
    [],
  )
  useUiNavigate((to) => {
    if (to.kind === 'chat') {
      setView({ kind: 'chat' })
      void sessions.open(to.id)
    } else if (to.page === 'settings') setIsSettings(true)
    else setView(to.page === 'home' ? { kind: 'home' } : { kind: 'page', page: to.page })
  })

  if (!showShell) return <ReadinessScreen engine={engine} onContinue={() => setShowShell(true)} />

  const { strip } = sessions
  const activeId = strip.tabs.active
  const active = sessions.sessions.find((s) => s.id === activeId)
  const showChat = view.kind === 'chat' && activeId !== null
  const go = (page: Page): void => {
    if (page === 'settings') setIsSettings(true)
    else setView(page === 'home' ? { kind: 'home' } : { kind: 'page', page })
  }
  const openChat = (id: string): void => {
    setView({ kind: 'chat' })
    void sessions.open(id)
  }
  const tabs = strip.tabs.open.length > 0 && (
    <SessionTabs
      items={tabItems(strip.tabs, sessions.sessions).map((i) => ({
        ...i,
        isActive: showChat && i.isActive,
      }))}
      onActivate={(id) => {
        setView({ kind: 'chat' })
        void sessions.activate(id)
      }}
      onClose={(id) => void sessions.close(id)}
      onReorder={(open) => void sessions.reorder(open)}
      onNew={() => setView({ kind: 'home' })}
    />
  )
  return (
    <OpenSetupProvider value={() => go('setup')}>
      <div className="mw-frame">
        <HarnessShell
          sidebar={
            <SessionSidebar
              rows={sidebarRows(
                sessions.sessions,
                showChat ? strip.tabs : { ...strip.tabs, active: null },
              )}
              onNew={() => setView({ kind: 'home' })}
              onOpen={openChat}
              onRename={(id) => setDialog({ kind: 'rename', id })}
              onDelete={(id) => setDialog({ kind: 'delete', id })}
              nav={<ShellNav page={view.kind === 'page' ? view.page : null} onGo={go} />}
            />
          }
          tabs={tabs || undefined}
          bottomBar={
            <BottomBar
              onOpenSession={openChat}
              health={moduleHealthNote(modules)}
              onOpenSetup={() => go('setup')}
            />
          }
        >
          {sessions.error && (
            <Banner
              status="error"
              title={sessions.error}
              isDismissable
              onDismiss={sessions.clearError}
            />
          )}
          {showChat && active ? (
            <SessionChat
              key={active.id}
              sessionId={active.id}
              status={active.status}
              elements={elements}
            />
          ) : view.kind === 'page' ? (
            <ShellPage
              page={view.page}
              onGo={go}
              onOpenChat={openChat}
              onStartChat={(text) => {
                setView({ kind: 'chat' })
                void sessions.create({ message: { kind: 'text', text } })
              }}
            />
          ) : (
            <HomeLanding
              recent={recentSessions(sessions.sessions)}
              elements={elements}
              onOpen={openChat}
              onStart={(input) => {
                setView({ kind: 'chat' })
                void sessions.create(input)
              }}
            />
          )}
        </HarnessShell>
        <ShellDialogs sessions={sessions} dialog={dialog} onClose={() => setDialog(null)} />
        <SettingsDialog
          key={settingsTarget?.n ?? 0}
          initialPanel={settingsTarget?.panel}
          isOpen={isSettings}
          onClose={() => setIsSettings(false)}
          onGo={go}
          engine={engine}
        />
      </div>
    </OpenSetupProvider>
  )
}

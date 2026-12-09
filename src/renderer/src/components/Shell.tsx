import { useState } from 'react'
import type { ReactNode } from 'react'
import { AppShell } from '@astryxdesign/core/AppShell'
import { Stack } from '@astryxdesign/core/Stack'
import type { ClaudeStatus, ClaudeUsage } from '@shared/claude'
import { ChatPage } from './ChatPage'
import { GalleryPage } from './GalleryPage'
import { HomePage } from './HomePage'
import { LibraryPage } from './LibraryPage'
import { ActivityPage } from './activity/ActivityPage'
import { SettingsDialog } from './settings/SettingsDialog'
import { SetupPage } from './SetupPage'
import { StoragePage } from './StoragePage'
import { BrandPage } from './BrandPage'
import { AppSideNav } from './AppSideNav'
import { allNavItems } from '../lib/nav-view'
import type { Page } from '../lib/nav-view'
import { useModules } from '../lib/use-modules'
import { OpenSetupProvider } from '../lib/open-setup'
import { CollectionsPage } from './CollectionsPage'
import { NewAgentDialog } from './NewAgentDialog'
import { StatusBar } from './StatusBar'
import { PageHeader } from './PageHeader'

export type { Page }

type Props = {
  page: Page
  openId: string | null
  onOpen: (id: string | null) => void
  onNavigate: (page: Page) => void
  status: ClaudeStatus | null
  usage: ClaudeUsage | null
  isCheckingClaude: boolean
  onRefreshClaude: () => void
  onOpenStatus: () => void
}

function Placeholder({ page }: { page: Page }) {
  const label = allNavItems().find((p) => p.id === page)?.label ?? ''
  return (
    <Stack gap={2}>
      <PageHeader title={label} subtitle="Coming soon." />
    </Stack>
  )
}

export function Shell({
  page,
  openId,
  onOpen,
  onNavigate,
  status,
  usage,
  isCheckingClaude,
  onRefreshClaude,
  onOpenStatus,
}: Props): ReactNode {
  const { modules } = useModules()
  // Settings is a dialog over the page the user was on (settings-dialog template, spec 036).
  const [isStarting, setStarting] = useState(false)
  const [behind, setBehind] = useState<Page>('home')
  if (page !== 'settings' && page !== behind) setBehind(page)
  // A brand kit session fills the content area like a chat: its header stays, its columns scroll alone.
  const [isBrandSession, setBrandSession] = useState(false)
  const isSettings = page === 'settings'
  const shown: Page = isSettings ? behind : page
  return (
    <OpenSetupProvider
      value={() => {
        onOpen(null)
        onNavigate('setup')
      }}
    >
      <div className="mw-frame">
        <AppShell
          contentPadding={openId || (shown === 'brand' && isBrandSession) ? 0 : 6}
          sideNav={
            <AppSideNav
              page={page}
              modules={modules}
              onNew={() => setStarting(true)}
              onGo={(next) => {
                if (next !== 'settings') onOpen(null) // Settings opens over the open chat
                onNavigate(next)
              }}
            />
          }
        >
          {openId ? (
            <ChatPage
              id={openId}
              onBack={() => onOpen(null)}
              onNavigate={() => onNavigate('brand')}
            />
          ) : (
            <Stack
              gap={4}
              style={isBrandSession && shown === 'brand' ? { height: '100%' } : undefined}
            >
              {shown === 'home' ? (
                <HomePage
                  onOpen={onOpen}
                  onNavigate={onNavigate}
                  status={status}
                  onOpenStatus={onOpenStatus}
                  onStart={() => setStarting(true)}
                />
              ) : shown === 'gallery' ? (
                <GalleryPage onOpenChat={onOpen} />
              ) : shown === 'collections' ? (
                <CollectionsPage onOpenChat={onOpen} />
              ) : shown === 'library' ? (
                <LibraryPage onInstallPack={() => onNavigate('setup')} />
              ) : shown === 'brand' ? (
                <BrandPage onSessionChange={setBrandSession} />
              ) : shown === 'activity' ? (
                <ActivityPage onOpenChat={onOpen} />
              ) : shown === 'storage' ? (
                <StoragePage />
              ) : shown === 'setup' ? (
                <SetupPage />
              ) : (
                <Placeholder page={shown} />
              )}
            </Stack>
          )}
        </AppShell>
        <NewAgentDialog isOpen={isStarting} onClose={() => setStarting(false)} onOpen={onOpen} />
        <SettingsDialog
          isOpen={isSettings}
          onClose={() => onNavigate(behind)}
          onGo={(next) => {
            onOpen(null)
            onNavigate(next)
          }}
          claude={{
            status,
            usage,
            isBusy: isCheckingClaude,
            onRefresh: onRefreshClaude,
            onOpenSetup: () => {
              onNavigate(behind)
              onOpenStatus()
            },
          }}
        />
        <StatusBar
          status={status}
          usage={usage}
          isBusy={isCheckingClaude}
          onRefresh={onRefreshClaude}
          onOpenStatus={onOpenStatus}
        />
      </div>
    </OpenSetupProvider>
  )
}

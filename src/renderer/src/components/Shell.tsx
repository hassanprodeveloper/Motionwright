import type { ReactNode } from 'react'
import { AppShell } from '@astryxdesign/core/AppShell'
import { Stack } from '@astryxdesign/core/Stack'
import type { ClaudeStatus, ClaudeUsage } from '@shared/claude'
import { ChatPage } from './ChatPage'
import { GalleryPage } from './GalleryPage'
import { HomePage } from './HomePage'
import { LibraryPage } from './LibraryPage'
import { SettingsPage } from './SettingsPage'
import { SetupPage } from './SetupPage'
import { StoragePage } from './StoragePage'
import { BrandPage } from './BrandPage'
import { AppSideNav } from './AppSideNav'
import { allNavItems } from '../lib/nav-view'
import type { Page } from '../lib/nav-view'
import { useModules } from '../lib/use-modules'
import { CollectionsPage } from './CollectionsPage'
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
  return (
    <div className="mw-frame">
      <AppShell
        contentPadding={openId ? 0 : 6}
        sideNav={
          <AppSideNav
            page={page}
            modules={modules}
            onGo={(next) => {
              onOpen(null)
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
          <Stack gap={4}>
            {page === 'home' ? (
              <HomePage
                onOpen={onOpen}
                onNavigate={onNavigate}
                status={status}
                onOpenStatus={onOpenStatus}
              />
            ) : page === 'gallery' ? (
              <GalleryPage onOpenChat={onOpen} />
            ) : page === 'collections' ? (
              <CollectionsPage onOpenChat={onOpen} />
            ) : page === 'library' ? (
              <LibraryPage />
            ) : page === 'brand' ? (
              <BrandPage />
            ) : page === 'storage' ? (
              <StoragePage />
            ) : page === 'setup' ? (
              <SetupPage />
            ) : page === 'settings' ? (
              <SettingsPage />
            ) : (
              <Placeholder page={page} />
            )}
          </Stack>
        )}
      </AppShell>
      <StatusBar
        status={status}
        usage={usage}
        isBusy={isCheckingClaude}
        onRefresh={onRefreshClaude}
        onOpenStatus={onOpenStatus}
      />
    </div>
  )
}

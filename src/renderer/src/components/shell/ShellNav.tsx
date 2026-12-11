import { useState, type ReactNode } from 'react'
import { Stack } from '@astryxdesign/core/Stack'
import { SideNavItem, SideNavSection } from '@astryxdesign/core/SideNav'
import type { GalleryFilter } from '@shared/assets/gallery'
import { allNavItems, type Page } from '../../lib/nav-view'
import { ActivityScreen } from '../activity/ActivityScreen'
import { BrandKitsPage } from '../brand/BrandKitsPage'
import { CollectionsScreen } from '../collections/CollectionsScreen'
import { GalleryScreen } from '../gallery/GalleryScreen'
import { MemoryPage } from '../memory/MemoryPage'
import { PageHeader } from '../PageHeader'
import { SetupPage } from '../SetupPage'
import { StorageScreen } from '../storage/StorageScreen'
import { VoicesLibrary } from '../VoicesLibrary'
import { NAV_ICONS } from '../NavIcons'

/** The sidebar's page links under the chats (everything but Home, which is "New chat"). */
export function ShellNav({ page, onGo }: { page: Page | null; onGo: (p: Page) => void }) {
  return (
    <SideNavSection title="App" isHeaderHidden>
      {allNavItems()
        .filter((i) => i.id !== 'home')
        .map((i) => (
          <SideNavItem
            key={i.id}
            label={i.label}
            icon={NAV_ICONS[i.id]}
            size="sm"
            isSelected={page === i.id}
            onClick={() => onGo(i.id)}
          />
        ))}
    </SideNavSection>
  )
}

/**
 * Non-chat pages. Library still shows only the kept voices list. The Gallery filter lives here so
 * opening a collection lands on the Gallery filtered to it.
 */
export type ShellPageProps = {
  page: Page
  onGo: (p: Page) => void
  /** Opens a chat tab. */
  onOpenChat: (sessionId: string) => void
  /** Starts a new chat with a first message. */
  onStartChat: (text: string) => void
}

export function ShellPage({ page, onGo, onOpenChat, onStartChat }: ShellPageProps): ReactNode {
  const [galleryFilter, setGalleryFilter] = useState<GalleryFilter>({})
  if (page === 'setup') return <SetupPage />
  if (page === 'gallery')
    return (
      <GalleryScreen
        filter={galleryFilter}
        onFilter={setGalleryFilter}
        onOpenSession={onOpenChat}
        onNewChat={() => onGo('home')}
      />
    )
  if (page === 'collections')
    return (
      <CollectionsScreen
        onOpen={(collectionId) => {
          setGalleryFilter({ collectionId })
          onGo('gallery')
        }}
      />
    )
  if (page === 'storage') return <StorageScreen onOpenSession={onOpenChat} />
  if (page === 'activity')
    return <ActivityScreen onOpenSession={onOpenChat} onNewChat={() => onGo('home')} />
  if (page === 'memory') return <MemoryPage />
  if (page === 'brand') return <BrandKitsPage onOpenChat={onOpenChat} onStartChat={onStartChat} />
  if (page === 'library')
    return (
      <Stack gap={4}>
        <PageHeader
          title="Voices"
          subtitle="The rest of the library comes with the Library build."
        />
        <VoicesLibrary onInstallPack={() => onGo('setup')} />
      </Stack>
    )
  const label = allNavItems().find((p) => p.id === page)?.label ?? ''
  return <PageHeader title={label} subtitle="Not built yet." />
}

import type { ReactNode } from 'react'
import { Stack } from '@astryxdesign/core/Stack'
import { SideNavItem, SideNavSection } from '@astryxdesign/core/SideNav'
import { allNavItems, type Page } from '../../lib/nav-view'
import { MemoryPage } from '../memory/MemoryPage'
import { PageHeader } from '../PageHeader'
import { SetupPage } from '../SetupPage'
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
 * Non-chat pages. Setup and the kept voices list work; Gallery, Collections, Library, Brand kits,
 * Storage and Activity belong to W5/W7 and are wired here in Phase 2 when their builds are merged.
 */
export function ShellPage({ page, onGo }: { page: Page; onGo: (p: Page) => void }): ReactNode {
  if (page === 'setup') return <SetupPage />
  if (page === 'memory') return <MemoryPage />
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

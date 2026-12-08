import type { ReactNode } from 'react'
import { AppShell } from '@astryxdesign/core/AppShell'
import { Button } from '@astryxdesign/core/Button'
import { Heading } from '@astryxdesign/core/Heading'
import { SideNav, SideNavHeading, SideNavItem } from '@astryxdesign/core/SideNav'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { ClaudeStatus } from '@shared/claude'
import { SetupPage } from './SetupPage'
import { StatusIndicator } from './StatusIndicator'

export type Page = 'home' | 'gallery' | 'settings' | 'setup'
const pages: { id: Page; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'gallery', label: 'Gallery' },
  { id: 'setup', label: 'Setup' },
  { id: 'settings', label: 'Settings' },
]

type Props = {
  page: Page
  onNavigate: (page: Page) => void
  status: ClaudeStatus | null
  onOpenStatus: () => void
}

function Placeholder({ page }: { page: Page }) {
  const label = pages.find((p) => p.id === page)?.label ?? ''
  return (
    <Stack gap={2}>
      <Heading level={1}>{label}</Heading>
      <Text type="supporting">
        {page === 'home'
          ? 'Nothing here yet. Generations arrive in a later slice.'
          : 'Coming soon.'}
      </Text>
    </Stack>
  )
}

export function Shell({ page, onNavigate, status, onOpenStatus }: Props): ReactNode {
  return (
    <AppShell
      contentPadding={6}
      sideNav={
        <SideNav header={<SideNavHeading heading="Motionwright" />}>
          {pages.map((p) => (
            <SideNavItem
              key={p.id}
              label={p.label}
              isSelected={page === p.id}
              onClick={() => onNavigate(p.id)}
            />
          ))}
        </SideNav>
      }
    >
      <Stack gap={4}>
        <Stack direction="horizontal" gap={2}>
          <Button label="Claude status" variant="ghost" size="sm" onClick={onOpenStatus} />
          <StatusIndicator status={status} />
        </Stack>
        {page === 'setup' ? <SetupPage /> : <Placeholder page={page} />}
      </Stack>
    </AppShell>
  )
}

import { useState } from 'react'
import type { ReactNode } from 'react'
import { AppShell } from '@astryxdesign/core/AppShell'
import { Stack } from '@astryxdesign/core/Stack'
import { AppSideNav } from './components/AppSideNav'
import { PageHeader } from './components/PageHeader'
import { ReadinessScreen } from './components/ReadinessScreen'
import { SetupPage } from './components/SetupPage'
import { VoicesLibrary } from './components/VoicesLibrary'
import { SettingsDialog } from './components/settings/SettingsDialog'
import { allNavItems } from './lib/nav-view'
import type { Page } from './lib/nav-view'
import { OpenSetupProvider } from './lib/open-setup'
import { useClaudeStatus } from './lib/use-claude-status'
import { useClaudeUsage } from './lib/use-claude-usage'
import { useModules } from './lib/use-modules'

/** A page whose harness view is not built yet (BUILD-PLAN phase 0); W4/W7 replace these in phase 1. */
function NotBuiltYet({ page }: { page: Page }): ReactNode {
  const label = allNavItems().find((p) => p.id === page)?.label ?? ''
  return <PageHeader title={label} subtitle="Not built yet." />
}

/**
 * Phase 0 shell: the readiness gate, Setup, voices and Settings work; every harness page is a static
 * placeholder because W4's shell view-models are still stubs (spec 050 P1-20 wires the real shell).
 */
export function App(): ReactNode {
  const claude = useClaudeStatus()
  const usage = useClaudeUsage()
  const { modules } = useModules()
  const [page, setPage] = useState<Page>('home')
  const [behind, setBehind] = useState<Page>('home')
  const [showShell, setShowShell] = useState(false)

  if (!showShell) return <ReadinessScreen claude={claude} onContinue={() => setShowShell(true)} />
  const isSettings = page === 'settings'
  const shown: Page = isSettings ? behind : page
  const go = (next: Page) => {
    if (next !== 'settings') setBehind(next)
    setPage(next)
  }
  return (
    <OpenSetupProvider value={() => go('setup')}>
      <div className="mw-frame">
        <AppShell
          contentPadding={6}
          sideNav={<AppSideNav page={page} modules={modules} onGo={go} />}
        >
          <Stack gap={4}>
            {shown === 'setup' ? (
              <SetupPage />
            ) : shown === 'library' ? (
              <Stack gap={4}>
                <PageHeader title="Voices" subtitle="The rest of the library is not built yet." />
                <VoicesLibrary onInstallPack={() => go('setup')} />
              </Stack>
            ) : (
              <NotBuiltYet page={shown} />
            )}
          </Stack>
        </AppShell>
        <SettingsDialog
          isOpen={isSettings}
          onClose={() => setPage(behind)}
          onGo={go}
          claude={{
            status: claude.status,
            usage,
            isBusy: claude.isBusy,
            onRefresh: () => void claude.recheck(),
            onOpenSetup: () => {
              setPage(behind)
              setShowShell(false)
            },
          }}
        />
      </div>
    </OpenSetupProvider>
  )
}

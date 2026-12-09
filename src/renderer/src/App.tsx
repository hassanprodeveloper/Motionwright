import { useEffect, useState } from 'react'
import { invoke } from './lib/ipc'
import { ReadinessScreen } from './components/ReadinessScreen'
import { Shell } from './components/Shell'
import type { Page } from './components/Shell'
import { useClaudeUsage } from './lib/use-claude-usage'
import { useClaudeStatus } from './lib/use-claude-status'

export function App() {
  const claude = useClaudeStatus()
  const usage = useClaudeUsage()
  const [page, setPage] = useState<Page>('home')
  const [openId, setOpenId] = useState<string | null>(null)
  // null while the saved choice loads; the welcome is for the first launch only.
  const [showShell, setShowShell] = useState<boolean | null>(null)

  useEffect(() => {
    void invoke('settings:get').then((s) => setShowShell(s.setupDone))
  }, [])

  if (showShell === null) return null
  if (!showShell)
    return (
      <ReadinessScreen
        claude={claude}
        onContinue={() => {
          setShowShell(true)
          void invoke('settings:completeSetup')
        }}
      />
    )
  return (
    <Shell
      page={page}
      openId={openId}
      onOpen={setOpenId}
      onNavigate={setPage}
      status={claude.status}
      usage={usage}
      isCheckingClaude={claude.isBusy}
      onRefreshClaude={() => void claude.recheck()}
      onOpenStatus={() => setShowShell(false)}
    />
  )
}

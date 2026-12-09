import { useState } from 'react'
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
  const [showShell, setShowShell] = useState(false)

  if (!showShell) return <ReadinessScreen claude={claude} onContinue={() => setShowShell(true)} />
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

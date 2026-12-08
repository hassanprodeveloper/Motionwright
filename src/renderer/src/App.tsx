import { useState } from 'react'
import { ReadinessScreen } from './components/ReadinessScreen'
import { Shell } from './components/Shell'
import type { Page } from './components/Shell'
import { useClaudeStatus } from './lib/use-claude-status'

export function App() {
  const { status, isBusy, recheck, signIn } = useClaudeStatus()
  const [page, setPage] = useState<Page>('home')
  const [showShell, setShowShell] = useState(false)

  if (!showShell)
    return (
      <ReadinessScreen
        status={status}
        isBusy={isBusy}
        onRecheck={() => void recheck()}
        onSignIn={() => void signIn()}
        onContinue={() => setShowShell(true)}
      />
    )
  return (
    <Shell
      page={page}
      onNavigate={setPage}
      status={status}
      onOpenStatus={() => setShowShell(false)}
    />
  )
}

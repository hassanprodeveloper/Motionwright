import { useState } from 'react'
import { useQueue } from '../../lib/jobs/use-queue'
import { QueueButtonView } from './QueueButtonView'
import { QueueSheet } from './QueueSheet'

type Props = {
  /** Opens the chat a job belongs to (W4 shell). */
  onOpenSession: (sessionId: string) => void
}

/** What W4's BottomBar puts in its queue slot: the button plus its sheet, with live jobs (spec 049). */
export function QueueButton({ onOpenSession }: Props) {
  const q = useQueue()
  const [isOpen, setOpen] = useState(false)
  const open = () => {
    q.markSeen()
    setOpen(true)
  }
  const openSession = (sessionId: string) => {
    setOpen(false)
    onOpenSession(sessionId)
  }
  return (
    <>
      <QueueButtonView jobs={q.jobs} seenAt={q.seenAt} onOpen={open} />
      <QueueSheet
        isOpen={isOpen}
        onClose={() => setOpen(false)}
        jobs={q.jobs}
        titles={q.titles}
        onCancel={(id) => void q.cancel(id)}
        onRetry={(id) => void q.retry(id)}
        onOpenSession={openSession}
        onPauseSession={(id) => void q.pauseSession(id)}
        onContinueSession={(id) => void q.continueSession(id)}
        pausedAll={q.pausedAll}
        onSetPausedAll={(on) => void q.setPausedAll(on)}
      />
    </>
  )
}

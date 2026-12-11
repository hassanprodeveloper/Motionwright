import type { ReactNode } from 'react'
import type { SessionsHook } from '../../lib/sessions/use-sessions'
import { tabItems } from '../../lib/sessions/tab-strip'
import { SessionDeleteDialog } from './SessionDeleteDialog'
import { SessionRenameDialog } from './SessionRenameDialog'
import { TabLimitDialog } from './TabLimitDialog'

export type SessionDialog = { kind: 'rename' | 'delete'; id: string } | null

type Props = {
  sessions: SessionsHook
  dialog: SessionDialog
  onClose: () => void
}

/** The rename, delete and tab-limit dialogs of the shell (AC-34, AC-35). */
export function ShellDialogs({ sessions, dialog, onClose }: Props): ReactNode {
  const target = dialog ? sessions.sessions.find((s) => s.id === dialog.id) : undefined
  const title = target?.title ?? ''
  return (
    <>
      <SessionRenameDialog
        isOpen={dialog?.kind === 'rename' && target !== undefined}
        title={title}
        onClose={onClose}
        onSave={(next) => {
          if (target) void sessions.rename(target.id, next)
          onClose()
        }}
      />
      <SessionDeleteDialog
        isOpen={dialog?.kind === 'delete' && target !== undefined}
        title={title}
        isWorking={target?.status === 'working'}
        onClose={onClose}
        onConfirm={() => {
          if (target) void sessions.remove(target.id)
          onClose()
        }}
      />
      <TabLimitDialog
        isOpen={sessions.strip.limitPrompt !== null}
        items={tabItems(sessions.strip.tabs, sessions.sessions)}
        onChoose={(closeId) => void sessions.chooseClose(closeId)}
        onCancel={sessions.dismissLimit}
      />
    </>
  )
}

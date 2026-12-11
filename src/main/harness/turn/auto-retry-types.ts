import type { EngineFailure } from '@shared/engine'
import type { ResumeAt, SessionState } from '@shared/sessions'
import type { Clock } from '../../jobs/clock'
import type { SessionStore } from '../../sessions/store'
import type { ChatLog } from '../ports'
import type { SystemPort } from '../system'
import type { SessionWriter } from './session-writer'

export type AutoRetryDeps = {
  sessions: Pick<SessionStore, 'get' | 'list'>
  writer: SessionWriter
  chat: Pick<ChatLog, 'add' | 'patch' | 'read'>
  settings: { current: () => { continueAfterBreak: boolean } }
  clock: Clock
  system: SystemPort
  /** The manual retry (`TurnRunner.retry`): automatic and manual retry share one path. */
  retry: (sessionId: string) => Promise<void>
  newId: () => string
}

export type AutoRetry = {
  /** A turn failed for a temporary reason: wait and carry on. False when the failure gets the normal error. */
  handle: (sessionId: string, failure: EngineFailure, message: string) => Promise<boolean>
  has: (sessionId: string) => boolean
  /** Drops the wait without an error (a new message, pause, stop) and forgets the retry count. */
  cancel: (sessionId: string) => Promise<void>
  /** The user pressed Cancel on the notice: drop the wait and show the failure. */
  cancelByToken: (sessionId: string, token: string) => Promise<void>
  /** A turn ended well: the next failure starts a new count. */
  succeeded: (sessionId: string) => void
  /** Boot: waits saved as `state.resumeAt` are armed again (AC-16b). */
  rearm: () => Promise<void>
  stop: () => void
}

export type Wait = {
  kind: ResumeAt['kind']
  at?: number
  noticeId: string
  token: string
  message: string
  limitWaits?: number
  stop?: () => void
}

export const withResume = (state: SessionState, resumeAt: ResumeAt | undefined): SessionState => {
  const { resumeAt: previous, ...rest } = state
  void previous
  return resumeAt ? { ...rest, resumeAt } : rest
}

import type { AttachmentRef } from '@shared/attachments'
import type { AppSettings } from '@shared/ipc/harness/contract-app'
import type { Job } from '@shared/jobs'
import type { Session } from '@shared/sessions'
import type { Engine, ModelImage } from '../../engine/port'
import type { SessionStore } from '../../sessions/store'
import type { AutoRetry } from './auto-retry'
import type { Catalog, ChatLog, EventBus, JobQueue, ToolServer, TurnRunner } from '../ports'

/** What the user sent, as `TurnRunner.send` receives it. */
export type TurnPrompt = Parameters<TurnRunner['send']>[1]

export type TurnDeps = {
  sessions: SessionStore
  /** `<data>/sessions/<id>` (the engine's working folder and the system prompt snapshot's home). */
  sessionDir: (sessionId: string) => string
  /** Kernel port, implemented by W4 on `chat.ndjson`; streaming text uses `transient` patches. */
  chat: ChatLog
  bus: EventBus
  /** W2; one endpoint per turn, opened with the runner's turn id. */
  tools: ToolServer
  /** `packLines` for the system prompt; `manifests` for the chat label of each tool (`ToolManifest.label`). */
  catalog: Pick<Catalog, 'packLines' | 'manifests'>
  jobs: Pick<JobQueue, 'get'>
  /** The engine for the session's `engine` id. */
  engineFor: (session: Session) => Engine
  /** Applied brand kit text for the bearings; wired to W5's `brandSummary(dataDir)` adapter; undefined when gone. */
  brandSummary: (brandKitId: string) => Promise<string | undefined>
  /** The `<memory>` bearings text for this session (spec 055), or undefined when memory is off or empty. */
  memoryIndex?: (session: Session) => Promise<string | undefined>
  /** W7 `createTurnInputResolver` (`elements/turn-input.ts`): images + `<references>` text. Throws a plain reason. */
  resolveInput: (
    sessionId: string,
    prompt: TurnPrompt,
  ) => Promise<{ text: string; images: ModelImage[] }>
  /** W7 `attachments.resolve`: staged image ids to refs, so the user text block shows its images. Optional; a failure records the block without images (`resolveInput` then reports it). */
  attachmentRefs?: (sessionId: string, ids: readonly string[]) => Promise<AttachmentRef[]>
  /** W5 `resetVerifyBudgets(sessionDir)` (`verify/budget.ts`); called before each turn that delivers a user message. */
  resetVerifyBudgets: (sessionDir: string) => Promise<void>
  /** W4 `AppSettingsService` (sync `current()` snapshot); `maxConcurrentTurns` is read at every slot request. */
  settings: { current: () => Pick<AppSettings, 'maxConcurrentTurns'> }
  now: () => number
  newId: () => string
  /** Waits out temporary failures and carries on (spec 054); absent in tests that do not need it. */
  autoRetry?: Pick<AutoRetry, 'handle' | 'has' | 'cancel' | 'succeeded'>
  /** Streaming patch throttle; 50 ms by default, 0 in tests. */
  throttleMs?: number
}

/** The kernel `TurnRunner` plus what auto-resume needs. */
export type TurnRunnerService = TurnRunner & {
  /**
   * Starts a harness turn with no user block (auto-resume). `note` becomes a chat `note` block. Waits behind
   * a running turn of the same session and is delivered together with messages waiting then.
   */
  resume: (sessionId: string, prompt: string, note: string) => Promise<void>
  /** Called after each turn of a session ended (any outcome). */
  onTurnEnd: (listener: (sessionId: string) => void) => () => void
}

/** Jobs summarised in one `<background-result>` message. */
export type FinishedJob = Pick<Job, 'id' | 'label' | 'status' | 'result' | 'error' | 'kind'>

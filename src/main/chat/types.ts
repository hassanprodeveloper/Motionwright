import type { MessageBlock, UserMessage } from '@shared/blocks'
import type { ChatEvent } from '@shared/chat'
import type { SendMode } from '@shared/blocks-stream'
import type { Version } from '@shared/version'
import type { RefreshOutcome } from '@shared/voiceover'
import type { BrandWiring } from '../brand/port'
import type { AudioLive } from '../audio/live'
import type { AudioTools } from '../audio/tools'
import type { VoiceJobs } from '../audio/voice-jobs'
import type { AudioChoices } from '../library/choices'
import type { Agent } from '../agent/port'
import type { AttachmentService } from '../attachments/service'
import type { SiteReader } from '../brand-session/tools-site'
import type { GenerationStore } from '../generations/store'
import type { DesignGuard } from '../guard/port'
import type { RenderQueue } from '../render/queue'
import type { StillQueue } from '../still/queue'
import type { PlatformWiring } from '../platform/wiring'
import type { ResearchWiring } from '../research/wiring'
import type { VersionStore } from '../versions/store'

export type ChatService = {
  open: (id: string) => Promise<MessageBlock[]>
  history: (id: string) => Promise<MessageBlock[]>
  /**
   * Sends what the user typed or answered. While the agent works, text is queued (default: it runs as the next
   * turn) or, with mode 'interrupt', the running turn stops and it runs now (spec 024).
   */
  send: (id: string, message: UserMessage, mode?: SendMode) => Promise<void>
  /** Takes a waiting message back. A no-op when it was already delivered. */
  cancelQueued: (id: string, queuedId: string) => void
  retry: (id: string) => Promise<void>
  cancel: (id: string) => void
  /** True while an agent turn or a render runs for this generation. */
  isBusy: (id: string) => boolean
  /** Re-runs the render that failed, was cancelled or was interrupted, without an agent turn. */
  retryRender: (id: string) => Promise<void>
  /** Cancels the generation's background voiceover (spec 047). False when none runs. */
  cancelVoiceover: (id: string) => boolean
  /** Speaks a video's narration again and saves it as a new version (spec 021). Never throws. */
  refreshVoiceover: (id: string) => Promise<RefreshOutcome>
  /** Makes an older version current and moves the newer ones to the trash. Refused while busy. */
  rollback: (id: string, to: string) => Promise<Version[]>
}

/** Voices, music and the audio tools of a generation (spec 008). Absent in tests that do not need sound. */
export type AudioWiring = {
  choices: () => Promise<AudioChoices>
  tools: (id: string, live?: AudioLive) => AudioTools
  /** Background voiceover jobs; the chat service connects them to the chat (spec 047). */
  jobs?: VoiceJobs
}

export type Deps = {
  store: GenerationStore
  agent: Agent
  /** True when the Claude CLI is installed, current and signed in. */
  isReady: () => Promise<boolean>
  emit: (event: ChatEvent) => void
  versions: VersionStore
  queue: RenderQueue
  /** Exports images, sliders and PDF posts (spec 009). */
  stills?: StillQueue
  /** Design guards run before each draft render (spec 007). */
  guards?: readonly DesignGuard[]
  audio?: AudioWiring
  /** Staged images of a generation: resolved on send and given to the agent (spec 026). */
  attachments?: AttachmentService
  /** Brand kits and the generation's own copy of one (spec 010). Absent in tests that do not need it. */
  brand?: BrandWiring
  /** Web research tools and state (spec 011). Absent in tests that do not need it. */
  research?: ResearchWiring
  /** Reads a site's brand cues for read_site_brand (spec 024). Absent in tests that do not need it. */
  siteReader?: SiteReader
  /** Platform guidance and checks (spec 017). Absent in tests that do not need it. */
  platform?: PlatformWiring
  /** The name of a collection, for the one context line (spec 015). Absent in tests that do not need it. */
  collectionName?: (collectionId: string) => Promise<string | undefined>
}

import type { AttachmentService } from '../../assets/attachments/service'
import type { TrashStore } from '../../assets/trash/store'
import type { ElementLibrary } from '../../elements/resolve'
import type { ModelImage } from '../../engine/port'
import type { OutputFiles } from '../../outputs/store'
import type { TurnPrompt } from '../turn/types'

/**
 * Seams for the W7 pieces (trash, outputs, elements, attachments). Production passes none and gets the real
 * W7 services; a test passes a small in-memory one when it needs a turn to run before W7 is built.
 */
export type Overrides = {
  trash?: TrashStore
  outputs?: OutputFiles
  elements?: ElementLibrary
  attachments?: AttachmentService
  resolveInput?: (
    sessionId: string,
    prompt: TurnPrompt,
  ) => Promise<{ text: string; images: ModelImage[] }>
}

import type { ModelImage } from '../engine/port'
import type { TurnRunner } from '../harness/ports'
import type { AttachmentService } from '../assets/attachments/service'
import { todo } from '../assets/pending'
import type { ElementLibrary } from './resolve'

export type TurnPromptInput = Parameters<TurnRunner['send']>[1]

export type TurnInputDeps = {
  attachments: Pick<AttachmentService, 'resolve' | 'modelImages'>
  elements: Pick<ElementLibrary, 'resolveMentions'>
}

/**
 * W1's `TurnDeps.resolveInput` (spec 047 AC-34): staged image ids become model images (in order, via
 * `attachments.resolve` + `modelImages`); mentions are resolved (a gone element throws its plain
 * `ElementNotFound` message) and appended to the text as
 *
 *   <references>
 *   - @Logo dark: logo element <id>
 *   </references>
 *
 * so the agent passes `ElementRef`s (`{ id, kind }`) to image and video tools, which resolve files with
 * `ctx.elements.resolve(ref)` (kernel `ElementResolver`).
 * Mentioned images are references only, never model images (lead decision).
 * No paths reach the model. Text without images or mentions comes back unchanged.
 */
export function createTurnInputResolver(
  deps: TurnInputDeps,
): (sessionId: string, prompt: TurnPromptInput) => Promise<{ text: string; images: ModelImage[] }> {
  return (sessionId, prompt) => todo('resolveInput', deps, sessionId, prompt)
}

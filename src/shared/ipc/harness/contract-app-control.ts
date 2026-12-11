import { z } from 'zod'

/** Pages the agent can open with `app_navigate` (spec 056 AC-4). */
export const NavigatePage = z.enum([
  'home',
  'gallery',
  'collections',
  'library',
  'brand',
  'brand-kits',
  'storage',
  'activity',
  'settings',
  'setup',
  'memory',
  'queue',
])
export type NavigatePage = z.infer<typeof NavigatePage>

/** Where the app should go: a page, or one thing (output, element, job, session). */
export const UiNavigate = z.discriminatedUnion('to', [
  z.object({ to: z.literal('page'), page: NavigatePage }),
  z.object({ to: z.literal('output'), outputId: z.uuid(), versionId: z.string().optional() }),
  z.object({ to: z.literal('element'), id: z.string().min(1) }),
  z.object({ to: z.literal('job'), id: z.uuid() }),
  z.object({ to: z.literal('session'), id: z.uuid() }),
])
export type UiNavigate = z.infer<typeof UiNavigate>

/** The user's click on a confirmation card (spec 056 AC-3). The token is single use. */
export const ConfirmInput = z.object({
  sessionId: z.uuid(),
  blockId: z.string().min(1),
  token: z.string().min(1),
  decision: z.enum(['approve', 'cancel']),
})
export type ConfirmInput = z.infer<typeof ConfirmInput>

export const ConfirmResult = z.object({
  state: z.enum(['done', 'cancelled', 'expired', 'failed']),
  result: z.string().optional(),
})
export type ConfirmResult = z.infer<typeof ConfirmResult>

/** Push events of the app-control domain (main to renderer). */
export const appControlEvents = { 'ui:navigate': UiNavigate } as const

/** The card click is the only way a `confirm` app action runs (spec 056 AC-3). */
export const appControlContract = {
  'app:confirm': { input: ConfirmInput, output: ConfirmResult },
} as const

import { z } from 'zod'

/** Engines the harness can drive (ADR 0020). Only `claude-cli` exists in v1. */
export const EngineId = z.enum(['claude-cli', 'fake'])
export type EngineId = z.infer<typeof EngineId>

export const EngineCapabilities = z.object({
  id: EngineId,
  label: z.string(),
  /** The engine can continue an earlier conversation by id. */
  resume: z.boolean(),
  /** The engine accepts images in the user message. */
  images: z.boolean(),
  /** Lowest engine version the adapter supports, when the engine has one. */
  minVersion: z.string().optional(),
})
export type EngineCapabilities = z.infer<typeof EngineCapabilities>

export const EngineErrorCode = z.enum(['cancelled', 'session-lost', 'not-ready', 'limit', 'failed'])
export type EngineErrorCode = z.infer<typeof EngineErrorCode>

/**
 * Normalised events every engine adapter emits for one turn. A turn ends with exactly one `done` or `error`.
 * `key` groups the deltas of one streamed block; `id` is the engine's tool-use id.
 */
export const EngineEvent = z.discriminatedUnion('type', [
  z.object({ type: z.literal('delta'), channel: z.enum(['text', 'thinking']), key: z.string(), text: z.string() }),
  z.object({ type: z.literal('block-end'), key: z.string() }),
  z.object({ type: z.literal('tool-start'), id: z.string(), name: z.string() }),
  z.object({ type: z.literal('tool-input'), id: z.string(), input: z.unknown() }),
  z.object({ type: z.literal('tool-result'), id: z.string(), ok: z.boolean(), text: z.string() }),
  z.object({ type: z.literal('retry'), attempt: z.number().int(), max: z.number().int() }),
  z.object({
    type: z.literal('done'),
    engineSessionId: z.string().optional(),
    usage: z
      .object({ inputTokens: z.number().int(), outputTokens: z.number().int(), cachedTokens: z.number().int() })
      .partial()
      .optional(),
  }),
  z.object({ type: z.literal('error'), message: z.string(), code: EngineErrorCode.optional() }),
])
export type EngineEvent = z.infer<typeof EngineEvent>

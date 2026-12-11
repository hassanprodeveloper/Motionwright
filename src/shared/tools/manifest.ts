import { z } from 'zod'

/** `<pack>_<verb>` in snake case; stable for the life of the tool (ADR 0021). */
export const ToolName = z
  .string()
  .regex(/^[a-z][a-z0-9]*(_[a-z0-9]+)+$/, 'Use <pack>_<verb> in snake case.')
  .max(64)
export type ToolName = z.infer<typeof ToolName>

export const PackId = z
  .string()
  .regex(/^[a-z][a-z0-9-]*$/)
  .max(32)
export type PackId = z.infer<typeof PackId>

/** What the tool can touch; approvals can be keyed on this later. */
export const ToolRisk = z.enum(['local', 'network', 'publish'])
export type ToolRisk = z.infer<typeof ToolRisk>

/** `free` in v1; `paid` (model APIs) and `automation` (publishing) are later packs with the same shape. */
export const PackTier = z.enum(['free', 'paid', 'automation'])
export type PackTier = z.infer<typeof PackTier>

/** Something that must be present before a tool can run. */
export const Requirement = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('module'), id: z.string().min(1) }),
  z.object({ kind: z.literal('credential'), id: z.string().min(1) }),
  z.object({ kind: z.literal('setting'), id: z.string().min(1) }),
])
export type Requirement = z.infer<typeof Requirement>

export const SUMMARY_MAX = 160
export const MAX_CORE_TOOLS = 12

export const ToolManifest = z.object({
  name: ToolName,
  pack: PackId,
  /** Semver. A breaking input change needs a new name instead (ADR 0021). */
  version: z.string().regex(/^\d+\.\d+\.\d+$/),
  /** Plain words for the chat while the tool runs, for example "Rendering the video". */
  label: z.string().trim().min(3).max(60),
  /** Keyword-first one line; what `tools_find` shows. */
  summary: z.string().trim().min(10).max(SUMMARY_MAX),
  /** Full description given to the engine once the tool is loaded. */
  description: z.string().trim().min(10).max(2000),
  keywords: z.array(z.string().trim().min(2)).min(1).max(20),
  /** Real user phrasings; also the search eval's seed data. */
  examples: z.array(z.string().trim().min(3)).min(2).max(10),
  core: z.boolean().default(false),
  risk: ToolRisk,
  requires: z.array(Requirement).default([]),
  /** The tool enqueues a job and returns at once (ADR 0022). */
  async: z.boolean().default(false),
  deprecated: z.object({ replacedBy: ToolName.optional(), note: z.string().max(200) }).optional(),
})
export type ToolManifest = z.infer<typeof ToolManifest>

export const PackManifest = z.object({
  id: PackId,
  title: z.string().trim().min(1).max(60),
  /** One line for the system prompt's pack list. */
  summary: z.string().trim().min(10).max(SUMMARY_MAX),
  tier: PackTier,
  version: z.string().regex(/^\d+\.\d+\.\d+$/),
  requires: z.array(Requirement).default([]),
})
export type PackManifest = z.infer<typeof PackManifest>

/** A removed tool: searches and calls get "removed; use X instead". */
export const Tombstone = z.object({
  name: ToolName,
  removedIn: z.string(),
  replacedBy: ToolName.optional(),
  note: z.string().max(200),
})
export type Tombstone = z.infer<typeof Tombstone>

/** Whether a tool can run on this machine right now. */
export const Availability = z.discriminatedUnion('state', [
  z.object({ state: z.literal('ready') }),
  z.object({ state: z.literal('missing'), missing: z.array(Requirement).min(1), fix: z.string() }),
])
export type Availability = z.infer<typeof Availability>

/** What `find_tools` returns per hit: short, no schema. */
export const ToolCard = z.object({
  name: ToolName,
  pack: PackId,
  summary: z.string(),
  availability: Availability,
  loaded: z.boolean(),
})
export type ToolCard = z.infer<typeof ToolCard>

/** A file the agent can refer to without seeing its bytes. */
export const OutputHandle = z.object({ outputId: z.uuid(), versionId: z.string().min(1) })
export type OutputHandle = z.infer<typeof OutputHandle>

export const RESULT_SUMMARY_MAX = 2000
export const DETAIL_MAX = 20_000

/**
 * What every tool returns to the agent (ADR 0021): small, with handles, never raw media.
 * `needs-input` means the app drew a card and waits for the user.
 */
export const ToolOutcome = z.discriminatedUnion('status', [
  z.object({
    status: z.literal('ok'),
    summary: z.string().max(RESULT_SUMMARY_MAX),
    handles: z.array(OutputHandle).default([]),
    /** Absolute path of a small PNG preview the engine may show the model. */
    preview: z.string().optional(),
    /** Longer text the agent needs once, for example a pack skill and input schemas from `tools_load`. */
    detail: z.string().max(DETAIL_MAX).optional(),
  }),
  z.object({
    status: z.literal('queued'),
    summary: z.string().max(RESULT_SUMMARY_MAX),
    jobId: z.uuid(),
    position: z.number().int().nonnegative(),
  }),
  z.object({ status: z.literal('needs-input'), summary: z.string().max(RESULT_SUMMARY_MAX) }),
  z.object({
    status: z.literal('error'),
    error: z.string().max(RESULT_SUMMARY_MAX),
    /** How the agent can fix the call. */
    fix: z.string().max(500).optional(),
  }),
])
export type ToolOutcome = z.infer<typeof ToolOutcome>

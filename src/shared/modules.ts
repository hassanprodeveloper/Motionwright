import { z } from 'zod'

export const PlatformKey = z.enum(['darwin-arm64', 'darwin-x64', 'win32-x64'])
export type PlatformKey = z.infer<typeof PlatformKey>

/** Supported machines only (ADR 0006); anything else has no artifacts. */
export function platformKey(platform: string, arch: string): PlatformKey | undefined {
  const parsed = PlatformKey.safeParse(`${platform}-${arch}`)
  return parsed.success ? parsed.data : undefined
}

export const Artifact = z.object({
  url: z.url(),
  sha256: z.string().regex(/^[a-f0-9]{64}$/),
  sizeBytes: z.number().int().positive(),
  archive: z.enum(['zip', 'tar.xz', 'none']),
  /** Path of the executable inside the extracted folder. */
  binPath: z.string().min(1),
})
export type Artifact = z.infer<typeof Artifact>

const Delivery = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('download'),
    artifacts: z.partialRecord(PlatformKey, Artifact),
  }),
  /** Shipped inside the app as a pinned dependency. */
  z.object({ kind: z.literal('bundled'), packageName: z.string(), bin: z.string() }),
])

/** Declaration of a module (ADR 0003). The version is exact, never "latest". */
export const ModuleManifest = z.object({
  id: z.string().regex(/^[a-z][a-z0-9-]*$/),
  name: z.string(),
  capability: z.string(),
  purpose: z.string().default(''),
  version: z.string().regex(/^\d+\.\d+\.\d+(\.\d+)?$/),
  license: z.string(),
  source: z.url(),
  required: z.boolean(),
  sizeBytes: z.number().int().nonnegative(),
  delivery: Delivery,
  health: z.object({ args: z.array(z.string()), expect: z.string() }),
  fallback: z.string().optional(),
})
export type ModuleManifest = z.infer<typeof ModuleManifest>

export const ModuleState = z.enum([
  'missing',
  'downloading',
  'installing',
  'ready',
  'broken',
  'unavailable',
])
export type ModuleState = z.infer<typeof ModuleState>

export const ModuleView = z.object({
  id: z.string(),
  name: z.string(),
  purpose: z.string(),
  version: z.string(),
  license: z.string(),
  required: z.boolean(),
  sizeBytes: z.number(),
  state: ModuleState,
  progress: z.object({ doneBytes: z.number(), totalBytes: z.number() }).optional(),
  error: z.string().optional(),
})
export type ModuleView = z.infer<typeof ModuleView>

export const MachineInfo = z.object({
  os: z.string(),
  arch: z.string(),
  ramBytes: z.number(),
  freeDiskBytes: z.number(),
  gpu: z.string().optional(),
})
export type MachineInfo = z.infer<typeof MachineInfo>

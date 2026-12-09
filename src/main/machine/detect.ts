import type { MachineInfo } from '@shared/modules'

export type MachineProbe = {
  platform: string
  arch: string
  totalmem: () => number
  freeDiskBytes: () => Promise<number>
  gpuName: () => Promise<string | undefined>
}

/** Reads the facts onboarding shows (ADR 0006). Never throws: unknown values become 0 or absent. */
export async function detectMachine(probe: MachineProbe): Promise<MachineInfo> {
  const [freeDiskBytes, gpu] = await Promise.all([
    probe.freeDiskBytes().catch(() => 0),
    probe.gpuName().catch(() => undefined),
  ])
  return {
    os: probe.platform,
    arch: probe.arch,
    ramBytes: probe.totalmem(),
    freeDiskBytes,
    ...(gpu ? { gpu } : {}),
  }
}

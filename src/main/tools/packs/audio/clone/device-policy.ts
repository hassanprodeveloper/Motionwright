export type DevicePolicy = {
  /** Explicit override (`cuda`, `mps` or `cpu`); the sidecar picks when absent. */
  device?: string
  /** The sidecar may use mps after cuda: Apple silicon only. Intel Macs always run on the CPU. */
  allowMps: boolean
  env: Record<string, string>
}

/** Device choice policy: cuda if available, else mps on Apple silicon (with CPU fallback), else cpu. */
export function devicePolicy(platform: string, arch: string, override?: string): DevicePolicy {
  const allowMps = platform === 'darwin' && arch === 'arm64'
  return {
    ...(override ? { device: override } : {}),
    allowMps,
    env: allowMps ? { PYTORCH_ENABLE_MPS_FALLBACK: '1' } : {},
  }
}

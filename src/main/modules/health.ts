import type { Run } from '../claude/probe'
import type { ModuleManifest } from '@shared/modules'

/** What to execute for a module: a binary, or the app's own Node running a bundled script. */
export type Target = { file: string; args: string[] }

export type Health = { ok: true } | { ok: false; reason: string }

/** Runs the manifest's health command and checks its output against the expected pattern. */
export async function checkHealth(m: ModuleManifest, target: Target, run: Run): Promise<Health> {
  const result = await run(target.file, [...target.args, ...m.health.args], m.health.timeoutMs)
  if (!result.ok) return { ok: false, reason: `${m.name} did not run: ${result.detail}` }
  return new RegExp(m.health.expect).test(result.stdout.trim())
    ? { ok: true }
    : { ok: false, reason: `${m.name} gave an unexpected answer` }
}

// Adapted from Orca src/main/speech/dictation-cleanup-service.ts (MIT, © 2026 Lovecast Inc.).
import { mkdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  DICTATION_CLEANUP_TIMEOUT_MS,
  buildDictationCleanupPrompt,
  isDictationCleanupOn,
  sanitizeDictationCleanupOutput,
} from '@shared/dictation/cleanup'
import type { DictationCleanupResult } from '@shared/dictation/cloud'
import type { DictationSettings } from '@shared/dictation/settings'
import { cleanupArgv, type CleanupRunner } from './runner'

export type CleanupDeps = {
  settings: () => DictationSettings
  /** Path of the user's `claude`, or undefined when it is not ready. */
  claudePath: () => Promise<string | undefined>
  env: () => NodeJS.ProcessEnv
  run: CleanupRunner
  /** Parent of the empty working folder (default: the OS temp folder). */
  tempDir?: string
  timeoutMs?: number
}

export type CleanupService = {
  cleanUp: (input: { text: string; requestId: string }) => Promise<DictationCleanupResult>
  cancel: (requestId: string) => void
}

/** Runs the user's Claude on dictated text, on this computer, in an empty folder of its own. */
export function createCleanupService(deps: CleanupDeps): CleanupService {
  const skips = new Map<string, () => void>()
  // One folder for every run, so the agent reads no project and keeps one history bucket.
  const folder = (): string => join(deps.tempDir ?? tmpdir(), 'motionwright-dictation-cleanup')

  const cleanUp: CleanupService['cleanUp'] = async ({ text, requestId }) => {
    const voice = deps.settings()
    if (!text.trim() || !isDictationCleanupOn(voice)) return { status: 'off' }
    const startedAt = Date.now()
    const stop = new AbortController()
    let reason: 'timed-out' | 'canceled' | undefined
    const end = (why: 'timed-out' | 'canceled'): void => {
      reason ??= why
      stop.abort()
    }
    const timer = setTimeout(() => end('timed-out'), deps.timeoutMs ?? DICTATION_CLEANUP_TIMEOUT_MS)
    skips.set(requestId, () => end('canceled'))
    const stopped = new Promise<'stopped'>((resolve) =>
      stop.signal.addEventListener('abort', () => resolve('stopped'), { once: true }),
    )
    try {
      const bin = await Promise.race([deps.claudePath(), stopped])
      if (bin === 'stopped') return { status: reason ?? 'canceled' }
      if (!bin) return { status: 'failed', reason: 'Claude is not installed or not signed in.' }
      const cwd = folder()
      await mkdir(cwd, { recursive: true })
      const model = voice.aiCleanupModel
      const outcome = await deps.run({
        bin,
        argv: cleanupArgv(model),
        cwd,
        env: { ...deps.env(), CLAUDE_CODE_DISABLE_CLAUDE_MDS: '1' },
        stdin: buildDictationCleanupPrompt({ text, voice, terms: voice.dictationTerms }),
        signal: stop.signal,
      })
      if (reason) return { status: reason }
      if (!outcome.ok) return { status: 'failed', reason: outcome.error }
      const cleaned = sanitizeDictationCleanupOutput(outcome.stdout)
      if (cleaned === null) return { status: 'failed', reason: 'Claude returned no text.' }
      return {
        status: 'cleaned',
        text: cleaned,
        agentLabel: 'Claude',
        model,
        elapsedMs: Date.now() - startedAt,
      }
    } catch (error) {
      return { status: 'failed', reason: error instanceof Error ? error.message : String(error) }
    } finally {
      clearTimeout(timer)
      skips.delete(requestId)
      stop.abort() // stops a child still running after a timeout or a skip
    }
  }

  return { cleanUp, cancel: (requestId) => skips.get(requestId)?.() }
}

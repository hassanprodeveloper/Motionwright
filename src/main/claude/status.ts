import { z } from 'zod'
import type { ClaudeStatus } from '@shared/claude'
import { MIN_CLAUDE_VERSION, isOutdated } from '@shared/claude-install'
import type { Run } from './probe'

export type CheckInput = {
  /** Existing files to try, in order. */
  candidates: string[]
  /** Path that worked on an earlier launch. */
  savedPath?: string
  run: Run
}

const AuthStatus = z.object({ loggedIn: z.boolean() })
const VERSION = /^(\d+\.\d+\.\d+)/

/** Finds a working CLI, then asks it (never its credential files) whether the user is signed in. */
export async function checkClaude(input: CheckInput): Promise<ClaudeStatus> {
  const { candidates, savedPath, run } = input
  const checkedAt = new Date().toISOString()
  let lastFailure: { path: string; reason: string } | undefined

  for (const path of candidates) {
    const v = await run(path, ['--version'])
    const version = v.ok ? VERSION.exec(v.stdout.trim())?.[1] : undefined
    if (!v.ok || !version) {
      lastFailure = { path, reason: v.ok ? 'gave an unexpected answer' : v.detail }
      continue
    }
    if (isOutdated(version))
      return { state: 'outdated', version, path, minimum: MIN_CLAUDE_VERSION, checkedAt }
    const a = await run(path, ['auth', 'status'])
    // `auth status` exits non-zero when signed out but still prints the JSON flag.
    const out = a.ok ? a.stdout : ''
    const parsed = AuthStatus.safeParse(safeJson(out))
    if (parsed.success)
      return parsed.data.loggedIn
        ? { state: 'ready', version, path, checkedAt }
        : { state: 'not-signed-in', version, path, checkedAt }
    if (!a.ok && a.reason === 'exit') return { state: 'not-signed-in', version, path, checkedAt }
    return {
      state: 'broken',
      reason: 'Sign-in check gave an unexpected answer',
      lastPath: path,
      checkedAt,
    }
  }

  if (lastFailure)
    return { state: 'broken', reason: lastFailure.reason, lastPath: lastFailure.path, checkedAt }
  if (savedPath)
    return {
      state: 'broken',
      reason: 'The Claude CLI used before can no longer be found',
      lastPath: savedPath,
      checkedAt,
    }
  return { state: 'not-installed', checkedAt }
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return undefined
  }
}

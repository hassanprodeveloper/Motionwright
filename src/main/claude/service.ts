import type { ClaudeStatus, ClaudeUsage, UsageWindow } from '@shared/claude'
import { installerInvocation } from '@shared/claude-install'
import type { SettingsStore } from '../settings/store'
import type { Run } from './probe'
import { checkClaude } from './status'

export type ClaudeService = {
  getStatus: () => Promise<ClaudeStatus>
  recheck: () => Promise<ClaudeStatus>
  /** Latest limits the CLI reported in this session, or null before any chat turn. */
  getUsage: () => ClaudeUsage | null
  /** Called by the agent whenever the CLI reports limits. */
  recordUsage: (windows: UsageWindow[]) => void
  login: () => Promise<ClaudeStatus>
  /** Runs Anthropic's official installer (no admin needed), then re-checks. */
  install: () => Promise<ClaudeStatus>
  /** Runs `claude update`, then re-checks. */
  update: () => Promise<ClaudeStatus>
}

type Deps = {
  store: SettingsStore
  run: Run
  /** Runs `claude auth login`; needs a long timeout because the user signs in in a browser. */
  loginRun: Run
  /** Runs the official installer; it can take minutes and prints no progress. */
  installRun: Run
  platform: string
  /** Existing CLI files to try, saved path first. */
  findCandidates: (savedPath?: string) => Promise<string[]>
  onChange: (status: ClaudeStatus) => void
  onUsageChange?: (usage: ClaudeUsage) => void
}

export function createClaudeService(deps: Deps): ClaudeService {
  let current: ClaudeStatus | undefined
  let usage: ClaudeUsage | null = null

  const recheck = async (): Promise<ClaudeStatus> => {
    const settings = await deps.store.load()
    const savedPath = settings.claude.lastKnownPath
    const status = await checkClaude({
      candidates: await deps.findCandidates(savedPath),
      savedPath,
      run: deps.run,
    })
    if ('path' in status && status.path !== savedPath) {
      const path = status.path
      await deps.store.update((s) => ({ ...s, claude: { ...s.claude, lastKnownPath: path } }))
    }
    const changed = current?.state !== status.state
    current = status
    if (changed) deps.onChange(status)
    return status
  }

  return {
    getStatus: async () => current ?? recheck(),
    recheck,
    getUsage: () => usage,
    recordUsage: (windows) => {
      usage = { windows, seenAt: new Date().toISOString() }
      deps.onUsageChange?.(usage)
    },
    login: async () => {
      const status = current ?? (await recheck())
      if (status.state === 'not-signed-in') await deps.loginRun(status.path, ['auth', 'login'])
      return recheck()
    },
    install: async () => {
      const invocation = installerInvocation(deps.platform)
      if (invocation) await deps.installRun(invocation.file, invocation.args)
      return recheck()
    },
    update: async () => {
      const status = current ?? (await recheck())
      if ('path' in status) await deps.installRun(status.path, ['update'])
      return recheck()
    },
  }
}

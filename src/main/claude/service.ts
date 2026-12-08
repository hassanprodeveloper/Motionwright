import type { ClaudeStatus } from '@shared/claude'
import type { SettingsStore } from '../settings/store'
import type { Run } from './probe'
import { checkClaude } from './status'

export type ClaudeService = {
  getStatus: () => Promise<ClaudeStatus>
  recheck: () => Promise<ClaudeStatus>
  login: () => Promise<ClaudeStatus>
}

type Deps = {
  store: SettingsStore
  run: Run
  /** Runs `claude auth login`; needs a long timeout because the user signs in in a browser. */
  loginRun: Run
  /** Existing CLI files to try, saved path first. */
  findCandidates: (savedPath?: string) => Promise<string[]>
  onChange: (status: ClaudeStatus) => void
}

export function createClaudeService(deps: Deps): ClaudeService {
  let current: ClaudeStatus | undefined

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
    login: async () => {
      const status = current ?? (await recheck())
      if (status.state === 'not-signed-in') await deps.loginRun(status.path, ['auth', 'login'])
      return recheck()
    },
  }
}

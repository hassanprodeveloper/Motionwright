import type { ClaudeStatus } from '@shared/claude'

export type ReadinessView = {
  label: string
  title: string
  explanation: string
  badge: 'success' | 'warning' | 'error'
  canInstall: boolean
  canUpdate: boolean
  canSignIn: boolean
  canContinue: boolean
  /** Steps for doing it by hand in a terminal, shown as the fallback. */
  fallbackSteps: string[]
  /** Command to paste. When absent the screen uses the installer command from the app. */
  fallbackCommand?: string
}

const none = { canInstall: false, canUpdate: false, canSignIn: false, canContinue: false }
const installSteps = [
  'Press Open Terminal.',
  'Press Copy command, paste it into the terminal and press Enter.',
  'Come back here and press Re-check.',
]

const views: Record<ClaudeStatus['state'], ReadinessView> = {
  ready: {
    ...none,
    label: 'Claude ready',
    title: 'Claude is ready',
    explanation:
      'Motionwright found your Claude CLI and you are signed in. Prompts you write are sent to Anthropic through your own Claude account.',
    badge: 'success',
    canContinue: true,
    fallbackSteps: [],
  },
  'not-installed': {
    ...none,
    label: 'Claude not installed',
    title: 'Claude is not installed',
    explanation:
      'Motionwright uses the Claude CLI on your computer, and could not find it. It can install it for you.',
    badge: 'error',
    canInstall: true,
    fallbackSteps: installSteps,
  },
  outdated: {
    ...none,
    label: 'Claude needs an update',
    title: 'Update Claude',
    explanation: 'Your Claude CLI is older than Motionwright supports.',
    badge: 'warning',
    canUpdate: true,
    fallbackSteps: [
      'Press Open Terminal.',
      'Press Copy command, paste it and press Enter.',
      'Come back here and press Re-check.',
    ],
    fallbackCommand: 'claude update',
  },
  broken: {
    ...none,
    label: 'Claude needs repair',
    title: 'Claude stopped working',
    explanation:
      'Claude was found before, but it is now missing or does not run. Reinstalling fixes it.',
    badge: 'error',
    canInstall: true,
    fallbackSteps: installSteps,
  },
  'not-signed-in': {
    ...none,
    label: 'Claude signed out',
    title: 'Sign in to Claude',
    explanation:
      'Claude is installed, but you are not signed in. Sign-in happens on Anthropic’s own page; Motionwright never sees your password.',
    badge: 'warning',
    canSignIn: true,
    fallbackSteps: [
      'Press Open Terminal.',
      'Press Copy command, paste it, press Enter and follow the browser prompts.',
      'Come back here and press Re-check.',
    ],
    fallbackCommand: 'claude',
  },
}

export const readinessView = (state: ClaudeStatus['state']): ReadinessView => views[state]

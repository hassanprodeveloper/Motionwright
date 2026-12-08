import type { ClaudeStatus } from '@shared/claude'

export type ReadinessView = {
  label: string
  title: string
  explanation: string
  steps: string[]
  badge: 'success' | 'warning' | 'error'
  canSignIn: boolean
  canContinue: boolean
}

const views: Record<ClaudeStatus['state'], ReadinessView> = {
  ready: {
    label: 'Claude ready',
    title: 'Claude is ready',
    explanation: 'Motionwright found your Claude CLI and you are signed in.',
    steps: ['Prompts you write are sent to Anthropic through your own Claude account.'],
    badge: 'success',
    canSignIn: false,
    canContinue: true,
  },
  'not-installed': {
    label: 'Claude not installed',
    title: 'Claude is not installed',
    explanation: 'Motionwright uses the Claude CLI on your computer, and could not find it.',
    steps: [
      'Install Claude Code from claude.com/product/claude-code.',
      'Come back here and press Re-check.',
    ],
    badge: 'error',
    canSignIn: false,
    canContinue: false,
  },
  broken: {
    label: 'Claude needs repair',
    title: 'Claude stopped working',
    explanation: 'Claude was found before, but it is now missing or does not run.',
    steps: [
      'Reinstall Claude Code from claude.com/product/claude-code.',
      'Press Re-check once it is installed.',
    ],
    badge: 'error',
    canSignIn: false,
    canContinue: false,
  },
  'not-signed-in': {
    label: 'Claude signed out',
    title: 'Sign in to Claude',
    explanation: 'Claude is installed, but you are not signed in.',
    steps: [
      'Press Sign in. Your browser opens Anthropic’s own sign-in page.',
      'Motionwright never sees your password.',
    ],
    badge: 'warning',
    canSignIn: true,
    canContinue: false,
  },
}

export const readinessView = (state: ClaudeStatus['state']): ReadinessView => views[state]

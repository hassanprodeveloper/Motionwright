export type ScreenState = 'loading' | 'error' | 'empty' | 'ready'

/** One rule for every list screen: error beats loading beats empty beats ready. */
export function screenState(input: {
  isLoaded: boolean
  error: string | null
  count: number
}): ScreenState {
  if (input.error) return 'error'
  if (!input.isLoaded) return 'loading'
  return input.count === 0 ? 'empty' : 'ready'
}

/** Plain text for a failed IPC call (Electron prefixes the channel name). */
export function errorMessage(error: unknown): string {
  if (!(error instanceof Error) || !error.message) return 'Something went wrong.'
  return error.message.replace(/^Error invoking remote method '[^']*': (Error: )?/, '')
}

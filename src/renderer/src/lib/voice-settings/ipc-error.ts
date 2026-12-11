/** The cause of a failed `invoke`, without Electron's "Error invoking remote method" wrapper. */
export function ipcErrorMessage(error: unknown, fallback: string): string {
  const raw = error instanceof Error ? error.message : typeof error === 'string' ? error : ''
  const message = raw.replace(/^Error invoking remote method '[^']+': (?:Error: )?/, '').trim()
  return message || fallback
}

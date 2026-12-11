/** Motionwright's dictation shortcut is ⌘E (Ctrl+E elsewhere), Orca's `voice.dictation` default. */
export const isMacPlatform = (): boolean =>
  typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)

export const DICTATION_SHORTCUT_LABEL = (): string => (isMacPlatform() ? '⌘E' : 'Ctrl+E')

type KeyLike = Pick<KeyboardEvent, 'key' | 'code' | 'metaKey' | 'ctrlKey' | 'altKey' | 'shiftKey'>

export function isDictationShortcut(event: KeyLike, mac = isMacPlatform()): boolean {
  const primary = mac ? event.metaKey && !event.ctrlKey : event.ctrlKey && !event.metaKey
  return primary && !event.altKey && !event.shiftKey && event.code === 'KeyE'
}

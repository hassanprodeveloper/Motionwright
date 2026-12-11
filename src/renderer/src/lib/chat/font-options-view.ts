import type { ChatBlock } from '@shared/chat-blocks'

type FontBlock = Extract<ChatBlock, { type: 'font-options' }>

const SOURCE: Record<FontBlock['fonts'][number]['source'], string> = {
  catalogue: 'Free font, downloaded when you pick it',
  installed: 'Installed on this computer',
  mine: 'Your font file',
}

/** "serif · OFL-1.1 · Free font, downloaded when you pick it" */
export function fontOptionLine(f: FontBlock['fonts'][number]): string {
  return [f.category, f.licence, SOURCE[f.source]].filter(Boolean).join(' · ')
}

/** "Used for heading and body" once the user picked the font; undefined before. */
export function usedLabel(used: FontBlock['used'], id: string): string | undefined {
  const roles = (used ?? []).filter((u) => u.id === id).map((u) => u.role)
  if (roles.length === 0) return undefined
  if (roles.includes('both') || (roles.includes('heading') && roles.includes('body')))
    return 'Used for heading and body'
  return `Used for ${roles[0] ?? 'kit'}`
}

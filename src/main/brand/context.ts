import { extname } from 'node:path'
import type { BrandKit } from '@shared/brand'

/** The kit as text for the agent's context. Paths are relative to the composition folder. */
export function brandBlock(kit: BrandKit): string {
  const font = (role: 'heading' | 'body'): string => {
    const f = kit.fonts[role]
    return `${role} "${f.family}" (${f.asset ? `file brand/fonts/${role}${extname(f.asset)}` : 'system font'})`
  }
  const c = kit.colors
  return [
    `Brand kit: ${kit.name}`,
    `Colors: primary ${c.primary}, secondary ${c.secondary}, accent ${c.accent}, background ${c.background}, text ${c.text}`,
    `Fonts: ${font('heading')}; ${font('body')}`,
    kit.logo
      ? `Logo: brand/logo${extname(kit.logo.file)}, ${String(kit.logo.width)}x${String(kit.logo.height)} px`
      : 'Logo: none',
    ...(kit.tone ? [`Tone: ${kit.tone}`] : []),
    ...(kit.voice ? [`Voice: ${kit.voice.id} (speed ${String(kit.voice.speed)})`] : []),
    ...(kit.style ? [`Style: ${kit.style}`] : []),
  ].join('\n')
}

import { emojiIcons } from './emoji-icons'
import { fontFamilies } from './font-families'
import { genericGradient } from './generic-gradient'
import { lowContrast } from './low-contrast'
import { smallText } from './small-text'
import type { CraftRule } from './types'

/** Every design rule CraftGuard applies, one file each. */
export const craftRules: readonly CraftRule[] = [
  smallText,
  fontFamilies,
  lowContrast,
  emojiIcons,
  genericGradient,
]

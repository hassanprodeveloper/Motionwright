import type { CraftRule } from './types'

const EMOJI = /\p{Emoji_Presentation}|\p{Extended_Pictographic}️/u

export const emojiIcons: CraftRule = ({ text, file }) =>
  EMOJI.test(text)
    ? [
        {
          code: 'craft_emoji_icon',
          severity: 'warning',
          message:
            'An emoji is used as an icon; it looks different on every machine and reads as generic.',
          fixHint: 'Draw the icon with inline SVG or CSS shapes instead.',
          file,
        },
      ]
    : []

import { useRef } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { FONT_ACCEPT } from '../lib/font-files'

type Props = { isDisabled?: boolean; onFiles: (files: File[]) => void }

/** The "Add font" control of the brand chat composer: ttf, otf or woff2, one file per pick or several. */
export function AddFontButton({ isDisabled, onFiles }: Props) {
  const input = useRef<HTMLInputElement>(null)
  return (
    <>
      <input
        ref={input}
        type="file"
        multiple
        accept={FONT_ACCEPT}
        hidden
        data-testid="add-font-input"
        onChange={(e) => {
          const files = [...(e.target.files ?? [])]
          e.target.value = ''
          if (files.length) onFiles(files)
        }}
      />
      <Button
        label="Add font"
        size="sm"
        variant="ghost"
        isDisabled={isDisabled}
        onClick={() => input.current?.click()}
      />
    </>
  )
}

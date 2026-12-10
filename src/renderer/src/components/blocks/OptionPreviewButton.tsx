import { useEffect, useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { optionPlayer, previewSource, subscribeOptionPlayer } from '../../lib/option-preview'

type Props = { value: string; label: string }

/** Play or Stop beside a dropdown option, so the user can hear it before choosing it. Clicking never selects the option. */
export function OptionPreviewButton({ value, label }: Props) {
  const [state, setState] = useState(optionPlayer.state)
  useEffect(() => subscribeOptionPlayer(setState), [])
  if (!previewSource(value)) return null
  const isPlaying = state.playingId === value
  const failed = state.problem?.id === value
  const verb = isPlaying ? 'Stop' : 'Play'
  const swallow = (e: { stopPropagation: () => void }) => e.stopPropagation()
  return (
    <span onClick={swallow} onPointerDown={swallow} onMouseDown={swallow} onKeyDown={swallow}>
      <Button
        label={failed ? 'Unavailable' : verb}
        aria-label={`${verb} ${label}`}
        size="sm"
        variant="ghost"
        isDisabled={failed}
        onClick={() => (isPlaying ? optionPlayer.stop() : void optionPlayer.play(value))}
      />
    </span>
  )
}

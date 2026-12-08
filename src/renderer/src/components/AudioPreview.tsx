import { useEffect, useRef, useState } from 'react'
import { Button } from '@astryxdesign/core/Button'

type Props = { label: string; getUrl: () => Promise<string | null> }

/** Plays or stops a library sound through `app-media://`. Only one preview plays at a time per button. */
export function AudioPreview({ label, getUrl }: Props) {
  const audio = useRef<HTMLAudioElement | null>(null)
  const [isPlaying, setPlaying] = useState(false)
  useEffect(() => () => audio.current?.pause(), [])

  const toggle = async () => {
    if (isPlaying) {
      audio.current?.pause()
      setPlaying(false)
      return
    }
    const url = await getUrl()
    if (!url) return
    const el = new Audio(url)
    el.onended = () => setPlaying(false)
    audio.current = el
    setPlaying(true)
    await el.play().catch(() => setPlaying(false))
  }

  return (
    <Button
      label={isPlaying ? 'Stop' : 'Play'}
      aria-label={`${isPlaying ? 'Stop' : 'Play'} ${label}`}
      size="sm"
      variant="ghost"
      onClick={() => void toggle()}
    />
  )
}

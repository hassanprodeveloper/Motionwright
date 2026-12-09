import { useCallback, useRef, useState } from 'react'
import type { DragEvent } from 'react'

const hasFiles = (e: DragEvent): boolean => [...e.dataTransfer.types].includes('Files')

/** Drag-and-drop of files onto an element. `isOver` shows the drop hint; other drags (text, links) are ignored. */
export function useFileDrop(onFiles: (files: File[]) => void) {
  const [isOver, setOver] = useState(false)
  const depth = useRef(0)
  const onDragEnter = useCallback((e: DragEvent) => {
    if (!hasFiles(e)) return
    e.preventDefault()
    depth.current += 1
    setOver(true)
  }, [])
  const onDragOver = useCallback((e: DragEvent) => {
    if (hasFiles(e)) e.preventDefault()
  }, [])
  const onDragLeave = useCallback((e: DragEvent) => {
    if (!hasFiles(e)) return
    depth.current = Math.max(0, depth.current - 1)
    if (depth.current === 0) setOver(false)
  }, [])
  const onDrop = useCallback(
    (e: DragEvent) => {
      if (!hasFiles(e)) return
      e.preventDefault()
      depth.current = 0
      setOver(false)
      onFiles([...e.dataTransfer.files])
    },
    [onFiles],
  )
  return { isOver, handlers: { onDragEnter, onDragOver, onDragLeave, onDrop } }
}

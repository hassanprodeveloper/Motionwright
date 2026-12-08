import { useEffect, useState } from 'react'
import { invoke } from './ipc'

/** Free bytes on the data volume, read once when the page opens (no polling). Null until known. */
export function useFreeDisk(): number | null {
  const [free, setFree] = useState<number | null>(null)
  useEffect(() => {
    void invoke('machine:info')
      .then((m) => setFree(m.freeDiskBytes))
      .catch(() => setFree(null))
  }, [])
  return free
}

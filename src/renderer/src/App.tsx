import { useEffect, useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { invoke } from './lib/ipc'

type Info = Awaited<ReturnType<typeof getInfo>>
const getInfo = () => invoke('app:getInfo')

export function App() {
  const [info, setInfo] = useState<Info | null>(null)
  const [reply, setReply] = useState<string>('')

  useEffect(() => {
    void getInfo().then(setInfo)
  }, [])

  return (
    <main style={{ padding: 24 }}>
      <h1>{info ? `${info.name} v${info.version}` : 'Loading…'}</h1>
      <p>Platform: {info?.platform ?? '…'}</p>
      <Button
        label="Ping main process"
        onClick={() => void invoke('app:ping', { message: 'hello' }).then((r) => setReply(r.reply))}
      />
      {reply && <p>{reply}</p>}
    </main>
  )
}

import { useEffect, useState } from 'react'
import { Collapsible } from '@astryxdesign/core/Collapsible'
import { Markdown } from '@astryxdesign/core/Markdown'
import { Text } from '@astryxdesign/core/Text'
import { invoke } from '../lib/ipc'

/** The design brief of the generation, read-only, opened on demand (editing and copying stay in "Copy design"). */
export function BriefSection({ generationId }: { generationId: string }) {
  const [isOpen, setOpen] = useState(false)
  const [markdown, setMarkdown] = useState<string | undefined>()
  const [hasFailed, setFailed] = useState(false)
  useEffect(() => {
    if (!isOpen || markdown !== undefined) return
    let isCurrent = true
    void invoke('brief:build', { id: generationId })
      .then((r) => isCurrent && setMarkdown(r.markdown))
      .catch(() => isCurrent && setFailed(true))
    return () => {
      isCurrent = false
    }
  }, [isOpen, markdown, generationId])
  return (
    <Collapsible
      isOpen={isOpen}
      onOpenChange={setOpen}
      chevronPosition="start"
      trigger={
        <Text type="label" weight="semibold">
          Design brief
        </Text>
      }
    >
      {hasFailed && <Text type="supporting">Could not build the design brief.</Text>}
      {markdown !== undefined && <Markdown density="compact">{markdown}</Markdown>}
      {markdown === undefined && !hasFailed && <Text type="supporting">Loading…</Text>}
    </Collapsible>
  )
}

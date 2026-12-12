import { useState, type ReactNode } from 'react'
import { Badge } from '@astryxdesign/core/Badge'
import { Banner } from '@astryxdesign/core/Banner'
import { Button } from '@astryxdesign/core/Button'
import { HStack } from '@astryxdesign/core/HStack'
import { List, ListItem } from '@astryxdesign/core/List'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { OutputRef } from '@shared/outputs'
import { rollbackPrompt } from '../../lib/gallery/gallery-view'
import { useOutputDetail } from '../../lib/gallery/use-output-detail'
import { formatBytes } from '../../lib/storage/storage-view'
import { useFailure } from '../../lib/use-failure'
import { AppModal } from '../AppModal'
import { ErrorState } from '../states/ErrorState'
import { OutputPreview } from './OutputPreview'

type Props = {
  outputRef: OutputRef
  onClose: () => void
  onExport: (versionId: string) => void
  onOpenSession: (sessionId: string) => void
}

/**
 * The Gallery detail (spec 053 AC-4, 13, 49): a large preview of the picked version, every version with
 * View, Export and "Make current" (rollback, asked first), and a link to the chat that made it.
 */
export function OutputDetailDialog({ outputRef, onClose, onExport, onOpenSession }: Props) {
  const d = useOutputDetail(outputRef)
  const { failure, run, clear } = useFailure()
  const [picked, setPicked] = useState<string>()
  const [rollTo, setRollTo] = useState<string>()
  const detail = d.detail
  const shown = picked ?? detail?.output.current ?? ''
  const ids = detail?.versions.map((v) => v.id) ?? []
  let body: ReactNode
  if (d.error) body = <ErrorState message={d.error} onRetry={() => void d.retry()} />
  else if (detail === null)
    body = <Text color="secondary">This output is gone. It may be in the trash.</Text>
  else
    body = (
      <Stack gap={3}>
        {failure && <Banner status="error" title={failure} isDismissable onDismiss={clear} />}
        {rollTo && <Banner status="warning" title={rollbackPrompt(ids, rollTo)} />}
        <OutputPreview
          detail={detail}
          versionId={shown}
          size="detail"
          onExport={() => onExport(shown)}
        />
        <List hasDividers>
          {[...(detail?.versions ?? [])].reverse().map((v) => (
            <ListItem
              key={v.id}
              label={v.id}
              description={[new Date(v.createdAt).toLocaleString(), formatBytes(v.bytes), v.note]
                .filter(Boolean)
                .join(' · ')}
              endContent={
                <HStack gap={1} vAlign="center">
                  {v.isCurrent && <Badge label="Current" />}
                  <Button
                    label="View"
                    variant="ghost"
                    isDisabled={v.id === shown}
                    onClick={() => setPicked(v.id)}
                  />
                  <Button label="Export" variant="ghost" onClick={() => onExport(v.id)} />
                  {!v.isCurrent && (
                    <Button label="Make current" variant="ghost" onClick={() => setRollTo(v.id)} />
                  )}
                </HStack>
              }
            />
          ))}
        </List>
      </Stack>
    )
  const footer = rollTo ? (
    <>
      <Button
        label={`Make ${rollTo} current`}
        variant="destructive"
        onClick={() => {
          const to = rollTo
          setRollTo(undefined)
          setPicked(to)
          void run(d.rollback(to))
        }}
      />
      <Button label="Cancel" variant="ghost" onClick={() => setRollTo(undefined)} />
    </>
  ) : (
    <>
      <Button
        label="Open chat"
        variant="ghost"
        onClick={() => onOpenSession(outputRef.sessionId)}
      />
      <Button label="Close" onClick={onClose} />
    </>
  )
  return (
    <AppModal
      isOpen
      onClose={onClose}
      title={detail?.output.title ?? 'Output'}
      footer={footer}
      width="min(56rem, 92vw)"
    >
      {body}
    </AppModal>
  )
}

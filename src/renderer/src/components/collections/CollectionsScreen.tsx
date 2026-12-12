import type { ReactNode } from 'react'
import { Banner } from '@astryxdesign/core/Banner'
import { Stack } from '@astryxdesign/core/Stack'
import { useCollections } from '../../lib/collections/use-collections'
import { useFailure } from '../../lib/use-failure'
import { PageHeader } from '../PageHeader'
import { ErrorState } from '../states/ErrorState'
import { LoadingState } from '../states/LoadingState'
import { CollectionsPage } from './CollectionsPage'

/** Collections page (spec 053 AC-14–16, 44): `collections:*`; opening one shows its outputs in the Gallery. */
export function CollectionsScreen(props: { onOpen: (collectionId: string) => void }): ReactNode {
  const c = useCollections()
  const { failure, run, clear } = useFailure()
  return (
    <Stack gap={2}>
      <PageHeader title="Collections" />
      {failure && <Banner status="error" title={failure} isDismissable onDismiss={clear} />}
      {c.error ? (
        <ErrorState message={c.error} onRetry={() => void c.retry()} />
      ) : !c.isLoaded ? (
        <LoadingState />
      ) : (
        <CollectionsPage
          collections={c.collections}
          onOpen={props.onOpen}
          onCreate={(name) => void run(c.create(name))}
          onRename={(id, name) => void run(c.rename(id, name))}
          onDelete={(id, items) => void run(c.remove(id, items))}
        />
      )}
    </Stack>
  )
}

import { useState, type ReactNode } from 'react'
import { Banner } from '@astryxdesign/core/Banner'
import { Button } from '@astryxdesign/core/Button'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import type { Memory } from '@shared/memory'
import { groupByKind, searchMemories } from '../../lib/memory/memory-view'
import { useMemory } from '../../lib/memory/use-memory'
import { screenState } from '../../lib/screen-state'
import { PageHeader } from '../PageHeader'
import { DataState } from '../states/DataState'
import { SettingsCard } from '../settings/SettingsCard'
import { AppModal } from '../AppModal'
import { MemoryEditDialog } from './MemoryEditDialog'
import { MemoryRow } from './MemoryRow'

type Confirm = { kind: 'one'; memory: Memory } | { kind: 'all' } | null

/**
 * Memory page (spec 055 AC-10): what the agent remembers about you, grouped by kind, with search, edit,
 * delete and delete-all (asks first). Everything stays on this computer.
 */
export function MemoryPage(): ReactNode {
  const m = useMemory()
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState<Memory | null>(null)
  const [confirm, setConfirm] = useState<Confirm>(null)
  const [failure, setFailure] = useState<string | null>(null)
  const shown = searchMemories(m.memories, query)
  const state = screenState({ isLoaded: m.isLoaded, error: m.error, count: m.memories.length })
  const run = (work: Promise<void>): void => {
    setFailure(null)
    work.catch((e: unknown) => setFailure(e instanceof Error ? e.message : 'Something went wrong.'))
  }
  return (
    <Stack gap={4}>
      <PageHeader
        title="Memory"
        subtitle="What the agent remembers about you. It stays on this computer and is sent only to the agent in your chats."
        actions={
          m.memories.length > 0 && (
            <Button
              label="Delete all"
              variant="ghost"
              onClick={() => setConfirm({ kind: 'all' })}
            />
          )
        }
      />
      {failure && (
        <Banner status="error" title={failure} isDismissable onDismiss={() => setFailure(null)} />
      )}
      {m.problems.length > 0 && (
        <Banner
          status="warning"
          title={`${m.problems.length} memory file(s) could not be read and are skipped.`}
          description={m.problems.map((p) => p.file).join(', ')}
        />
      )}
      <DataState
        state={state}
        error={m.error}
        onRetry={() => void m.retry()}
        empty={{
          title: 'Nothing remembered yet',
          description: 'Tell the agent "remember that ..." in a chat and it shows up here.',
        }}
      >
        <TextInput label="Search memory" startIcon="search" value={query} onChange={setQuery} />
        {shown.length === 0 && <Text type="supporting">No memory matches.</Text>}
        {groupByKind(shown).map((g) => (
          <SettingsCard key={g.kind} title={g.label}>
            {g.items.map((item) => (
              <div key={item.id} style={{ padding: 'var(--spacing-3) var(--spacing-4)' }}>
                <MemoryRow
                  memory={item}
                  onEdit={setEditing}
                  onDelete={(memory) => setConfirm({ kind: 'one', memory })}
                />
              </div>
            ))}
          </SettingsCard>
        ))}
      </DataState>
      <MemoryEditDialog
        memory={editing}
        onClose={() => setEditing(null)}
        onSave={(edit) => {
          setEditing(null)
          run(m.edit(edit))
        }}
      />
      <AppModal
        isOpen={confirm !== null}
        onClose={() => setConfirm(null)}
        title={confirm?.kind === 'all' ? 'Delete all memory?' : 'Delete this memory?'}
        footer={
          <>
            <Button
              label={confirm?.kind === 'all' ? 'Delete all' : 'Delete'}
              variant="destructive"
              onClick={() => {
                const c = confirm
                setConfirm(null)
                if (c) run(c.kind === 'all' ? m.clear() : m.remove(c.memory.id))
              }}
            />
            <Button label="Cancel" variant="ghost" onClick={() => setConfirm(null)} />
          </>
        }
      >
        <Text>
          {confirm?.kind === 'all'
            ? 'The agent forgets everything it remembers about you. This cannot be undone.'
            : `The agent forgets “${confirm?.kind === 'one' ? confirm.memory.title : ''}”.`}
        </Text>
      </AppModal>
    </Stack>
  )
}

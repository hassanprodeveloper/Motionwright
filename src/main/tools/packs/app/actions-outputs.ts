import type { ActionDef } from './types'
import { nameOf } from './util'

const outputName = (input: Record<string, unknown>, invoke: Parameters<ActionDef['say']>[1]) =>
  nameOf(
    invoke,
    'outputs:get',
    { sessionId: input['sessionId'], outputId: input['outputId'] },
    'title',
    'this output',
  )

/** `app_outputs`: outputs and collections (AC-6). Deleting, rolling back and exporting ask first. */
export const OUTPUT_ACTIONS: Record<string, ActionDef> = {
  list_outputs: {
    channel: 'outputs:list',
    tier: 'safe',
    hint: '{ kind?, collectionId?, sessionId?, search? }',
    say: () => 'List outputs',
  },
  search_outputs: {
    channel: 'outputs:list',
    tier: 'safe',
    hint: '{ search, kind? }',
    say: () => 'Search outputs',
  },
  get_output: {
    channel: 'outputs:get',
    tier: 'safe',
    hint: '{ sessionId, outputId }',
    say: () => 'Read one output',
  },
  rename_output: {
    channel: 'outputs:rename',
    tier: 'safe',
    hint: '{ sessionId, outputId, title }',
    say: () => 'Rename an output',
  },
  restore_output: {
    channel: 'outputs:restore',
    tier: 'safe',
    hint: '{ trashId }',
    say: () => 'Bring an output back from the trash',
  },
  delete_output: {
    channel: 'outputs:delete',
    tier: 'confirm',
    hint: '{ sessionId, outputId }',
    say: async (input, invoke) =>
      `Move ${await outputName(input, invoke)} to the trash. You can restore it from Storage for a while.`,
  },
  rollback_output: {
    channel: 'outputs:rollback',
    tier: 'confirm',
    hint: '{ sessionId, outputId, to }',
    say: async (input, invoke) =>
      `Go back to version ${String(input['to'])} of ${await outputName(input, invoke)}. Newer versions go to the trash.`,
  },
  export_output: {
    channel: 'outputs:export',
    tier: 'confirm',
    hint: '{ sessionId, outputId, versionId? }',
    say: async (input, invoke) =>
      `Copy ${await outputName(input, invoke)} to a folder you choose, outside the app.`,
  },
  list_collections: {
    channel: 'collections:list',
    tier: 'safe',
    say: () => 'List collections',
  },
  create_collection: {
    channel: 'collections:create',
    tier: 'safe',
    hint: '{ name }',
    say: () => 'Create a collection',
  },
  rename_collection: {
    channel: 'collections:rename',
    tier: 'safe',
    hint: '{ id, name }',
    say: () => 'Rename a collection',
  },
  add_to_collection: {
    channel: 'collections:addOutputs',
    tier: 'safe',
    hint: '{ id, outputs: [{ sessionId, outputId }] }',
    say: () => 'Add outputs to a collection',
  },
  remove_from_collection: {
    channel: 'collections:removeOutputs',
    tier: 'safe',
    hint: '{ id, outputs: [{ sessionId, outputId }] }',
    say: () => 'Take outputs out of a collection',
  },
  delete_collection: {
    channel: 'collections:delete',
    tier: 'confirm',
    hint: '{ id, items: "keep" | "trash" }',
    say: (input) =>
      input['items'] === 'trash'
        ? 'Move this collection and all of its outputs to the trash.'
        : 'Move this collection to the trash. Its outputs stay in the gallery.',
  },
}

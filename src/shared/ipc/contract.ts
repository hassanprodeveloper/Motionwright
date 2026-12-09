import { z } from 'zod'
import { BrandAssetRef, BrandKit, BrandKitInput, BrandRef, BrandUsage } from '../brand'
import { brandSessionContract } from './contract-brandsession'
import { DestinationPreset } from '../presets/schema'
import { ClaudeStatus } from '../claude'
import { MessageBlock, UserMessage } from '../blocks'
import { ChatEvent } from '../chat'
import { BRIEF_MAX, BriefCheck } from '../design-brief'
import { DestinationId, Generation, Kind } from '../generation'
import { GalleryItem, RenameInput, TrashId } from '../gallery'
import { EntryName, LibraryEntry, LibraryName, LibraryRef, LibraryView } from '../library'
import { MachineInfo, ModuleView } from '../modules'
import { Settings } from '../settings'
import { ExportProgress } from '../storage'
import { collectionsContract } from './contract-collections'
import { storageContract } from './contract-storage'
import { Version, VersionDetail, VersionId } from '../version'

/** Source of truth for every IPC channel, named `<domain>:<action>`; add one here first. */
export const ipcContract = {
  'app:getInfo': {
    input: z.void(),
    output: z.object({ name: z.string(), version: z.string(), platform: z.string() }),
  },
  'app:ping': {
    input: z.object({ message: z.string().min(1) }),
    output: z.object({ reply: z.string() }),
  },
  'claude:status': { input: z.void(), output: ClaudeStatus },
  'claude:recheck': { input: z.void(), output: ClaudeStatus },
  'claude:login': { input: z.void(), output: ClaudeStatus },
  'claude:install': { input: z.void(), output: ClaudeStatus },
  'claude:update': { input: z.void(), output: ClaudeStatus },
  'claude:openTerminal': { input: z.void(), output: z.void() },
  'claude:installCommand': { input: z.void(), output: z.string().nullable() },
  'settings:get': { input: z.void(), output: Settings },
  'generations:create': {
    input: z.object({
      kind: Kind,
      destination: DestinationId,
      title: z.string().trim().min(1).optional(),
      /** A pasted design brief to start from (spec 014). Checked before anything is created. */
      designBrief: z.string().max(BRIEF_MAX).optional(),
      /** Start inside this collection: it fixes the destination and passes on its kit and brief (spec 015). */
      collectionId: z.uuid().optional(),
    }),
    output: Generation,
  },
  'generations:list': { input: z.void(), output: z.array(Generation) },
  'generations:get': { input: z.object({ id: z.uuid() }), output: Generation.nullable() },
  'chat:open': { input: z.object({ id: z.uuid() }), output: z.array(MessageBlock) },
  'chat:send': { input: z.object({ id: z.uuid(), message: UserMessage }), output: z.void() },
  'chat:retry': { input: z.object({ id: z.uuid() }), output: z.void() },
  'chat:cancel': { input: z.object({ id: z.uuid() }), output: z.void() },
  'render:cancel': { input: z.object({ id: z.uuid() }), output: z.void() },
  'render:retry': { input: z.object({ id: z.uuid() }), output: z.void() },
  'versions:list': { input: z.object({ id: z.uuid() }), output: z.array(Version) },
  'versions:detail': {
    input: z.object({ id: z.uuid(), versionId: VersionId }),
    output: VersionDetail,
  },
  /** Makes `to` current, moves newer versions to the trash and returns the versions that remain. */
  'versions:rollback': {
    input: z.object({ id: z.uuid(), to: VersionId }),
    output: z.array(Version),
  },
  'gallery:list': { input: z.object({}), output: z.array(GalleryItem) },
  'gallery:rename': { input: RenameInput, output: GalleryItem },
  /** Opens a save dialog in main; `saved` is false when the user cancels. */
  'gallery:export': {
    input: z.object({ id: z.uuid(), versionId: VersionId.optional() }),
    output: z.object({ saved: z.boolean() }),
  },
  /** Moves the generation to the trash. Throws while a turn or render runs. */
  'gallery:delete': { input: z.object({ id: z.uuid() }), output: z.object({ trashId: TrashId }) },
  'gallery:restore': { input: z.object({ trashId: TrashId }), output: GalleryItem },
  'library:list': { input: z.object({ library: LibraryName }), output: LibraryView },
  /** Opens the file dialog in main and copies the chosen file; null when cancelled. */
  'library:import': { input: z.object({ library: LibraryName }), output: LibraryEntry.nullable() },
  'library:rename': {
    input: LibraryRef.extend({ name: EntryName }),
    output: LibraryEntry,
  },
  /** How many generations use the entry, so delete can warn first. */
  'library:usage': { input: LibraryRef, output: z.object({ count: z.number().int() }) },
  'library:delete': { input: LibraryRef, output: z.void() },
  'library:previewUrl': { input: LibraryRef, output: z.string().nullable() },
  'presets:list': { input: z.void(), output: z.array(DestinationPreset) },
  /** With `generationId` the preset the generation was made with (its snapshot), else the current one. */
  'presets:get': {
    input: z.object({ destination: DestinationId, generationId: z.uuid().optional() }),
    output: DestinationPreset,
  },
  'brand:list': { input: z.void(), output: z.array(BrandKit) },
  'brand:get': { input: BrandRef, output: BrandKit.nullable() },
  'brand:create': { input: BrandKitInput, output: BrandKit },
  'brand:update': { input: BrandKitInput.extend(BrandRef.shape), output: BrandKit },
  /** Copies the kit and its files as "Copy of <name>". */
  'brand:duplicate': { input: BrandRef, output: BrandKit },
  /** Opens the file dialog in main; null when cancelled. */
  'brand:importAsset': { input: BrandAssetRef, output: BrandKit.nullable() },
  'brand:clearAsset': { input: BrandAssetRef, output: BrandKit },
  /** Titles of the generations using the kit, so delete can say what depends on it. */
  'brand:usage': { input: BrandRef, output: BrandUsage },
  /** Moves the kit's folder to the trash. */
  'brand:delete': { input: BrandRef, output: z.void() },
  /** The style packs the editor can offer (id and name). */
  'brand:styles': {
    input: z.void(),
    output: z.array(z.object({ id: z.string(), name: z.string() })),
  },
  'brand:assetUrl': { input: BrandAssetRef, output: z.string().nullable() },
  /** Web research on or off for the whole app (spec 011). */
  'settings:setResearch': { input: z.object({ enabled: z.boolean() }), output: Settings },
  /** Per-generation switch; turning it on is refused while the global switch is off. */
  'generations:setResearch': {
    input: z.object({ id: z.uuid(), enabled: z.boolean() }),
    output: z.void(),
  },
  /** This generation's own switch (the app switch is in `settings:get`). Added so the chat header can show it. */
  'generations:research': {
    input: z.object({ id: z.uuid() }),
    output: z.object({ enabled: z.boolean() }),
  },
  /** Opens a source in the default browser; main allows only addresses saved for that generation. */
  'research:openSource': { input: z.object({ id: z.uuid(), url: z.string() }), output: z.void() },
  /** The design brief of a generation as Markdown, built from its saved state (spec 014). */
  'brief:build': { input: z.object({ id: z.uuid() }), output: z.object({ markdown: z.string() }) },
  /** Opens a save dialog in main for the brief as a .md file; `saved` is false when cancelled. */
  'brief:save': {
    input: z.object({ id: z.uuid(), markdown: z.string().max(BRIEF_MAX).optional() }),
    output: z.object({ saved: z.boolean() }),
  },
  /** Checks pasted text without changing anything: which part failed, or a one-line summary. */
  'brief:validate': { input: z.object({ markdown: z.string() }), output: BriefCheck },
  /** Applies a pasted brief to an existing generation (chat paste); returns what was left out. */
  'brief:apply': {
    input: z.object({ id: z.uuid(), markdown: z.string().max(BRIEF_MAX) }),
    output: z.object({ notices: z.array(z.string()) }),
  },
  'machine:info': { input: z.void(), output: MachineInfo },
  'modules:list': { input: z.void(), output: z.array(ModuleView) },
  'modules:install': { input: z.object({ id: z.string() }), output: ModuleView },
  'modules:cancel': { input: z.object({ id: z.string() }), output: z.void() },
  'modules:repair': { input: z.object({ id: z.string() }), output: ModuleView },
  'modules:recheckAll': { input: z.void(), output: z.array(ModuleView) },
  /** Deletes a downloaded module's files; refused for bundled modules and while a job runs. */
  'modules:remove': { input: z.object({ id: z.string() }), output: ModuleView },
  ...brandSessionContract,
  ...storageContract,
  ...collectionsContract,
} as const

/** Events pushed from main to the renderer. Naming: `<domain>:<event>`. */
export const ipcEvents = {
  'claude:statusChanged': ClaudeStatus,
  'modules:changed': ModuleView,
  'chat:event': ChatEvent,
  'storage:exportProgress': ExportProgress,
} as const

export type IpcEvent = keyof typeof ipcEvents
export type IpcEventPayload<E extends IpcEvent> = z.output<(typeof ipcEvents)[E]>

export type IpcContract = typeof ipcContract
export type IpcChannel = keyof IpcContract
export type IpcInput<C extends IpcChannel> = z.input<IpcContract[C]['input']>
export type IpcOutput<C extends IpcChannel> = z.output<IpcContract[C]['output']>

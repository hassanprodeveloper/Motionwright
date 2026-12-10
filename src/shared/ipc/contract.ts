import { z } from 'zod'
import { BrandAssetRef, BrandKit, BrandKitInput, BrandRef, BrandUsage } from '../brand'
import { brandSessionContract } from './contract-brandsession'
import { DestinationPreset } from '../presets/schema'
import { ClaudeStatus, ClaudeUsage } from '../claude'
import { MessageBlock, UserMessage } from '../blocks'
import { SendMode } from '../blocks-stream'
import { ChatEvent } from '../chat'
import { BRIEF_MAX } from '../design-brief'
import { activityContract } from './contract-activity'
import { appDataContract } from './contract-appdata'
import { briefContract } from './contract-brief'
import { coreContract } from './contract-core'
import { diagnosticsContract } from './contract-diagnostics'
import { fontsContract } from './contract-fonts'
import { DestinationId, Generation, Kind } from '../generation'
import { GalleryItem, RenameInput, TrashId } from '../gallery'
import { EntryName, LibraryEntry, LibraryName, LibraryRef, LibraryView } from '../library'
import { ModuleView } from '../modules'
import { modulesContract } from './contract-modules'
import { Settings } from '../settings'
import { ExportProgress } from '../storage'
import { attachmentsContract } from './contract-attachments'
import { collectionsContract } from './contract-collections'
import { mediaContract } from './contract-media'
import { storageContract } from './contract-storage'
import { voiceoverContract } from './contract-voiceover'
import { voicesContract } from './contract-voices'
import { Version, VersionDetail, VersionId } from '../version'

/** Source of truth for every IPC channel, named `<domain>:<action>`; add one here first. */
export const ipcContract = {
  ...coreContract,
  ...appDataContract,
  ...voicesContract,
  ...activityContract,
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
  'chat:send': {
    input: z.object({ id: z.uuid(), message: UserMessage, mode: SendMode.optional() }),
    output: z.void(),
  },
  'chat:cancelQueued': {
    input: z.object({ id: z.uuid(), queuedId: z.string().min(1) }),
    output: z.void(),
  },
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
  /** Platform assistant on or off for the whole app (spec 017). */
  'settings:setPlatform': {
    input: z.object({ platform: z.literal('youtube'), enabled: z.boolean() }),
    output: Settings,
  },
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
  ...modulesContract,
  ...brandSessionContract,
  ...storageContract,
  ...voiceoverContract,
  ...briefContract,
  ...collectionsContract,
  ...attachmentsContract,
  ...mediaContract,
  ...diagnosticsContract,
  ...fontsContract,
} as const

/** Events pushed from main to the renderer. Naming: `<domain>:<event>`. */
export const ipcEvents = {
  'claude:statusChanged': ClaudeStatus,
  'claude:usageChanged': ClaudeUsage,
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

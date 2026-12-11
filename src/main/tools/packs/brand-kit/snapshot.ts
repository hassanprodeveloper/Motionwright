import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { BrandKit } from '@shared/brand-kit'
import type { Output } from '@shared/outputs'
import type { ToolContext } from '../../types'
import { workDir } from '../../../verify/workspace'
import { KIT_SNAPSHOT } from './kit-adapters'

/** The part of a tool context the snapshot needs (the IPC buttons build it from the services). */
export type SnapshotCtx = Pick<ToolContext, 'sessionDir' | 'outputs'> & { session: { id: string } }

/** `work/brand/<id>/kit.json`, relative to the session folder (the version `source`). */
export const snapshotSource = (kitId: string): string => `work/brand/${kitId}/${KIT_SNAPSHOT}`

/** Writes the kit as `<session>/work/brand/<id>/kit.json`; returns the absolute path. */
async function writeSnapshot(ctx: SnapshotCtx, kit: BrandKit): Promise<string> {
  const dir = workDir(ctx.sessionDir, 'brand', kit.id)
  await mkdir(dir, { recursive: true })
  const file = join(dir, KIT_SNAPSHOT)
  await writeFile(file, JSON.stringify(kit, null, 2))
  return file
}

/** This session's brand-kit output for the kit, found by the version source. */
async function outputFor(ctx: SnapshotCtx, kitId: string): Promise<Output | undefined> {
  const source = snapshotSource(kitId)
  const outputs = await ctx.outputs.list(ctx.session.id)
  return outputs.find(
    (o) => o.kind === 'brand-kit' && o.versions.some((v) => v.source?.includes(source)),
  )
}

/**
 * Snapshots the kit as a new version of this session's brand-kit output, creating the output (v1) when the
 * session has none for the kit. Returns the handle.
 */
export async function snapshotKit(
  ctx: SnapshotCtx,
  kit: BrandKit,
  note: string,
): Promise<{ outputId: string; versionId: string }> {
  const file = await writeSnapshot(ctx, kit)
  const meta = { note, source: [snapshotSource(kit.id)] }
  const existing = await outputFor(ctx, kit.id)
  const output = existing
    ? await ctx.outputs.addVersion(
        { sessionId: ctx.session.id, outputId: existing.id },
        [file],
        meta,
      )
    : await ctx.outputs.create({
        sessionId: ctx.session.id,
        kind: 'brand-kit',
        title: kit.name.slice(0, 80),
        files: [file],
        meta,
      })
  return { outputId: output.id, versionId: output.current }
}

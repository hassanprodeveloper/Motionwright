import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { agentTools } from '@shared/agent-tools'
import type { ToolHost, ToolResult } from '../agent/port'
import type { AudioLive } from '../audio/live'
import { writeCompositionFiles } from '../agent/write-files'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gateComposition } from '../presets/gate'
import { presetFor } from '../presets/of-generation'
import { createGuardPass } from './guard-pass'
import { runRender } from './run'
import { runStill } from './run-still'
import type { BuildDeps } from './run'

/** How many times a failed render is handed back to the agent in the same turn before the user sees an error. */
export const MAX_FIXES = 2

type Deps = BuildDeps & {
  id: string
  isPlanApproved: () => Promise<boolean>
  /** What the user asked for in this turn when it edits an existing version. */
  request?: string
  /** The turn's cancel signal and progress line, lent to the long audio tools (spec 038). */
  audioLive?: AudioLive
  /** Called when the fix attempts ran out and an error block was shown. */
  onGaveUp: (stage: 'draft') => void
}

const ok = (message: string): ToolResult => ({ ok: true, message })
const fail = (error: string): ToolResult => ({ ok: false, error })

/**
 * The agent's build tools for one turn: write_files, render (the draft) and the audio tools. A failed render goes back to
 * the agent as the tool result so it can fix the composition in the same turn, up to MAX_FIXES times.
 */
export function createBuildSession(deps: Deps): Pick<ToolHost, 'call'> {
  const { id } = deps
  let failures = 0

  async function gate(): Promise<ToolResult | undefined> {
    if (!(await deps.isPlanApproved()))
      return fail(
        'The plan is not approved yet. Show the plan and wait for the user to approve it.',
      )
    return undefined
  }

  const guardPass = createGuardPass({
    guards: deps.guards,
    compositionDir: () => deps.versions.compositionDir(id),
    target: async () => {
      const g = await deps.generations.get(id)
      return { kind: g?.kind ?? 'video', canvas: (await presetFor(deps.generations, id))?.canvas }
    },
  })

  /** The agent gets a refusal back like a failed render, and it counts as a fix attempt. */
  async function refuse(error: string): Promise<ToolResult> {
    failures += 1
    if (failures <= MAX_FIXES)
      return fail(`${error}\nFix the composition with write_files, then call render again.`)
    await deps.add(id, { type: 'error', id: randomUUID(), message: error, canRetry: true })
    deps.onGaveUp('draft')
    return fail(
      'The render failed again. The user has been shown the error. Stop now and do not call render again.',
    )
  }

  async function draft(): Promise<ToolResult> {
    const preset = await presetFor(deps.generations, id)
    const index = join(deps.versions.compositionDir(id), 'index.html')
    if (preset?.kind === 'video' && existsSync(index)) {
      const refusal = gateComposition(preset, readFileSync(index, 'utf8'))
      if (refusal) return refuse(refusal)
    }
    const pass = existsSync(join(deps.versions.compositionDir(id), 'index.html'))
      ? await guardPass()
      : {}
    if ('block' in pass) return fail(pass.block)
    const kind = (await deps.generations.get(id))?.kind ?? 'video'
    const out =
      kind === 'video'
        ? await runRender(deps, id, 'draft', deps.request, pass.checks)
        : await runStill(deps, id, kind, deps.request, pass.checks)
    if (out.state === 'done')
      return ok(
        kind === 'video'
          ? 'The draft is rendered and shown to the user. Stop now: tell the user in one short line to watch it and approve it or ask for changes. Do not render again.'
          : 'The export is saved and shown to the user. Stop now: tell the user in one short line to look at it and ask for any changes. Do not render again.',
      )
    if (out.state === 'cancelled')
      return fail('The user cancelled the render. Stop and wait for the user.')
    failures += 1
    if (failures <= MAX_FIXES) {
      await deps.patch(id, out.blockId, {
        state: 'retrying',
        label: `Fixing and retrying (${failures} of ${MAX_FIXES})`,
      })
      return fail(
        `The ${kind === 'video' ? 'render' : 'export'} failed:\n${out.error}\nFix the composition with write_files, then call render again.`,
      )
    }
    await deps.patch(id, out.blockId, { state: 'failed', label: '' })
    await deps.add(id, {
      type: 'error',
      id: randomUUID(),
      message: `The ${kind === 'video' ? 'video' : 'export'} could not be completed: ${out.error}`,
      canRetry: true,
    })
    deps.onGaveUp('draft')
    return fail(
      'The render failed again. The user has been shown the error. Stop now and do not call render again.',
    )
  }

  return {
    call: async (name, raw) => {
      const blocked = await gate()
      if (blocked) return blocked
      if (name === 'render') return draft()
      if (name === 'make_voiceover' || name === 'make_music') {
        if ((await deps.generations.get(id))?.kind !== 'video')
          return fail('Voiceover and music are only for videos.')
        const audio = deps.audio?.(id, deps.audioLive)
        return audio ? audio.call(name, raw) : fail('Audio is not available yet.')
      }
      const parsed = agentTools.write_files.safeParse(raw)
      if (!parsed.success) return fail(z.prettifyError(parsed.error))
      const r = await writeCompositionFiles(deps.versions.compositionDir(id), parsed.data.files)
      return r.ok ? ok(`Wrote ${r.written.join(', ')}.`) : fail(r.error)
    },
  }
}

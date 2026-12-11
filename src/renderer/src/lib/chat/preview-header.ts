import type { OutputDetail } from '@shared/assets/gallery'

export type PreviewHeaderView = {
  title: string
  kind: string
  /** ISO time of the last update; absent while the detail loads. */
  updatedAt?: string
  versions: { id: string; label: string; isOpen: boolean }[]
  /** The open version's main file path, relative to the output folder; absent while loading. */
  copyText?: string
}

/**
 * AC-4: what the preview panel header shows for one open version: title, kind, update time, the version
 * menu rows (newest first, current marked) and the text copy puts on the clipboard. Rollback stays in the
 * output page, so the menu only switches.
 */
export function previewHeaderView(
  open: { title: string; versionId: string; kind: string },
  detail: OutputDetail | null | undefined,
): PreviewHeaderView {
  if (!detail) return { title: open.title, kind: open.kind, versions: [] }
  const versions = [...detail.versions].reverse().map((v) => ({
    id: v.id,
    label: v.isCurrent ? `${v.id} (current)` : v.id,
    isOpen: v.id === open.versionId,
  }))
  const file = detail.output.versions.find((v) => v.id === open.versionId)?.files[0]
  return {
    title: detail.output.title,
    kind: detail.output.kind,
    updatedAt: detail.output.updatedAt,
    versions,
    ...(file ? { copyText: file } : {}),
  }
}

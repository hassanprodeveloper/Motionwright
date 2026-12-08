export type StripView = {
  index: number
  file: string
  label: string
  canPrev: boolean
  canNext: boolean
}

/** What the slide strip shows for file `index` of a slider or a PDF's page previews. The index is kept inside the files. */
export function stripView(
  files: readonly string[],
  index: number,
  media: 'slider' | 'pdf',
): StripView {
  const at = Math.min(Math.max(index, 0), Math.max(files.length - 1, 0))
  const unit = media === 'pdf' ? 'Page' : 'Slide'
  return {
    index: at,
    file: files[at] ?? '',
    label: `${unit} ${at + 1} of ${files.length}`,
    canPrev: at > 0,
    canNext: at < files.length - 1,
  }
}

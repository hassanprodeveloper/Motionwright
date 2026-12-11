/** Words for the "Add voice" panel (spec 038). No engine words: the user adds a voice and uses it. */
export const RIGHTS_LABEL = 'I have the right to use this voice'
export const WATERMARK_NOTE = 'Motionwright adds an inaudible watermark to generated speech.'
export const CLIP_HINT =
  'A clean 10 to 20 second clip of one person talking works best. Use a wav, mp3 or m4a file of 5 to 30 seconds.'
export const MY_VOICES_EMPTY =
  'No voice of your own yet. Add a short clip of someone talking and use that voice in your videos.'

/** The file's own name without its folder, for showing what was picked. */
export const fileNameOf = (path: string): string => path.split(/[\\/]/).at(-1) ?? path

/** What is still missing before the voice can be added, in plain words; undefined when it is ready. */
export function addProblem(input: {
  path: string | undefined
  rights: boolean
}): string | undefined {
  if (!input.path) return 'Choose a file first.'
  if (!input.rights) return 'Confirm you have the right to use this voice.'
  return undefined
}

/** A name taken from the file when the user did not type one. */
export const defaultNameOf = (path: string): string =>
  fileNameOf(path)
    .replace(/\.[^.]+$/, '')
    .slice(0, 60)

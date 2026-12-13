import type { Requirement, ToolManifest } from '@shared/tools/manifest'

const FFMPEG: Requirement[] = [
  { kind: 'module', id: 'ffmpeg' },
  { kind: 'module', id: 'ffprobe' },
]

export const videoTranscribe: ToolManifest = {
  pack: 'video',
  version: '1.0.0',
  core: false,
  risk: 'local',
  name: 'video_transcribe',
  label: 'Transcribing the recording',
  summary:
    "Transcribe the speech in the user's own video or audio recording with word times (offline), for b-roll or captions.",
  description:
    'Queues a job on the render lane that pulls the sound out of an uploaded video (an @-mention or library video, or a video output) and transcribes it with the speech-to-text module, offline. End your turn; you are resumed with the lines and their start and end seconds, and an audio output whose timings.json carries every word time (pass it as audio to video_write for word-timed captions). Needs the speech-to-text module; if it is missing the error says how to install it.',
  keywords: [
    'transcribe',
    'transcript',
    'speech to text',
    'talking head',
    'recording',
    'what is said',
    'word timing',
    'my video',
  ],
  examples: [
    'transcribe my talking head video',
    'what does the speaker say and when',
    'get word times from my recording',
  ],
  requires: FFMPEG,
  async: true,
}

export const videoBroll: ToolManifest = {
  pack: 'video',
  version: '1.0.0',
  core: false,
  risk: 'local',
  name: 'video_broll',
  label: 'Adding b-roll to the footage',
  summary:
    "Lay motion graphics over the user's own talking-head video at chosen times, keeping the original sound; saves an MP4.",
  description:
    'Queues a job on the render lane that composites a rendered graphics video (overlay, a video_render_final output as long as the footage) over the footage (source) in the given placements, and returns { jobId, position }; end your turn. Each placement { start, end, mode, position? } is in seconds of the footage: cutaway covers the speaker full frame, overlay shows a 40% width card in a corner (or full frame with position full, for graphics with alpha). Times are made playable by code: sorted, held at least 1.5 s, no overlap, gaps under 0.4 s closed; warnings come back in the result. The footage is never cut and its sound is kept. Saves a new video output, or a new version of outputId.',
  keywords: [
    'b-roll',
    'broll',
    'talking head',
    'overlay',
    'cutaway',
    'footage',
    'my video',
    'motion graphics over video',
    'composite',
  ],
  examples: [
    'add b-roll graphics to my talking head video',
    'put animated numbers over my recording',
    'make my explainer video more engaging with motion graphics',
  ],
  requires: FFMPEG,
  async: true,
}

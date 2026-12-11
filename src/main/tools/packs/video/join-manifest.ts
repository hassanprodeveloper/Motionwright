import type { ToolManifest } from '@shared/tools/manifest'

export const videoJoin: ToolManifest = {
  pack: 'video',
  version: '1.0.0',
  core: false,
  risk: 'local',
  name: 'video_join',
  label: 'Queueing the join',
  summary:
    'Join the rendered segments of a long video into one video, with one voiceover track over the whole length.',
  description:
    'Queues a join of segments 1..segments of work folder `name` on the render lane and returns { jobId, position } at once; end your turn. Every segment needs a render of the chosen stage (final by default; a draft join is a quick preview); a missing one is named in the error. Segments are joined in order (stream copy when their settings match, re-encoded otherwise). Pass audio (a voiceover output handle) to lay one track over the whole length. The total may not exceed the target joined limit (30 min by default). Saves a new video output, or a new version of outputId.',
  keywords: [
    'join',
    'combine',
    'merge',
    'concatenate',
    'stitch',
    'segments',
    'long video',
    'parts',
    '10 minute',
    'video',
  ],
  examples: [
    'join the video parts into one long video',
    'put all the segments together with the voiceover',
    'merge the scenes into a single 10 minute video',
  ],
  requires: [
    { kind: 'module', id: 'ffmpeg' },
    { kind: 'module', id: 'ffprobe' },
  ],
  async: true,
}

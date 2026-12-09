/** The plan header note: YouTube help on or off. Nothing for destinations without a platform pack. */
export function helpNote(destination: string | undefined, isOn: boolean): string | undefined {
  return destination?.startsWith('youtube-') ? `YouTube help ${isOn ? 'on' : 'off'}` : undefined
}

export const youtubeHelpText = (isOn: boolean): string =>
  isOn
    ? 'For YouTube videos and Shorts the assistant suggests hook and title options and checks titles, descriptions and chapters against YouTube’s published limits. The advice is bundled with the app: nothing is sent anywhere for it, no request is made.'
    : 'The assistant plans YouTube videos only from what you say, and does not check limits.'

/** What a chat turn lends a long audio tool: its cancel signal and a way to show progress (spec 038). */
export type AudioLive = {
  signal?: AbortSignal
  /** A plain label for the chat's live activity line. */
  onProgress?: (label: string) => void
}

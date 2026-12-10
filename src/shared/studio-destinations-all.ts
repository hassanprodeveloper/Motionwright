import { DESTINATION_IDS } from './studio-destinations'
import type { Destination, DestinationId } from './studio-destinations'
import { STILL_DESTINATIONS } from './studio-destinations-still'
import { VIDEO_DESTINATIONS } from './studio-destinations-video'

const BY_ID = new Map<DestinationId, Destination>(
  [...VIDEO_DESTINATIONS, ...STILL_DESTINATIONS].map((d) => [d.id, d]),
)

/** Every destination in `DESTINATION_IDS` order; a missing one is caught by the studio pack's tests. */
export const DESTINATIONS: readonly Destination[] = DESTINATION_IDS.flatMap((id) => {
  const d = BY_ID.get(id)
  return d ? [d] : []
})

export const destinationOf = (id: DestinationId): Destination | undefined => BY_ID.get(id)

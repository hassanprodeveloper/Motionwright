import type { GenerationStore } from '../generations/store'

/** Text the user wrote in this chat: messages and submitted form answers. */
export async function userTextsOf(
  store: Pick<GenerationStore, 'readChat'>,
  id: string,
): Promise<string[]> {
  return (await store.readChat(id)).flatMap((b) => {
    if (b.type === 'text' && b.role === 'user') return [b.text]
    if (b.type === 'form' && b.values)
      return Object.values(b.values).filter((v): v is string => typeof v === 'string')
    return []
  })
}

import { createContext } from 'react'

/** The chat's session id, so a block (the confirm card) can answer for its own chat. Set by SessionChat. */
export const ChatSessionContext = createContext<string | undefined>(undefined)

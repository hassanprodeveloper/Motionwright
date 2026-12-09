import { createContext, useContext } from 'react'

const noop = () => undefined
const OpenSetupContext = createContext<() => void>(noop)

/** Provided by the Shell so any picker can send the user to the Setup page (spec 038). */
export const OpenSetupProvider = OpenSetupContext.Provider
export const useOpenSetup = (): (() => void) => useContext(OpenSetupContext)

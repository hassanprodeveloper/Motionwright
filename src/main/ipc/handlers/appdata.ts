import type { IpcHandlers } from '../register'

export type DataFolder = { path: string; reveal: (path: string) => void | Promise<void> }

export const appDataHandlers = ({
  path,
  reveal,
}: DataFolder): Pick<IpcHandlers, 'app:dataFolder' | 'app:revealDataFolder'> => ({
  'app:dataFolder': () => ({ path }),
  'app:revealDataFolder': async () => {
    await reveal(path)
  },
})

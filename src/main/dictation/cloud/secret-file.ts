// Adapted from Orca src/main/speech/openai-api-key-store.ts (MIT, © 2026 Lovecast Inc.).
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'

/** The OS keychain seam; production adapts Electron's `safeStorage`, tests pass a fake. */
export type SecretCipher = {
  isAvailable: () => boolean
  encrypt: (text: string) => Buffer
  decrypt: (data: Buffer) => string
}

/** Used when no cipher is supplied: nothing is encrypted at rest. */
export const noCipher: SecretCipher = {
  isAvailable: () => false,
  encrypt: (text) => Buffer.from(text, 'utf8'),
  decrypt: (data) => data.toString('utf8'),
}

/** The slice of Electron's `safeStorage` the cipher needs. */
export type SafeStorageLike = {
  isEncryptionAvailable: () => boolean
  encryptString: (text: string) => Buffer
  decryptString: (data: Buffer) => string
}

export const cipherFromSafeStorage = (storage: SafeStorageLike): SecretCipher => ({
  isAvailable: () => storage.isEncryptionAvailable(),
  encrypt: (text) => storage.encryptString(text),
  decrypt: (data) => storage.decryptString(data),
})

const ENCRYPTED = 'enc:v1:'
const PLAIN = 'plain:v1:'

export type SecretFile = {
  has: () => Promise<boolean>
  /** True when a saved secret exists and is sealed by the OS keychain. */
  encrypted: () => Promise<boolean>
  read: () => Promise<string | null>
  save: (text: string) => Promise<void>
  clear: () => Promise<void>
}

/** One secret in one file under userData: sealed with the keychain, or plain with a warning when it is not available. */
export function createSecretFile(
  path: string,
  cipher: SecretCipher,
  label: string,
  warn: (message: string) => void = () => undefined,
): SecretFile {
  const load = async (): Promise<string | null> => readFile(path, 'utf8').catch(() => null)
  return {
    has: async () => (await load()) !== null,
    encrypted: async () => (await load())?.startsWith(ENCRYPTED) === true,
    read: async () => {
      const raw = await load()
      if (raw === null) return null
      if (raw.startsWith(PLAIN)) return raw.slice(PLAIN.length)
      if (!raw.startsWith(ENCRYPTED)) return null
      try {
        return cipher.decrypt(Buffer.from(raw.slice(ENCRYPTED.length), 'base64'))
      } catch {
        throw new Error(`${label} could not be decrypted`)
      }
    },
    save: async (text) => {
      await mkdir(dirname(path), { recursive: true })
      if (cipher.isAvailable()) {
        const sealed = cipher.encrypt(text).toString('base64')
        await writeFile(path, `${ENCRYPTED}${sealed}`, { mode: 0o600 })
        return
      }
      warn(`secret encryption unavailable, storing ${label} in plaintext`)
      await writeFile(path, `${PLAIN}${text}`, { mode: 0o600 })
    },
    clear: () => rm(path, { force: true }),
  }
}
